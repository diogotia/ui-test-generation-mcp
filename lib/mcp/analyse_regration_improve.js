#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

function parseArgs(argv) {
  const options = {
    reportPath: null,
    url: null,
    baseUrl: null,
    outputDir: null,
    framework: 'playwright',
    language: 'javascript',
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--report':
        options.reportPath = argv[i + 1];
        i += 1;
        break;
      case '--url':
        options.url = argv[i + 1];
        i += 1;
        break;
      case '--base-url':
        options.baseUrl = argv[i + 1];
        i += 1;
        break;
      case '--output-dir':
        options.outputDir = argv[i + 1];
        i += 1;
        break;
      case '--framework':
        options.framework = argv[i + 1];
        i += 1;
        break;
      case '--language':
        options.language = argv[i + 1];
        i += 1;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        break;
    }
  }

  return options;
}

function showHelp() {
  console.log(`
Usage: node lib/mcp/analyse_regration_improve.js --report <path> [options]

Options:
  --report <path>     MCP regression report markdown file
  --url <url>         MCP server URL (streamable HTTP). Defaults to stdio spawn.
  --base-url <url>    Target site URL (overrides report)
  --output-dir <path> Output directory for regenerated tests
  --framework <name>  playwright | cypress | selenium
  --language <name>   javascript | typescript | python
  --help, -h          Show this help
`);
}

