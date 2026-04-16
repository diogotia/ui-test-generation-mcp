#!/usr/bin/env node

/**
 * MCP Generation Tools Runner
 * Runs generation tools against a configurable base URL (--base-url / project config).
 * 
 * Usage:
 *   node lib/mcp/run-generation-tools.js              # Run all tools
 *   node lib/mcp/run-generation-tools.js --tool generate_test_automation  # Run specific tool
 *   node lib/mcp/run-generation-tools.js --verbose    # Show detailed output
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  LOCALHOST_SCENARIOS,
  ALL_GENERATION_TOOLS,
  executeAllGenerationTools,
  executeAllGenerationToolsWithConfig,
  executeGenerationTools,
  executeGenerationToolsWithConfig,
  createGenerationToolsForProject,
  createAnalysisToolsForProject,
} from './generation-tools-spec.js';
import { loadProjectConfig } from '../../projects/index.js';
import { DEFAULT_BASE_URL } from '../constants/defaults.js';

// When a user specifies --project but no config exists, we can bootstrap
// a minimal configuration file so they don't have to run the secondary helper
// script.  This mirrors the defaults used by `scripts/create-and-run-project.js`.
async function ensureProjectConfig(projectId, baseUrl) {
  const projDir = path.join(__dirname, '..', '..', 'projects', projectId);
  const configPath = path.join(projDir, 'config.js');
  if (fs.existsSync(configPath))
    return; // nothing to do

  if (!fs.existsSync(projDir)) {
    fs.mkdirSync(projDir, { recursive: true });
  }

  const template = `const projectConfig = {
  id: '${projectId}',
  name: '${projectId}',
  baseUrl: '${baseUrl || ''}',
  framework: 'playwright',
  language: 'javascript',
  outputRoot: './artifacts/${projectId}',
  testsRoot: './tests/${projectId}',
  visualRoot: './artifacts/${projectId}/visual-tests',
  performanceRoot: './artifacts/${projectId}/performance-tests',
  accessibilityRoot: './artifacts/${projectId}/accessibility-tests',
  testSuitePath: './tests/${projectId}/generated-suite-${projectId}.json',
  testAutomationOutputPath: './tests/${projectId}/generated-${projectId}-{timestamp}.test.js',
  visualTestOutputPath: './tests/${projectId}/generated-visual-${projectId}.test.js',
  performanceTestOutputPath: './tests/${projectId}/generated-performance-${projectId}.test.js',
  accessibilityTestOutputPath: './tests/${projectId}/generated-accessibility-${projectId}.test.js',
  detectElementsTestOutputPath: './tests/${projectId}/generated-detect-elements-${projectId}.test.js',
  pages: ['/'],
  viewports: [
    { name: 'desktop', width: 1280, height: 720 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 667 },
  ],
  performance: {
    metrics: ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
    thresholds: { fcp: 1800, lcp: 2500, cls: 0.1, ttfb: 600, loadTime: 3000 },
    iterations: 3,
  },
  accessibility: {
    wcagLevel: 'AA',
    checkContrast: true,
    checkKeyboard: true,
    checkAriaLabels: true,
  },
  scenarios: [
    {
      id: 'SMOKE_1',
      name: 'Smoke: Homepage loads',
      steps: [
        'Navigate to: ${baseUrl || '/'}',
        'Wait for page content',
      ],
      expectedResults: [
        'Page loads successfully',
        'URL contains ${baseUrl || '/'}',
      ],
      tags: ['smoke', 'auto-generated'],
      viewports: ['desktop'],
    },
  ],
};

export default projectConfig;
`;
  fs.writeFileSync(configPath, template);
  console.log(`
🔧 Created default project config at ${configPath}`);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..', '..');

/**
 * Color utilities for terminal output
 */
class ColoredConsole {
  static COLORS = {
    RESET: '\x1b[0m',
    BRIGHT: '\x1b[1m',
    RED: '\x1b[31m',
    GREEN: '\x1b[32m',
    YELLOW: '\x1b[33m',
    BLUE: '\x1b[34m',
    CYAN: '\x1b[36m',
  };

  static log(text, color = 'RESET') {
    const colorCode = this.COLORS[color] || this.COLORS.RESET;
    console.log(`${colorCode}${text}${this.COLORS.RESET}`);
  }

  static header(text) {
    console.log('\n' + '═'.repeat(80));
    this.log(`  ${text}`, 'BRIGHT');
    console.log('═'.repeat(80) + '\n');
  }

  static section(text) {
    console.log('\n' + '▶ ' + text);
    console.log('─'.repeat(80));
  }

  static success(text) {
    this.log(`✓ ${text}`, 'GREEN');
  }

  static error(text) {
    this.log(`✗ ${text}`, 'RED');
  }

  static info(text) {
    this.log(`ℹ ${text}`, 'CYAN');
  }

  static warning(text) {
    this.log(`⚠ ${text}`, 'YELLOW');
  }
}

