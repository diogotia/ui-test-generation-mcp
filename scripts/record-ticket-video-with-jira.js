#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {
  DEFAULT_BASE_URL,
  DEFAULT_TICKET,
  DEFAULT_YEARS,
  recordTicket,
  readArgValue,
} from './record-scenario-header-video.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');
const DEFAULT_JIRA_CWD = path.join(repoRoot, 'lib', 'mcp', 'mcp_jira', 'mcp-atlassian');
const DEFAULT_JIRA_BIN = path.join(DEFAULT_JIRA_CWD, '.venv', 'bin', 'mcp-atlassian');
const DEFAULT_JIRA_ARGS = ['run', 'mcp-atlassian', '--read-only', '--enabled-tools', 'jira_get_issue,jira_get_all_projects'];
const DEFAULT_MCP_CONFIG_PATH = path.join(repoRoot, '.vscode', 'mcp.json');
const DEFAULT_ENV_PATH = path.join(repoRoot, '.env');

dotenv.config({ path: DEFAULT_ENV_PATH });

function parseList(value, fallback = []) {
  if (!value) {
    return fallback;
  }
  return value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function loadWorkspaceAtlassianConfig(configPath = DEFAULT_MCP_CONFIG_PATH) {
  try {
    if (!fs.existsSync(configPath)) {
      return null;
    }

    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const serverConfig = parsed?.mcpServers?.['mcp-atlassian'];
    if (!serverConfig || typeof serverConfig !== 'object') {
      return null;
    }

    return {
      command: typeof serverConfig.command === 'string' ? serverConfig.command : null,
      args: Array.isArray(serverConfig.args) ? serverConfig.args : null,
      env: serverConfig.env && typeof serverConfig.env === 'object' ? serverConfig.env : null,
    };
  } catch {
    return null;
  }
}

function loadEnvAtlassianConfig() {
  const jiraUrl = process.env.JIRA_BASE_URL || process.env.JIRA_URL;
  const jiraUsername = process.env.JIRA_EMAIL || process.env.JIRA_USERNAME;
  const jiraToken = process.env.JIRA_API_TOKEN;
  const confluenceUrl = process.env.CONFLUENCE_URL;
  const confluenceUsername = process.env.CONFLUENCE_USERNAME;
  const confluenceToken = process.env.CONFLUENCE_API_TOKEN;

  if (!jiraUrl || !jiraUsername || !jiraToken) {
    return null;
  }

  return {
    env: {
      JIRA_URL: jiraUrl.replace(/\/+$/, ''),
      JIRA_USERNAME: jiraUsername,
      JIRA_API_TOKEN: jiraToken,
      ...(confluenceUrl ? { CONFLUENCE_URL: confluenceUrl } : {}),
      ...(confluenceUsername ? { CONFLUENCE_USERNAME: confluenceUsername } : {}),
      ...(confluenceToken ? { CONFLUENCE_API_TOKEN: confluenceToken } : {}),
    },
  };
}

function resolveDefaultJiraCommand() {
  if (fs.existsSync(DEFAULT_JIRA_BIN)) {
    return DEFAULT_JIRA_BIN;
  }
  return 'uv';
}

function resolveDefaultJiraArgs(command) {
  if (command === 'uv') {
    return DEFAULT_JIRA_ARGS;
  }
  return ['--read-only', '--enabled-tools', 'jira_get_issue,jira_get_all_projects'];
}

function normalizeTicketValue(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return raw;
  }
  try {
    const url = new URL(raw);
    const match = url.pathname.match(/\/browse\/([^/]+)$/i);
    if (match) {
      return match[1];
    }
  } catch {
    return raw;
  }
  return raw;
}

function parseArgs(args = process.argv.slice(2)) {
  const envConfig = loadEnvAtlassianConfig();
  const workspaceConfig = envConfig || loadWorkspaceAtlassianConfig();
  const help = args.includes('--help') || args.includes('-h');
  const baseUrl = readArgValue(args, '--base-url') || DEFAULT_BASE_URL;
  const ticketArg = readArgValue(args, '--ticket') || DEFAULT_TICKET;
  const yearsArg = readArgValue(args, '--years');
  const jiraUrl = readArgValue(args, '--jira-url');
  const jiraCommand = readArgValue(args, '--jira-command') || workspaceConfig?.command || resolveDefaultJiraCommand();
  const jiraCwd = readArgValue(args, '--jira-cwd') || DEFAULT_JIRA_CWD;
  const jiraArgs = parseList(
    readArgValue(args, '--jira-args'),
    workspaceConfig?.args || resolveDefaultJiraArgs(jiraCommand)
  );
  const project = readArgValue(args, '--project') || process.env.JIRA_PROJECT || null;
  const tickets = parseList(ticketArg).map(normalizeTicketValue);
  const years = yearsArg
    ? yearsArg
        .split(',')
        .map(value => Number(value.trim()))
        .filter(value => Number.isInteger(value))
    : DEFAULT_YEARS;

  return {
    baseUrl,
    help,
    jiraArgs,
    jiraCommand,
    jiraCwd,
    jiraUrl,
    mcpConfigPath: envConfig ? DEFAULT_ENV_PATH : workspaceConfig ? DEFAULT_MCP_CONFIG_PATH : null,
    mcpEnv: workspaceConfig?.env || null,
    project,
    tickets,
    years,
  };
}

