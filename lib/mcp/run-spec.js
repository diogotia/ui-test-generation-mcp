#!/usr/bin/env node

/**
 * MCP Test Automation Module - Runner
 * Execute and test the MCP test automation specification
 */

import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

// Import test automation specs and handlers
import {
  ALL_TOOL_SPECS,
  ToolCategories,
  ToolCapabilities,
} from './test-automation-spec.js';

import {
  handlers,
} from './test-automation-handler.js';

import {
  getToolRegistry,
  getToolsByCategory,
  hasTool,
  getTool,
} from './integration.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

/**
 * Print section header
 */
function printHeader(title) {
  console.log('\n' + colors.bright + colors.blue + '═'.repeat(80) + colors.reset);
  console.log(colors.bright + colors.blue + `  ${title}` + colors.reset);
  console.log(colors.bright + colors.blue + '═'.repeat(80) + colors.reset + '\n');
}

/**
 * Print subsection
 */
function printSubsection(title) {
  console.log(colors.bright + colors.yellow + `\n▶ ${title}` + colors.reset);
  console.log(colors.yellow + '─'.repeat(60) + colors.reset);
}

/**
 * Print success message
 */
function printSuccess(message) {
  console.log(colors.green + `✓ ${message}` + colors.reset);
}

/**
 * Print info message
 */
function printInfo(message) {
  console.log(colors.blue + `ℹ ${message}` + colors.reset);
}

/**
 * Print warning message
 */
function printWarning(message) {
  console.log(colors.yellow + `⚠ ${message}` + colors.reset);
}

/**
 * Test tool specification loading
 */
async function testSpecLoading() {
  printSubsection('Tool Specification Loading');

  try {
    printInfo(`Total tools defined: ${ALL_TOOL_SPECS.length}`);
    
    ALL_TOOL_SPECS.forEach(spec => {
      printSuccess(`${spec.name}: ${spec.title}`);
    });

    return true;
  } catch (error) {
    console.error(colors.red + `✗ Error loading specs: ${error.message}` + colors.reset);
    return false;
  }
}

/**
 * Test tool categories
 */
async function testToolCategories() {
  printSubsection('Tool Categories');

  try {
    Object.entries(ToolCategories).forEach(([category, tools]) => {
      printInfo(`${category}: ${tools.length} tools`);
      tools.forEach(tool => {
        console.log(`  - ${tool}`);
      });
    });

    return true;
  } catch (error) {
    console.error(colors.red + `✗ Error with categories: ${error.message}` + colors.reset);
    return false;
  }
}

/**
 * Test tool capabilities
 */
async function testToolCapabilities() {
  printSubsection('Tool Capabilities');

  try {
    Object.entries(ToolCapabilities).forEach(([toolName, capability]) => {
      printInfo(`${toolName}`);
      console.log(`  Requires: ${capability.requires.join(', ')}`);
      console.log(`  Affects: ${capability.affects.join(', ')}`);
    });

    return true;
  } catch (error) {
    console.error(colors.red + `✗ Error with capabilities: ${error.message}` + colors.reset);
    return false;
  }
}

/**
 * Test tool handlers
 */
async function testToolHandlers() {
  printSubsection('Tool Handler Execution');

  const testCases = [
    {
      name: 'Generate Test Automation',
      tool: 'generate_test_automation',
      input: {
        scenarios: [
          {
            id: 'AC1',
            name: 'Test login flow',
            steps: ['Navigate to login', 'Enter credentials', 'Click login'],
            expectedResults: ['Logged in successfully'],
            viewports: ['desktop'],
          }
        ],
        framework: 'playwright',
        language: 'javascript',
        baseUrl: 'http://localhost:3000',
        outputFormat: 'code',
      }
    },
    {
      name: 'Analyze Test Scenarios',
      tool: 'analyze_test_scenarios',
      input: {
        url: 'http://localhost:3000',
        scenarios: ['Login', 'Form submission'],
        enableElementDetection: true,
        generateSelectors: true,
      }
    },
    {
      name: 'Detect Page Elements',
      tool: 'detect_page_elements',
      input: {
        url: 'http://localhost:3000',
        detectInteractive: true,
        generateDataTestIds: true,
      }
    },
  ];

  try {
    for (const testCase of testCases) {
      printInfo(`Testing: ${testCase.name}`);

      const handler = handlers[testCase.tool];
      if (!handler) {
        console.error(colors.red + `✗ Handler not found for ${testCase.tool}` + colors.reset);
        continue;
      }

      const result = await handler(testCase.input);
      
      if (result.isError) {
        console.error(colors.red + `✗ Error: ${result.content[0].text}` + colors.reset);
      } else {
        printSuccess(`Handler executed successfully`);
        // Show truncated output
        const output = result.content[0].text;
        const lines = output.split('\n');
        if (lines.length > 5) {
          console.log(`  ${lines.slice(0, 3).join('\n  ')}`);
          console.log(`  ... (${lines.length - 3} more lines)`);
        } else {
          console.log(`  ${output}`);
        }
      }
    }

    return true;
  } catch (error) {
    console.error(colors.red + `✗ Error testing handlers: ${error.message}` + colors.reset);
    return false;
  }
}