/**
 * Parse command line arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  return {
    tool: args.includes('--tool') ? args[args.indexOf('--tool') + 1] : null,
    verbose: args.includes('--verbose'),
    help: args.includes('--help') || args.includes('-h'),
    project: args.includes('--project') ? args[args.indexOf('--project') + 1] : null,
    baseUrl: args.includes('--base-url') ? args[args.indexOf('--base-url') + 1] : null,
  };
}

/**
 * Display help message
 */
function showHelp() {
  ColoredConsole.header('MCP GENERATION TOOLS RUNNER - HELP');
  console.log(`
Usage: node lib/mcp/run-generation-tools.js [options]

Options:
  --tool <name>      Run specific tool (see tool names below)
  --verbose          Show detailed output for each tool
  --help, -h         Show this help message
  --project <id>     Use (or create) a project config at ./projects/<id>/config.js
                      (will auto-generate a default file if missing)
  --base-url <url>   Override base URL from project config

Available Tools:
  1. generate_test_automation      - Generate test automation code
  2. create_test_suite             - Create comprehensive test suite
  3. generate_visual_tests         - Generate visual regression tests
  4. generate_performance_tests    - Generate performance tests
  5. generate_accessibility_tests  - Generate accessibility tests
  6. generate_detect_elements_tests - Generate selector-driven tests from detect_page_elements

Examples:
  # Run all tools
  node lib/mcp/run-generation-tools.js

  # Run specific tool
  node lib/mcp/run-generation-tools.js --tool generate_test_automation

  # Show detailed output
  node lib/mcp/run-generation-tools.js --verbose

Configuration:
  Base URL:  ${DEFAULT_BASE_URL} (override with --base-url or project config)
  Framework: Playwright
  Language: JavaScript
  Scenarios: ${LOCALHOST_SCENARIOS.length} acceptance criteria

  `);
  process.exit(0);
}

/**
 * Main runner
 */
