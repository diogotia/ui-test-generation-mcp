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
    testPath: null,
    url: null,
    browsers: ['chromium'],
    headless: true,
    timeout: 30000,
    parallel: false,
    workers: 1,
    reportPath: null,
    htmlReportDir: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--test-path':
        options.testPath = argv[i + 1];
        i += 1;
        break;
      case '--url':
        options.url = argv[i + 1];
        i += 1;
        break;
      case '--browsers':
        options.browsers = argv[i + 1].split(',').map(v => v.trim()).filter(Boolean);
        i += 1;
        break;
      case '--headless':
        options.headless = true;
        break;
      case '--headed':
        options.headless = false;
        break;
      case '--timeout':
        options.timeout = Number(argv[i + 1]);
        i += 1;
        break;
      case '--parallel':
        options.parallel = true;
        break;
      case '--workers':
        options.workers = Number(argv[i + 1]);
        i += 1;
        break;
      case '--report-path':
        options.reportPath = argv[i + 1];
        i += 1;
        break;
      case '--html-report-dir':
        options.htmlReportDir = argv[i + 1];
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
Usage: node lib/mcp/mcp-execute-tests.js --test-path <path> [options]

Options:
  --test-path <path>  Path to test file or directory
                       Use "latest" to auto-pick the most recent generated test
  --url <url>         MCP server URL (streamable HTTP). Defaults to stdio spawn.
  --browsers <list>   Comma-separated browsers (chromium,firefox,webkit)
  --headless          Run headless (default)
  --headed            Run headed
  --timeout <ms>      Timeout in milliseconds (default 30000)
  --parallel          Run in parallel
  --workers <n>       Number of workers (default 1)
  --report-path <path> Write clean JSON report to a file
  --html-report-dir <path> Output directory for Playwright HTML report
  --help, -h          Show this help
`);
}

function logStep(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

function summarizeResultContent(result) {
  const contentText = result?.content?.map(item => item.text).filter(Boolean).join('\n') || '';
  const maxLength = 1200;
  if (contentText.length <= maxLength) {
    return contentText;
  }
  return `${contentText.slice(0, maxLength)}\n... (truncated)`;
}

function looksLikePlaywrightTest(source) {
  return /\btest\.(describe|skip|only)\s*\(|\btest\s*\(/.test(source);
}

function isGeneratedCandidatePath(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  const base = path.basename(normalized);
  return normalized.includes('/tests/generated/') || base.startsWith('generated-') || base.includes('generated');
}

function findLatestGeneratedTest(testsRoot) {
  const candidates = [];

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(entryPath);
        continue;
      }
      if (!entry.isFile()) {
        continue;
      }
      if (!/\.(c|m)?[jt]s$/.test(entry.name)) {
        continue;
      }
      const source = fs.readFileSync(entryPath, 'utf8');
      if (!looksLikePlaywrightTest(source)) {
        continue;
      }
      const stats = fs.statSync(entryPath);
      candidates.push({
        path: entryPath,
        mtimeMs: stats.mtimeMs,
        isGenerated: isGeneratedCandidatePath(entryPath),
      });
    }
  }

  if (!fs.existsSync(testsRoot)) {
    return null;
  }

  walk(testsRoot);
  if (!candidates.length) {
    return null;
  }

  const generated = candidates.filter(candidate => candidate.isGenerated);
  const pool = generated.length ? generated : candidates;
  pool.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return pool[0].path;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    showHelp();
    process.exit(0);
  }
  if (!options.testPath || options.testPath.startsWith('--')) {
    throw new Error('Missing value for --test-path. Example: --test-path tests/generated-suite-regression-improved.js');
  }

  if (['latest', 'last', 'auto'].includes(options.testPath)) {
    const latestTest = findLatestGeneratedTest(path.join(repoRoot, 'tests'));
    if (!latestTest) {
      throw new Error('Unable to locate a generated Playwright test under tests/.');
    }
    options.testPath = path.relative(repoRoot, latestTest);
    logStep(`Using latest generated test: ${options.testPath}`);
  } else if (fs.existsSync(options.testPath) && fs.statSync(options.testPath).isFile()) {
    const source = fs.readFileSync(options.testPath, 'utf8');
    if (!looksLikePlaywrightTest(source)) {
      const latestTest = findLatestGeneratedTest(path.join(repoRoot, 'tests'));
      if (latestTest) {
        const resolved = path.relative(repoRoot, latestTest);
        logStep(`Provided test has no Playwright tests. Falling back to latest generated test: ${resolved}`);
        options.testPath = resolved;
      }
    }
  }

  const client = new Client({
    name: 'mcp-execute-tests',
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

  logStep('Executing tests');
  const result = await client.callTool({
    name: 'execute_tests',
    arguments: {
      testPath: options.testPath,
      browsers: options.browsers,
      headless: options.headless,
      timeout: options.timeout,
      parallel: options.parallel,
      workers: options.workers,
      htmlReportDir: options.htmlReportDir,
    },
  });

  if (result.isError) {
    const message = result.content?.map(item => item.text).filter(Boolean).join('\n') || 'Unknown error';
    throw new Error(message);
  }

  const output = summarizeResultContent(result);
  if (output) {
    console.log(output);
  }

  if (options.reportPath) {
    const reportContent = result.structuredContent || result;
    const json = JSON.stringify(reportContent, null, 2);
    await fs.promises.mkdir(path.dirname(options.reportPath), { recursive: true });
    await fs.promises.writeFile(options.reportPath, json, 'utf8');
    logStep(`Report saved to ${options.reportPath}`);
  }

  closing = true;
  await client.close();
}

main().catch(async (error) => {
  console.error(`Fatal error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