function logStep(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function writeReport(reportPath, report) {
  ensureDir(path.dirname(reportPath));
  fs.writeFileSync(reportPath, report, 'utf8');
}

function summarizeResultContent(result) {
  const contentText = result?.content?.map(item => item.text).filter(Boolean).join('\n') || '';
  const maxLength = 800;
  if (contentText.length <= maxLength) {
    return contentText;
  }
  return `${contentText.slice(0, maxLength)}\n... (truncated)`;
}

function extractSnapshotText(result) {
  const content = result?.content?.map(item => item.text).filter(Boolean).join('\n') || '';
  const match = content.match(/```yaml([\s\S]*?)```/);
  return match ? match[1] : '';
}

function parseReport(reportText) {
  const baseUrlMatch = reportText.match(/^- Base URL:\s*(.+)$/m);
  const outputDirMatch = reportText.match(/^- Output Dir:\s*(.+)$/m);
  const failures = [];
  const toolStatusRegex = /^- ([^:]+):\s*(OK|SKIP|ERROR|SKIPPED|FAILED)/gm;
  let match;
  while ((match = toolStatusRegex.exec(reportText)) !== null) {
    const status = match[2].toUpperCase();
    if (status !== 'OK') {
      failures.push(match[1]);
    }
  }
  return {
    baseUrl: baseUrlMatch ? baseUrlMatch[1].trim() : null,
    outputDir: outputDirMatch ? outputDirMatch[1].trim() : null,
    failures,
  };
}

function pickClickableLink(snapshotText) {
  const lines = snapshotText.split('\n');
  for (const line of lines) {
    const match = line.match(/- link \"([^\"]+)\" \[ref=(e\d+)\]/);
    if (!match) continue;
    const text = match[1].trim();
    if (text.toLowerCase().includes('skip to main content')) {
      continue;
    }
    return { text, ref: match[2] };
  }
  return null;
}

function pickButton(snapshotText, label) {
  const regex = new RegExp(`- button \"${label.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\\\$&')}\" \\[ref=(e\\d+)\\]`);
  const match = snapshotText.match(regex);
  return match ? match[1] : null;
}

function pickInputRef(snapshotText) {
  const inputMatch = snapshotText.match(/- (searchbox|textbox) \"[^\"]*\" \[ref=(e\d+)\]/);
  if (inputMatch) {
    return { role: inputMatch[1], ref: inputMatch[2] };
  }
  return null;
}

async function callTool(client, toolName, args) {
  logStep(`Calling ${toolName}`);
  const result = await client.callTool({
    name: toolName,
    arguments: args || {},
  });

  if (result.isError) {
    const message = result.content?.map(item => item.text).filter(Boolean).join('\n') || 'Unknown error';
    throw new Error(message);
  }

  return result;
}

async function main() {
  const startedAt = new Date();
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    showHelp();
    process.exit(0);
  }
  if (!options.reportPath || options.reportPath.startsWith('--')) {
    throw new Error('Missing value for --report. Example: --report artifacts/mcp-regression-report-xxxx.md');
  }

  const reportText = fs.readFileSync(options.reportPath, 'utf8');
  const reportInfo = parseReport(reportText);

  const baseUrl = options.baseUrl || reportInfo.baseUrl;
  if (!baseUrl) {
    throw new Error('Base URL not found in report and not provided via --base-url.');
  }

  const outputDir = options.outputDir || reportInfo.outputDir || './tests';

  const client = new Client({
    name: 'mcp-regression-analyzer',
    version: '1.0.0',
  });

  let closing = false;
  client.onerror = (error) => {
    const message = String(error?.message || error);
    if (closing && (message.includes('SSE stream disconnected') || message.includes('AbortError'))) {
      return;
    }
    console.error('MCP client error:', error);
  };

  const transport = options.url
    ? new StreamableHTTPClientTransport(new URL(options.url))
    : new StdioClientTransport({
        command: 'node',
        args: [path.join(repoRoot, 'cli.js')],
        cwd: repoRoot,
      });

  const serverLabel = options.url || 'stdio (spawned cli.js)';
  logStep(`Connecting to MCP server via ${serverLabel}...`);
  await client.connect(transport);
  logStep('Connected to MCP server');

  logStep('Listing available tools');
  const toolsResult = await client.listTools();
  const toolNames = new Set(toolsResult.tools.map(tool => tool.name));
  const hasTool = (name) => toolNames.has(name);
  logStep(`Discovered ${toolNames.size} tools`);

  const results = [];
  let snapshotText = '';
  let generatedTestPath = null;

  const safeCall = async (name, args, { optional = false } = {}) => {
    if (!hasTool(name)) {
      logStep(`Skipping ${name} (tool not available)`);
      results.push({ name, status: 'skipped', reason: 'tool not available' });
      return null;
    }
    try {
      const result = await callTool(client, name, args);
      logStep(`Completed ${name}`);
      results.push({ name, status: 'ok', output: summarizeResultContent(result) });
      return result;
    } catch (error) {
      logStep(`Failed ${name}: ${error.message}`);
      if (optional) {
        results.push({ name, status: 'skipped', reason: error.message });
        return null;
      }
      results.push({ name, status: 'error', reason: error.message });
      throw error;
    }
  };

  await safeCall('browser_navigate', { url: baseUrl });
  await safeCall('browser_wait_for', { text: 'Main navigation' }, { optional: true });

  const snapshotResult = await safeCall('browser_snapshot', {});
  if (snapshotResult) {
    snapshotText = extractSnapshotText(snapshotResult);
  }

  const cookieRef = pickButton(snapshotText, 'Ok, I agree');
  if (cookieRef) {
    await safeCall('browser_click', { element: 'Accept cookies', ref: cookieRef }, { optional: true });
    const postCookieSnapshot = await safeCall('browser_snapshot', {}, { optional: true });
    if (postCookieSnapshot) {
      snapshotText = extractSnapshotText(postCookieSnapshot);
    }
  }

  const linkTarget = pickClickableLink(snapshotText);
  if (linkTarget) {
    await safeCall('browser_hover', { element: `link ${linkTarget.text}`, ref: linkTarget.ref }, { optional: true });
    await safeCall('browser_click', { element: `link ${linkTarget.text}`, ref: linkTarget.ref }, { optional: true });
    await safeCall('browser_navigate_back', {}, { optional: true });
  }

  await safeCall('browser_console_messages', {}, { optional: true });
  await safeCall('browser_network_requests', {}, { optional: true });
  await safeCall('browser_take_screenshot', { filename: 'mcp-regression-improve.png' }, { optional: true });
  await safeCall('browser_resize', { width: 375, height: 667 }, { optional: true });
  await safeCall('browser_resize', { width: 1280, height: 720 }, { optional: true });
  const resizeSnapshot = await safeCall('browser_snapshot', {}, { optional: true });
  if (resizeSnapshot) {
    snapshotText = extractSnapshotText(resizeSnapshot);
  }
  const inputTarget = pickInputRef(snapshotText);
  if (inputTarget) {
    await safeCall('browser_type', { element: `${inputTarget.role} input`, ref: inputTarget.ref, text: 'regression' }, { optional: true });
  } else {
    results.push({ name: 'browser_type', status: 'skipped', reason: 'no input ref found after resize' });
  }
  await safeCall('browser_press_key', { key: 'Escape' }, { optional: true });

  await safeCall('detect_page_elements', {
    url: baseUrl,
    detectInteractive: true,
    generateDataTestIds: true,
    includeAccessibility: true,
  }, { optional: true });

  await safeCall('analyze_test_scenarios', {
    url: baseUrl,
    scenarios: ['Homepage loads', 'Navigation works'],
    enableElementDetection: true,
    generateSelectors: true,
    detectDynamicContent: true,
  }, { optional: true });

  const generateResult = await safeCall('generate_test_automation', {
    scenarios: [
      {
        id: 'REG-1',
        name: 'Homepage loads',
        steps: ['Navigate to homepage', 'Verify main content is visible'],
        expectedResults: ['Homepage loads successfully', 'Primary navigation is visible'],
        viewports: ['desktop', 'mobile'],
        tags: ['regression', 'smoke'],
      },
      {
        id: 'REG-2',
        name: 'Navigation works',
        steps: ['Click a main navigation link', 'Verify the target page loads'],
        expectedResults: ['Navigation link is clickable', 'Destination page renders content'],
        viewports: ['desktop'],
        tags: ['regression', 'navigation'],
      },
    ],
    framework: options.framework,
    language: options.language,
    baseUrl,
    outputFormat: 'file',
    outputDir,
  }, { optional: true });

  if (generateResult) {
    const message = generateResult.content?.map(item => item.text).filter(Boolean).join('\n') || '';
    const match = message.match(/Test file generated:\s*(.+)$/m);
    if (match) {
      generatedTestPath = match[1].trim();
    }
  }

  await safeCall('create_test_suite', {
    baseUrl,
    testScenarios: ['Homepage loads', 'Navigation works'],
    framework: options.framework,
    includeAssertions: true,
    includeDataDriven: true,
    includeErrorHandling: true,
    outputPath: path.join(outputDir, 'generated-suite-regression-improved.js'),
  }, { optional: true });

  await safeCall('generate_visual_tests', {
    url: baseUrl,
    pages: ['/'],
    viewports: [
      { name: 'desktop', width: 1280, height: 720 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 375, height: 667 },
    ],
    generateBaseline: true,
    outputPath: './tests/visual/regression-improved',
  }, { optional: true });

  await safeCall('generate_performance_tests', {
    url: baseUrl,
    metrics: ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
    thresholds: { fcp: 2000, lcp: 3000, cls: 0.1, ttfb: 800, loadTime: 4000 },
    iterations: 3,
    outputPath: './tests/performance',
  }, { optional: true });

  await safeCall('generate_accessibility_tests', {
    url: baseUrl,
    wcagLevel: 'AA',
    checkContrast: true,
    checkKeyboard: true,
    checkAriaLabels: true,
    outputPath: './tests/accessibility',
  }, { optional: true });

  await safeCall('browser_close', {}, { optional: true });

  const report = [
    '# MCP Regression Improvement Report',
    '',
    `- Started: ${startedAt.toISOString()}`,
    `- Finished: ${new Date().toISOString()}`,
    `- Base URL: ${baseUrl}`,
    `- MCP Server: ${serverLabel}`,
    `- Framework: ${options.framework}`,
    `- Language: ${options.language}`,
    `- Output Dir: ${outputDir}`,
    `- Source Report: ${options.reportPath}`,
    reportInfo.failures.length ? `- Reported Failures: ${reportInfo.failures.join(', ')}` : '- Reported Failures: (none)',
    generatedTestPath ? `- Generated Test: ${generatedTestPath}` : '- Generated Test: (none)',
    '',
    '## Tools Discovered',
    '',
    Array.from(toolNames).sort().map(name => `- ${name}`).join('\n'),
    '',
    '## Tool Execution Results',
    '',
    results.map(result => {
      const lines = [
        `- ${result.name}: ${result.status.toUpperCase()}`,
      ];
      if (result.reason) {
        lines.push(`  Reason: ${result.reason}`);
      }
      if (result.output) {
        lines.push('  Output:');
        lines.push('  ```');
        lines.push(result.output);
        lines.push('  ```');
      }
      return lines.join('\n');
    }).join('\n'),
    '',
  ].join('\n');

  const reportPath = path.join('artifacts', `mcp-regression-improve-${Date.now()}.md`);
  writeReport(reportPath, report);
  logStep(`Report saved to ${reportPath}`);

  closing = true;
  await client.close();
}

main().catch(async (error) => {
  console.error(`Fatal error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