async function main() {
  const args = parseArgs();

  if (args.help) {
    showHelp();
  }

  let projectConfig = null;
  let projectContext = null;
  if (args.project) {
    try {
      projectConfig = await loadProjectConfig(args.project);
    } catch (e) {
      // missing config – try to create a default one if we have a URL
      if (e.message && e.message.startsWith('Project config not found')) {
        console.warn(`
⚠ Project config for '${args.project}' not found. Creating default skeleton...`);
        await ensureProjectConfig(args.project, args.baseUrl);
        projectConfig = await loadProjectConfig(args.project);
      } else {
        throw e;
      }
    }
    if (args.baseUrl) {
      projectConfig = { ...projectConfig, baseUrl: args.baseUrl };
    }
    projectContext = createGenerationToolsForProject(projectConfig);
  }

  const targetBaseUrl = projectContext?.baseUrl || (args.baseUrl || DEFAULT_BASE_URL.replace(/\/$/, ''));
  const scenarios = projectContext?.scenarios || LOCALHOST_SCENARIOS;
  const toolConfigs = projectContext?.toolConfigs || ALL_GENERATION_TOOLS;
  const analysisOutputRoot = projectConfig?.outputRoot || path.join('.', 'artifacts', args.project || 'default');
  const analysisOutputPath = path.join(analysisOutputRoot, 'analysis-results.json');

  ColoredConsole.header('MCP GENERATION TOOLS RUNNER');
  ColoredConsole.log(`Target URL: ${targetBaseUrl}`, 'CYAN');
  ColoredConsole.log(`Timestamp: ${new Date().toISOString()}`, 'CYAN');

  // Display scenarios
  ColoredConsole.section('Test Scenarios');
  console.log(`Total Scenarios: ${scenarios.length}\n`);
  scenarios.forEach((scenario) => {
    ColoredConsole.info(`${scenario.id}: ${scenario.name}`);
    console.log(`  Tags: ${(scenario.tags || []).join(', ')}`);
    console.log(`  Viewports: ${(scenario.viewports || []).join(', ')}`);
  });

  // Display available tools
  ColoredConsole.section('Available Generation Tools');
  console.log(`Total Tools: ${toolConfigs.length}\n`);
  toolConfigs.forEach((tool, index) => {
    console.log(`${index + 1}. ${tool.name}`);
    console.log(`   ${tool.description}`);
  });

  if (projectConfig) {
    const canReuseExistingAnalysis = args.tool === 'generate_detect_elements_tests' && fs.existsSync(analysisOutputPath);
    if (!canReuseExistingAnalysis) {
      ColoredConsole.section('Running Analysis Tools');
      const analysisTools = createAnalysisToolsForProject(projectConfig, {
        includeCrawler: projectConfig.includeCrawler === true,
      });
      const analysisResults = await executeAllGenerationToolsWithConfig(
        analysisTools,
        targetBaseUrl,
        { truncateResult: false }
      );
      if (!fs.existsSync(analysisOutputRoot)) {
        fs.mkdirSync(analysisOutputRoot, { recursive: true });
      }
      fs.writeFileSync(analysisOutputPath, JSON.stringify(analysisResults, null, 2));
      ColoredConsole.success(`Analysis results saved to: ${analysisOutputPath}`);
    } else {
      ColoredConsole.section('Running Analysis Tools');
      ColoredConsole.info(`Skipping analysis; using existing file: ${analysisOutputPath}`);
    }

    ColoredConsole.section('Loading Analysis Results');
    const loadedAnalysis = JSON.parse(fs.readFileSync(analysisOutputPath, 'utf8'));
    ColoredConsole.info(
      `Analysis tools: ${loadedAnalysis.summary.succeeded}/${loadedAnalysis.summary.total} succeeded`
    );
  }

  // Execute tools
  ColoredConsole.section('Executing Generation Tools');

  let results;
  if (args.tool) {
    ColoredConsole.log(`Running specific tool: ${args.tool}`, 'YELLOW');
    results = projectContext
      ? await executeGenerationToolsWithConfig([args.tool], toolConfigs, targetBaseUrl)
      : await executeGenerationToolsWithConfig([args.tool], ALL_GENERATION_TOOLS, targetBaseUrl);
  } else {
    ColoredConsole.log(`Running all ${toolConfigs.length} generation tools`, 'YELLOW');
    results = projectContext
      ? await executeAllGenerationToolsWithConfig(toolConfigs, targetBaseUrl)
      : await executeAllGenerationToolsWithConfig(ALL_GENERATION_TOOLS, targetBaseUrl);
  }

  // Display results
  ColoredConsole.section('Execution Results');

  console.log(`\nTools Summary:`);
  console.log(`  Total: ${results.summary.total}`);
  ColoredConsole.success(`Succeeded: ${results.summary.succeeded}`);
  if (results.summary.failed > 0) {
    ColoredConsole.error(`Failed: ${results.summary.failed}`);
  }

  console.log('\nDetailed Results:\n');

  results.tools.forEach((toolResult, index) => {
    const statusIcon = toolResult.status === 'succeeded' ? '✓' : '✗';
    const statusColor = toolResult.status === 'succeeded' ? 'GREEN' : 'RED';

    ColoredConsole.log(`${index + 1}. ${toolResult.name}`, 'BRIGHT');
    ColoredConsole.log(`   Status: `, statusColor);
    process.stdout.write(`${toolResult.status}\n`);

    if (toolResult.description) {
      console.log(`   Description: ${toolResult.description}`);
    }

    if (args.verbose) {
      if (toolResult.result) {
        console.log(`   Output:`);
        const lines = toolResult.result.split('\n').slice(0, 5);
        lines.forEach(line => console.log(`     ${line}`));
        if (toolResult.result.split('\n').length > 5) {
          console.log(`     ... (truncated)`);
        }
      }
      if (toolResult.error) {
        ColoredConsole.error(`   Error: ${toolResult.error}`);
      }
    }
    console.log();
  });

  // Save results to file
  const outputPath = projectContext?.outputRoot
    ? path.join(projectContext.outputRoot, 'generation-tools-results.json')
    : path.join(__dirname, 'generation-tools-results.json');
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  ColoredConsole.success(`Results saved to: ${outputPath}`);

  // Final summary
  ColoredConsole.section('Final Summary');
  if (results.summary.failed === 0) {
    ColoredConsole.success(`All ${results.summary.total} tools executed successfully!`);
  } else {
    ColoredConsole.warning(
      `${results.summary.succeeded}/${results.summary.total} tools succeeded, ${results.summary.failed} failed`
    );
  }

  console.log(`\nNext Steps:`);
  console.log(`  1. Review generated test files in ./tests/`);
  console.log(`  2. Check visual test baseline in ./artifacts/`);
  console.log(`  3. Review accessibility report in ./artifacts/`);
  console.log(`  4. Accessibility generator now includes safer navigation handling (Continue click + domcontentloaded wait + 15s body visibility timeout).`);
  if (args.project) {
    // offer direct playwright command
    console.log(
      `  5. Run tests (Playwright) against this project: \`playwright test tests/${args.project}\``
    );
    // try to create npm script automatically if missing
    const pkgPath = path.join(repoRoot, 'package.json');
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const scriptName = `test-${args.project}`;
      if (!pkg.scripts) pkg.scripts = {};
      if (!pkg.scripts[scriptName]) {
        // ensure webServer doesn't try to start (most projects use remote URLs)
        pkg.scripts[scriptName] = `PW_SKIP_WEB_SERVER=1 playwright test tests/${args.project}`;
        fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
        console.log(`     ✅ Added npm script \`npm run ${scriptName}\` to package.json`);
      } else {
        console.log(`     (npm script \`npm run ${scriptName}\` already exists)`);
      }
    } catch (e) {
      console.error('     ⚠️ Could not update package.json:', e.message);
    }
  } else {
    console.log(`  5. Run tests with: PW_SKIP_WEB_SERVER=1 npx playwright test tests/<your-project>`);
  }

  console.log('\n' + '═'.repeat(80) + '\n');
}

// Run main
main().catch((error) => {
  ColoredConsole.error(`Fatal error: ${error.message}`);
  console.error(error);
  process.exit(1);
});
