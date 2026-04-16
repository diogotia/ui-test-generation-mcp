import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  ErrorCode,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { PROMPTS, renderPrompt } from './prompts.js';

export function createServer(serverInfo) {
  const server = new Server(
    { name: serverInfo.name, version: serverInfo.version },
    {
      capabilities: {
        prompts: {
          listChanged: false,
        },
      },
    }
  );

  server.setRequestHandler(ListPromptsRequestSchema, async () => ({
    prompts: PROMPTS,
  }));

  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    const result = renderPrompt(request.params.name, request.params.arguments || {});
    if (!result) {
      throw new McpError(
        ErrorCode.InvalidParams,
        `Prompt ${request.params.name} not found`
      );
    }
    return result;
  });

  return server;
}

export async function connect(serverInfo, transport) {
  const server = createServer(serverInfo);
  await server.connect(transport);
}
