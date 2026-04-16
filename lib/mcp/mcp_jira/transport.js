import crypto from 'crypto';
import debug from 'debug';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { httpAddressToString, startHttpServer } from '../../core/httpServer.js';
import { connect } from './server.js';

export async function start(serverInfo, options = {}) {
  if (options.port !== undefined) {
    const httpServer = await startHttpServer(options);
    startHttpTransport(httpServer, serverInfo);
  } else {
    await startStdioTransport(serverInfo);
  }
}

async function startStdioTransport(serverInfo) {
  await connect(serverInfo, new StdioServerTransport());
}

const promptDebug = debug('qa:mcp:prompt');

async function handleSSE(serverInfo, req, res, url, sessions) {
  if (req.method === 'POST') {
    const sessionId = url.searchParams.get('sessionId');
    if (!sessionId) {
      res.statusCode = 400;
      return res.end('Missing sessionId');
    }
    const transport = sessions.get(sessionId);
    if (!transport) {
      res.statusCode = 404;
      return res.end('Session not found');
    }
    return await transport.handlePostMessage(req, res);
  }
  if (req.method === 'GET') {
    const transport = new SSEServerTransport('/sse', res);
    sessions.set(transport.sessionId, transport);
    promptDebug(`create SSE session: ${transport.sessionId}`);
    await connect(serverInfo, transport);
    res.on('close', () => {
      promptDebug(`delete SSE session: ${transport.sessionId}`);
      sessions.delete(transport.sessionId);
    });
    return;
  }
  res.statusCode = 405;
  res.end('Method not allowed');
}

async function handleStreamable(serverInfo, req, res, sessions) {
  const sessionId = req.headers['mcp-session-id'];
  if (sessionId) {
    const transport = sessions.get(sessionId);
    if (!transport) {
      res.statusCode = 404;
      res.end('Session not found');
      return;
    }
    return await transport.handleRequest(req, res);
  }
  if (req.method === 'POST') {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => crypto.randomUUID(),
      onsessioninitialized: async (sessionId) => {
        promptDebug(`create http session: ${transport.sessionId}`);
        await connect(serverInfo, transport);
        sessions.set(sessionId, transport);
      },
    });
    transport.onclose = () => {
      if (!transport.sessionId) {
        return;
      }
      sessions.delete(transport.sessionId);
      promptDebug(`delete http session: ${transport.sessionId}`);
    };
    await transport.handleRequest(req, res);
    return;
  }
  res.statusCode = 400;
  res.end('Invalid request');
}

function startHttpTransport(httpServer, serverInfo) {
  const sseSessions = new Map();
  const streamableSessions = new Map();
  httpServer.on('request', async (req, res) => {
    const url = new URL(`http://localhost${req.url}`);
    if (url.pathname.startsWith('/sse')) {
      await handleSSE(serverInfo, req, res, url, sseSessions);
    } else {
      await handleStreamable(serverInfo, req, res, streamableSessions);
    }
  });

  const url = httpAddressToString(httpServer.address());
  const message = [
    `Listening on ${url}`,
    'Put this in your client config:',
    JSON.stringify(
      {
        mcpServers: {
          'qa-testing-prompts': {
            url: `${url}/mcp`,
          },
        },
      },
      undefined,
      2
    ),
    'For legacy SSE transport support, you can use the /sse endpoint instead.',
  ].join('\n');
  // eslint-disable-next-line no-console
  console.error(message);
}
