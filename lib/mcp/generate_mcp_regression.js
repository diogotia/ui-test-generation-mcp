#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

const DEFAULT_BASE_URL = 'http://localhost:3000';

function parseArgs(argv) {
  const options = {
    url: null,
    baseUrl: DEFAULT_BASE_URL,
    framework: 'playwright',
    language: 'javascript',
    outputDir: './tests',
    crawlOutputDir: './artifacts/webcrawl',
    crawlMaxLinkedPages: 10,
    includeCrawler: true,
    help: false,
    runTests: false,
    resultsPath: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--url':
        options.url = argv[i + 1];
        i += 1;
        break;
      case '--base-url':
        options.baseUrl = argv[i + 1];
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
      case '--output-dir':
        options.outputDir = argv[i + 1];
        i += 1;
        break;
      case '--results-path':
        options.resultsPath = argv[i + 1];
        i += 1;
        break;
      case '--include-crawler':
        options.includeCrawler = true;
        break;
      case '--crawl-output-dir':
        options.crawlOutputDir = argv[i + 1];
        i += 1;
        break;
      case '--crawl-max-linked-pages':
        options.crawlMaxLinkedPages = Number(argv[i + 1]);
        i += 1;
        break;
      case '--run-tests':
        options.runTests = true;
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

function validateArgs(options) {
  if (!options.baseUrl || options.baseUrl.startsWith('--')) {
    throw new Error('Missing value for --base-url. Example: --base-url https://example.com');
  }
  if (options.url && options.url.startsWith('--')) {
    throw new Error('Missing value for --url. Example: --url http://localhost:3001/mcp');
  }
  try {
    const parsedBase = new URL(options.baseUrl);
    if (!parsedBase.hostname) {
      throw new Error('Invalid hostname');
    }
  } catch {
    throw new Error(`Invalid --base-url: ${options.baseUrl}`);
  }
  if (options.url) {
    try {
      const parsedUrl = new URL(options.url);
      if (!parsedUrl.hostname) {
        throw new Error('Invalid hostname');
      }
    } catch {
      throw new Error(`Invalid --url: ${options.url}`);
    }
  }
}

function showHelp() {
  console.log(`
Usage: node lib/mcp/generate_mcp_regration.js [options]

Options:
  --url <url>          MCP server URL (streamable HTTP). Defaults to stdio spawn.
  --base-url <url>     Target site URL. Default: ${DEFAULT_BASE_URL}
  --framework <name>   playwright | cypress | selenium
  --language <name>    javascript | typescript | python
  --output-dir <path>  Output directory for generated tests
  --include-crawler    Run crawler tools (extract_content, scan_linked_content, create_index)
  --crawl-output-dir <path> Output directory for crawler markdown and maps
  --crawl-max-linked-pages <n> Max linked pages per root URL
  --run-tests          Execute generated tests (uses execute_tests tool)
  --results-path <path> Path to test results JSON for generate_test_report
  --help, -h           Show this help
`);
}

function defaultScenarios() {
  return [
    {
      id: 'REG-1',
      name: 'Homepage loads',
      steps: [
        'Navigate to homepage',
        'Verify main content is visible',
      ],
      expectedResults: [
        'Homepage loads successfully',
        'Primary navigation is visible',
      ],
      viewports: ['desktop', 'mobile'],
      tags: ['regression', 'smoke'],
    },
    {
      id: 'REG-2',
      name: 'Navigation works',
      steps: [
        'Click a main navigation link',
        'Verify the target page loads',
      ],
      expectedResults: [
        'Navigation link is clickable',
        'Destination page renders content',
      ],
      viewports: ['desktop'],
      tags: ['regression', 'navigation'],
    },
  ];
}

function extractSnapshotText(result) {
  const content = result?.content?.map(item => item.text).filter(Boolean).join('\n') || '';
  const match = content.match(/```yaml([\s\S]*?)```/);
  return match ? match[1] : '';
}

function pickFirstRef(snapshotText, role) {
  const regex = new RegExp(`-\\s+${role}\\s+\"[^\"]*\"\\s+\\[ref=(e\\d+)\\]`, 'i');
  const match = snapshotText.match(regex);
  return match ? match[1] : null;
}

function pickFirstAnyRef(snapshotText, roles) {
  for (const role of roles) {
    const ref = pickFirstRef(snapshotText, role);
    if (ref) {
      return { role, ref };
    }
  }
  return null;
}

function logStep(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

function summarizeResultContent(result) {
  const contentText = result?.content?.map(item => item.text).filter(Boolean).join('\n') || '';
  const maxLength = 800;
  if (contentText.length <= maxLength) {
    return contentText;
  }
  return `${contentText.slice(0, maxLength)}\n... (truncated)`;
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
  validateArgs(options);

  const client = new Client({
    name: 'mcp-regression-generator',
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

  const scenarios = defaultScenarios();
  const results = [];
  let snapshotText = '';
  let generatedTestPath = null;
  const crawlOutputDir = options.crawlOutputDir || './artifacts/webcrawl';
  const crawlIndexPath = path.join(crawlOutputDir, 'crawl-index.md');
  const crawlContentMapPath = path.join(crawlOutputDir, 'linked-content.json');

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

  await safeCall('browser_navigate', { url: options.baseUrl });
  await safeCall('browser_wait_for', { text: 'Main navigation' }, { optional: true });

  const snapshotResult = await safeCall('browser_snapshot', {});
  if (snapshotResult) {
    snapshotText = extractSnapshotText(snapshotResult);
  }

  await safeCall('browser_console_messages', {}, { optional: true });
  await safeCall('browser_network_requests', {}, { optional: true });
  await safeCall('browser_take_screenshot', { filename: 'mcp-regression.png' }, { optional: true });

  await safeCall('browser_resize', { width: 375, height: 667 }, { optional: true });
  await safeCall('browser_resize', { width: 1280, height: 720 }, { optional: true });

  const hoverTarget = pickFirstAnyRef(snapshotText, ['link', 'button']);
  if (hoverTarget) {
    await safeCall('browser_hover', { element: `${hoverTarget.role} hover`, ref: hoverTarget.ref }, { optional: true });
  } else {
    results.push({ name: 'browser_hover', status: 'skipped', reason: 'no element ref found' });
  }

  if (hoverTarget) {
    await safeCall('browser_click', { element: `${hoverTarget.role} click`, ref: hoverTarget.ref }, { optional: true });
    await safeCall('browser_navigate_back', {}, { optional: true });
    await safeCall('browser_navigate_forward', {}, { optional: true });
  } else {
    results.push({ name: 'browser_click', status: 'skipped', reason: 'no element ref found' });
  }

  const textInput = pickFirstAnyRef(snapshotText, ['searchbox', 'textbox']);
  if (textInput) {
    await safeCall('browser_type', { element: 'search input', ref: textInput.ref, text: 'regression' }, { optional: true });
  } else {
    results.push({ name: 'browser_type', status: 'skipped', reason: 'no input ref found' });
  }

  await safeCall('browser_press_key', { key: 'Escape' }, { optional: true });

  await safeCall('detect_page_elements', {
    url: options.baseUrl,
    detectInteractive: true,
    generateDataTestIds: true,
    includeAccessibility: true,
  }, { optional: true });

  await safeCall('analyze_test_scenarios', {
    url: options.baseUrl,
    scenarios: scenarios.map(s => s.name),
    enableElementDetection: true,
    generateSelectors: true,
    detectDynamicContent: true,
  }, { optional: true });

  if (options.includeCrawler) {
    await safeCall('extract_content', {
      url: options.baseUrl,
      outputDir: crawlOutputDir,
      extractContent: true,
      mapLinks: true,
    }, { optional: true });

    await safeCall('scan_linked_content', {
      url: options.baseUrl,
      outputDir: crawlOutputDir,
      outputPath: crawlContentMapPath,
      extractContent: true,
      mapLinks: true,
      maxLinkedPages: Number.isFinite(options.crawlMaxLinkedPages) ? options.crawlMaxLinkedPages : 10,
      sameOriginOnly: true,
    }, { optional: true });

    await safeCall('create_index', {
      contentMapPath: crawlContentMapPath,
      outputPath: crawlIndexPath,
    }, { optional: true });
  }

  const generateResult = await safeCall('generate_test_automation', {
    scenarios,
    framework: options.framework,
    language: options.language,
    baseUrl: options.baseUrl,
    outputFormat: 'file',
    outputDir: options.outputDir,
  }, { optional: true });

  if (generateResult) {
    const message = generateResult.content?.map(item => item.text).filter(Boolean).join('\n') || '';
    const match = message.match(/Test file generated:\s*(.+)$/m);
    if (match) {
      generatedTestPath = match[1].trim();
    }
  }

  await safeCall('create_test_suite', {
    baseUrl: options.baseUrl,
    testScenarios: scenarios.map(s => s.name),
    framework: options.framework,
    includeAssertions: true,
    includeDataDriven: true,
    includeErrorHandling: true,
    outputPath: path.join(options.outputDir, 'generated-suite-regression.js'),
  }, { optional: true });

  await safeCall('generate_visual_tests', {
    url: options.baseUrl,
    pages: ['/'],
    viewports: [
      { name: 'desktop', width: 1280, height: 720 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 375, height: 667 },
    ],
    generateBaseline: true,
    outputPath: './tests/visual/regression',
  }, { optional: true });

  await safeCall('generate_performance_tests', {
    url: options.baseUrl,
    metrics: ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
    thresholds: { fcp: 2000, lcp: 3000, cls: 0.1, ttfb: 800, loadTime: 4000 },
    iterations: 3,
    outputPath: './tests/performance',
  }, { optional: true });

  await safeCall('generate_accessibility_tests', {
    url: options.baseUrl,
    wcagLevel: 'AA',
    checkContrast: true,
    checkKeyboard: true,
    checkAriaLabels: true,
    outputPath: './tests/accessibility',
  }, { optional: true });

  if (hasTool('generate_test_from_manual_steps')) {
    await safeCall('generate_test_from_manual_steps', {
      manual_steps: [
        'Click a navigation link',
        'Verify the destination page loads',
      ],
      test_name: 'Regression smoke flow',
      test_framework: options.framework,
      output_format: options.language,
    }, { optional: true });
  }

  if (hasTool('analyze_test_failure')) {
    await safeCall('analyze_test_failure', {
      test_code: 'await page.click(\"#missing-button\");',
      error_message: 'Element not found: #missing-button',
      test_framework: options.framework,
      current_page_url: options.baseUrl,
    }, { optional: true });
  }

  if (options.runTests && generatedTestPath && hasTool('execute_tests')) {
    await safeCall('execute_tests', {
      testPath: generatedTestPath,
      browsers: ['chromium'],
      headless: true,
      timeout: 30000,
      parallel: false,
      workers: 1,
    }, { optional: true });
  }

  if (options.resultsPath && hasTool('generate_test_report')) {
    await safeCall('generate_test_report', {
      resultsPath: options.resultsPath,
      format: 'html',
      includeScreenshots: true,
      includeVideo: false,
      outputPath: './artifacts/test-report.html',
    }, { optional: true });
  }

  await safeCall('browser_close', {}, { optional: true });

  logStep('Tool execution summary:');
  results.forEach(result => {
    if (result.status === 'ok') {
      console.log(`  OK   ${result.name}`);
    } else if (result.status === 'skipped') {
      console.log(`  SKIP ${result.name} (${result.reason})`);
    } else {
      console.log(`  FAIL ${result.name} (${result.reason})`);
    }
  });

  const report = [
    '# MCP Regression Run Report',
    '',
    `- Started: ${startedAt.toISOString()}`,
    `- Finished: ${new Date().toISOString()}`,
    `- Base URL: ${options.baseUrl}`,
    `- MCP Server: ${serverLabel}`,
    `- Framework: ${options.framework}`,
    `- Language: ${options.language}`,
    `- Output Dir: ${options.outputDir}`,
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

  const reportPath = path.join('artifacts', `mcp-regression-report-${Date.now()}.md`);
  writeReport(reportPath, report);
  logStep(`Report saved to ${reportPath}`);

  closing = true;
  await client.close();
}

main().catch(async (error) => {
  console.error(`Fatal error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