/**
 * Test tool registry
 */
async function testToolRegistry() {
  printSubsection('Tool Registry');

  try {
    const registry = getToolRegistry();
    
    printSuccess(`Registry loaded: ${registry.tools.length} tools`);
    
    // Test lookup functions
    const testTool = 'generate_test_automation';
    if (hasTool(testTool)) {
      printSuccess(`Tool "${testTool}" found in registry`);
      const tool = getTool(testTool);
      printInfo(`Tool: ${tool.title}`);
    }

    // Test category lookup
    const genTools = getToolsByCategory('generation');
    printSuccess(`Found ${genTools.length} generation tools`);

    return true;
  } catch (error) {
    console.error(colors.red + `✗ Error with registry: ${error.message}` + colors.reset);
    return false;
  }
}

/**
 * Generate test summary report
 */
function generateSummaryReport(results) {
  printHeader('TEST SUMMARY');

  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(r => r).length;
  const failedTests = totalTests - passedTests;

  console.log(`Total Tests: ${totalTests}`);
  console.log(colors.green + `Passed: ${passedTests}` + colors.reset);
  if (failedTests > 0) {
    console.log(colors.red + `Failed: ${failedTests}` + colors.reset);
  }
  console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

  console.log('\n' + colors.bright + 'Test Details:' + colors.reset);
  Object.entries(results).forEach(([test, passed]) => {
    const symbol = passed ? colors.green + '✓' : colors.red + '✗';
    const status = passed ? 'PASSED' : 'FAILED';
    console.log(`${symbol} ${test}: ${status}` + colors.reset);
  });
}

/**
 * Main test runner
 */
async function main() {
  printHeader('MCP TEST AUTOMATION MODULE - TEST RUNNER');

  console.log(colors.bright + 'Testing MCP Test Automation Specification' + colors.reset);
  console.log(`Location: ${__dirname}`);
  console.log(`Timestamp: ${new Date().toISOString()}\n`);

  const results = {};

  // Run tests
  results['Tool Specification Loading'] = await testSpecLoading();
  results['Tool Categories'] = await testToolCategories();
  results['Tool Capabilities'] = await testToolCapabilities();
  results['Tool Registry'] = await testToolRegistry();
  results['Tool Handler Execution'] = await testToolHandlers();

  // Generate report
  generateSummaryReport(results);

  // Print usage information
  printHeader('USAGE INFORMATION');

  console.log(colors.bright + 'MCP Server Integration:' + colors.reset);
  console.log(`
  import { createTestAutomationServer } from './lib/mcp/integration.js';
  
  const server = createTestAutomationServer(backendInstance);
  // Server now has test automation tools available
  `);

  console.log(colors.bright + '\nAvailable Tool Categories:' + colors.reset);
  Object.keys(ToolCategories).forEach(category => {
    console.log(`  - ${category}`);
  });

  console.log(colors.bright + '\nExample Usage:' + colors.reset);
  console.log(`
  // Generate test automation
  const result = await handlers['generate_test_automation']({
    scenarios: [{ id: 'AC1', name: '...', steps: [...], expectedResults: [...] }],
    framework: 'playwright',
    language: 'javascript',
    baseUrl: 'http://localhost:3000',
    outputFormat: 'code'
  });
  `);

  // Check overall success
  const allPassed = Object.values(results).every(r => r);
  process.exit(allPassed ? 0 : 1);
}

// Run main
main().catch(error => {
  console.error(colors.red + `Fatal error: ${error.message}` + colors.reset);
  process.exit(1);
});
