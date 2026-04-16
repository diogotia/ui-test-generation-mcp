#!/usr/bin/env node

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
    outputFormat: 'code',
    outputPath: null,
    outputDir: null,
    help: false,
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
      case '--output-format':
        options.outputFormat = argv[i + 1];
        i += 1;
        break;
      case '--output-path':
        options.outputPath = argv[i + 1];
        i += 1;
        break;
      case '--output-dir':
        options.outputDir = argv[i + 1];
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
Usage: node lib/mcp/run-mcp-generate-test.js [options]

Options:
  --url <url>            MCP server URL (streamable HTTP)
  --base-url <url>       Base URL for generated tests. Default: ${DEFAULT_BASE_URL}
  --framework <name>     playwright | cypress | selenium
  --language <name>      javascript | typescript | python
  --output-format <fmt>  code | json | file
  --output-path <path>   Output path when --output-format=file
  --output-dir <path>    Output directory when --output-format=file
  --help, -h             Show this help

Examples:
  node lib/mcp/run-mcp-generate-test.js
  node lib/mcp/run-mcp-generate-test.js --url http://localhost:8080/mcp
  node lib/mcp/run-mcp-generate-test.js --output-format file --output-dir ./tests
`);
}

function defaultScenarios() {
  return [
    {
      id: 'AC1',
      name: 'Homepage loads',
      steps: [
        'Navigate to homepage',
        'Verify hero section is visible',
      ],
      expectedResults: [
        'Homepage loads successfully',
        'Hero content is visible',
      ],
      viewports: ['desktop'],
      tags: ['smoke'],
    },
  ];
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    showHelp();
    process.exit(0);
  }

  const client = new Client({
    name: 'mcp-test-runner',
    version: '1.0.0',
  });

  client.onerror = (error) => {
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
  console.log(`Connecting to MCP server via ${serverLabel}...`);

  await client.connect(transport);

  const toolsResult = await client.listTools();
  const hasTool = toolsResult.tools.some(tool => tool.name === 'generate_test_automation');
  if (!hasTool) {
    console.error('Tool generate_test_automation is not available on the MCP server.');
    await client.close();
    process.exit(1);
  }

  const callArgs = {
    scenarios: defaultScenarios(),
    framework: options.framework,
    language: options.language,
    baseUrl: options.baseUrl,
    outputFormat: options.outputFormat,
  };

  if (options.outputPath) {
    callArgs.outputPath = options.outputPath;
  }
  if (options.outputDir) {
    callArgs.outputDir = options.outputDir;
  }

  const result = await client.callTool({
    name: 'generate_test_automation',
    arguments: callArgs,
  });

  if (result.isError) {
    const message = result.content?.map(item => item.text).filter(Boolean).join('\n') || 'Unknown error';
    console.error(message);
    await client.close();
    process.exit(1);
  }

  const output = result.content?.map(item => item.text).filter(Boolean).join('\n');
  if (output) {
    console.log(output);
  } else if (result.structuredContent) {
    console.log(JSON.stringify(result.structuredContent, null, 2));
  } else {
    console.log('Tool call succeeded with no output content.');
  }

  await client.close();
}

main().catch(async (error) => {
  console.error(`Fatal error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