function showHelp() {
  console.log(`
Usage: node scripts/record-ticket-video-with-jira.js [options]

Options:
  --ticket <keys>       One or more Jira ticket keys, comma-separated (default: ${DEFAULT_TICKET})
  --base-url <url>      Data tool URL (default: ${DEFAULT_BASE_URL})
  --years <list>        Comma-separated years to validate (default: ${DEFAULT_YEARS.join(',')})
  --project <id>        Optional local project id label to include in the report
  --jira-url <url>      Running MCP Atlassian endpoint (/sse or /mcp)
  --jira-command <cmd>  Command to spawn MCP Atlassian when --jira-url is not used (default: uv)
  --jira-args <list>    Comma-separated command args for spawned MCP Atlassian
  --jira-cwd <path>     Working directory for spawned MCP Atlassian
  --help, -h            Show this help message

Examples:
  node scripts/record-ticket-video-with-jira.js --ticket PROJ-123
  node scripts/record-ticket-video-with-jira.js --ticket PROJ-123 --project demo-site
  node scripts/record-ticket-video-with-jira.js --ticket https://your-org.atlassian.net/browse/PROJ-123
  node scripts/record-ticket-video-with-jira.js --ticket PROJ-123 --jira-url http://localhost:9393/sse
  `);
}

function createTransport(options) {
  if (options.jiraUrl) {
    const url = new URL(options.jiraUrl);
    if (url.pathname.endsWith('/sse')) {
      return new SSEClientTransport(url);
    }
    return new StreamableHTTPClientTransport(url);
  }

  return new StdioClientTransport({
    command: options.jiraCommand,
    args: options.jiraArgs,
    cwd: options.jiraCwd,
    env: {
      ...process.env,
      ...(options.mcpEnv || {}),
    },
  });
}

function getTextResult(result) {
  if (result.isError) {
    const message = result.content?.map(item => item.text).filter(Boolean).join('\n') || 'Unknown MCP error';
    throw new Error(message);
  }

  const text = result.content?.find(item => item.type === 'text' && item.text)?.text;
  if (!text) {
    throw new Error('MCP Atlassian returned no text content.');
  }

  return text;
}

async function callJsonTool(client, name, args) {
  const result = await client.callTool({
    name,
    arguments: args,
  });
  return JSON.parse(getTextResult(result));
}

async function connectClient(options) {
  const client = new Client({
    name: 'jira-ticket-video-recorder',
    version: '1.0.0',
  });

  client.onerror = (error) => {
    console.error('MCP client error:', error);
  };

  await client.connect(createTransport(options));
  const toolsResult = await client.listTools();
  const toolNames = new Set(toolsResult.tools.map(tool => tool.name));

  if (!toolNames.has('jira_get_issue')) {
    throw new Error('jira_get_issue is not available on the connected MCP Atlassian server.');
  }

  return client;
}

function findProjectRecord(projects, projectKey) {
  if (!Array.isArray(projects) || !projectKey) {
    return null;
  }
  return projects.find(project => String(project.key || '').toUpperCase() === String(projectKey).toUpperCase()) || null;
}

async function fetchJiraMetadata(client, ticket) {
  const issue = await callJsonTool(client, 'jira_get_issue', {
    issue_key: ticket,
    fields: 'summary,description,status,priority,project,url',
  });

  let projectDetails = null;
  const projectKey = issue.project?.key || null;

  try {
    const projects = await callJsonTool(client, 'jira_get_all_projects', {});
    projectDetails = findProjectRecord(projects, projectKey);
  } catch (error) {
    console.warn(`Unable to resolve project list for ${ticket}: ${error instanceof Error ? error.message : String(error)}`);
  }

  return {
    issue,
    projectDetails,
    projectKey,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    showHelp();
    return;
  }

  if (!options.tickets.length) {
    throw new Error('Missing --ticket value');
  }

  for (const year of options.years) {
    if (!Number.isInteger(year)) {
      throw new Error(`Invalid year: ${year}`);
    }
  }

  const client = await connectClient(options);

  try {
    for (const ticket of options.tickets) {
      const jira = await fetchJiraMetadata(client, ticket);
      console.log(`Resolved ${ticket}: ${jira.issue.summary || '(no summary)'} [project ${jira.projectKey || 'unknown'}]`);

      await recordTicket(options.baseUrl, ticket, options.years, {
        project: options.project,
        jira: {
          configSource: options.mcpConfigPath,
          fetchedVia: options.jiraUrl || 'stdio',
          issue: jira.issue,
          project: jira.projectDetails,
        },
      });
    }
  } finally {
    await client.close().catch(() => {});
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
