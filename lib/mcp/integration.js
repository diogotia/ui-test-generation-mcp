/**
 * MCP Server Integration with Test Automation
 * Extends the MCP server with test automation capabilities
 */

import {
  ALL_TOOL_SPECS,
  ToolCategories,
  ToolCapabilities,
} from './test-automation-spec.js';

import {
  handlers,
} from './test-automation-handler.js';

/**
 * Create MCP server with test automation tools
 */
export function createTestAutomationServer(backend) {
  const originalTools = backend.tools?.() || [];
  const testAutomationTools = ALL_TOOL_SPECS.map(spec => ({
    ...spec,
    handler: handlers[spec.name],
  }));

  return {
    name: backend.name,
    version: backend.version,
    get onclose() {
      return backend.onclose;
    },
    set onclose(value) {
      backend.onclose = value;
    },
    initialize: async () => {
      if (backend.initialize) {
        await backend.initialize();
      }
    },
    tools: () => [...originalTools, ...testAutomationTools],
    callTool: async (tool, args) => {
      const handler = handlers[tool.name];
      if (handler) {
        return await handler(args);
      }
      return backend.callTool?.(tool, args);
    },
    serverInitialized: (version) => backend.serverInitialized?.(version),
    serverClosed: () => backend.serverClosed?.(),
    testAutomation: {
      categories: ToolCategories,
      capabilities: ToolCapabilities,
      supportedFrameworks: ['playwright', 'cypress', 'selenium'],
      supportedLanguages: ['javascript', 'typescript', 'python'],
    },
  };
}

/**
 * Get tool registry
 */
export function getToolRegistry() {
  return {
    tools: ALL_TOOL_SPECS,
    categories: ToolCategories,
    capabilities: ToolCapabilities,
    handlers,
  };
}

/**
 * Get tools by category
 */
export function getToolsByCategory(category) {
  const toolNames = ToolCategories[category] || [];
  return ALL_TOOL_SPECS.filter(spec => toolNames.includes(spec.name));
}

/**
 * Check if tool exists
 */
export function hasTool(toolName) {
  return ALL_TOOL_SPECS.some(spec => spec.name === toolName);
}

/**
 * Get tool by name
 */
export function getTool(toolName) {
  return ALL_TOOL_SPECS.find(spec => spec.name === toolName);
}

export default {
  createTestAutomationServer,
  getToolRegistry,
  getToolsByCategory,
  hasTool,
  getTool,
};
