#!/usr/bin/env node

import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');

/**
 * Parse command-line arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const genUrl = args.includes('--gen-url') ? args[args.indexOf('--gen-url') + 1] : 'http://localhost:3000/findings';
  const testUrl = args.includes('--test-url') ? args[args.indexOf('--test-url') + 1] : 'http://localhost:1000/findings';
  const help = args.includes('--help') || args.includes('-h');

  return { genUrl, testUrl, help };
}

/**
 * Display help message
 */
function showHelp() {
  console.log(`
Usage: node scripts/run-regression-and-test.js [options]

Options:
  --gen-url <url>    URL for test generation (default: http://localhost:3000/findings)
  --test-url <url>   URL for test execution (default: http://localhost:1000/findings)
  --help, -h         Show this help message

Examples:
  # Use defaults
  node scripts/run-regression-and-test.js

  # Custom URLs
  node scripts/run-regression-and-test.js \\
    --gen-url https://staging.example.com \\
    --test-url https://production.example.com

  # Single custom URL (for both generation and testing)
  node scripts/run-regression-and-test.js \\
    --gen-url https://example.com \\
    --test-url https://example.com
  `);
  process.exit(0);
}

const { genUrl, testUrl, help } = parseArgs();

if (help) {
  showHelp();
}

console.log('🚀 Starting MCP Regression and Test Run');
console.log('=====================================');
console.log(`Generation URL: ${genUrl}`);
console.log(`Test URL:       ${testUrl}\n`);

// Step 1: Run MCP generator
console.log(`📝 Step 1: Generating tests for ${genUrl}`);
try {
  execSync(`node lib/mcp/generate_mcp_regression.js --base-url "${genUrl}"`, {
    cwd: repoRoot,
    stdio: 'inherit'
  });
  console.log('✅ Test generation completed');
} catch (error) {
  console.error('❌ Test generation failed:', error.message);
  process.exit(1);
}

// Step 2: Run tests against test URL
console.log(`\n🧪 Step 2: Running generated tests against ${testUrl}`);
try {
  // Override baseURL using environment variable
  const env = { ...process.env, PLAYWRIGHT_BASE_URL: testUrl };
  execSync('npx playwright test', {
    cwd: repoRoot,
    env,
    stdio: 'inherit'
  });
  console.log('✅ Test execution completed');
} catch (error) {
  console.error('❌ Test execution failed:', error.message);
  process.exit(1);
}

console.log('\n🎉 MCP Regression and Test Run completed successfully!');
console.log('Check artifacts/ and test-results/ for detailed reports.');
