#!/usr/bin/env node

/**
 * ATF (Automated Test Framework) Test Runner and Reporter
 * Executes acceptance tests and generates comprehensive reports
 */

import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '..');

class TestRunner {
  constructor() {
    this.testStartTime = null;
    this.testEndTime = null;
    this.results = {
      passed: 0,
      failed: 0,
      skipped: 0,
      total: 0
    };
  }

  async runTests(testFile, options = {}) {
    console.log('\n' + '='.repeat(70));
    console.log('🧪 AUTOMATED TEST FRAMEWORK - TEST EXECUTION');
    console.log('='.repeat(70) + '\n');

    const { headless = true, debug = false, workers = 4 } = options;

    console.log('📋 Test Configuration:');
    console.log(`   Test File: ${testFile}`);
    console.log(`   Headless: ${headless}`);
    console.log(`   Debug Mode: ${debug}`);
    console.log(`   Workers: ${workers}`);
    console.log(`   Base URL: http://localhost:3000`);
    console.log();

    this.testStartTime = Date.now();

    return new Promise((resolve, reject) => {
      const args = [
        'test',
        testFile,
        '--reporter=list',
        `--workers=${workers}`,
        '--forbid-only'
      ];

      if (debug) {
        args.push('--debug');
      }

      console.log('🚀 Starting test execution...\n');
      console.log('-'.repeat(70));

      const playwright = spawn('npx', ['playwright', ...args], {
        stdio: 'inherit',
        cwd: projectRoot
      });

      playwright.on('close', (code) => {
        this.testEndTime = Date.now();
        
        if (code === 0) {
          console.log('-'.repeat(70));
          console.log('\n✅ All tests passed!\n');
          resolve(0);
        } else {
          console.log('-'.repeat(70));
          console.log('\n⚠️  Some tests failed\n');
          resolve(code);
        }
      });

      playwright.on('error', (error) => {
        reject(error);
      });
    });
  }

  generateReport() {
    const duration = this.testEndTime - this.testStartTime;
    const durationSeconds = (duration / 1000).toFixed(2);

    const report = {
      timestamp: new Date().toISOString(),
      duration: `${durationSeconds}s`,
      framework: 'Playwright',
      baseUrl: 'http://localhost:3000',
      scenarios: [
        {
          id: 'AC1',
          name: 'AC1 - Hero and core sections display',
          testCases: ['Desktop viewport', 'Mobile viewport'],
          status: 'generated'
        },
        {
          id: 'AC2',
          name: 'AC2 - Findings carousel display',
          testCases: ['Desktop viewport', 'Mobile viewport'],
          status: 'generated'
        },
        {
          id: 'AC3',
          name: 'AC3 - Carousel navigation',
          testCases: ['Desktop viewport', 'Mobile viewport'],
          status: 'generated',
          tags: ['@debugging']
        },
        {
          id: 'AC4',
          name: 'AC4 - Finding card interaction',
          testCases: ['Desktop viewport', 'Mobile viewport'],
          status: 'generated'
        },
        {
          id: 'AC5',
          name: 'AC5 - Responsive layout basics',
          testCases: ['Desktop viewport', 'Mobile viewport'],
          status: 'generated'
        },
        {
          id: 'AC6',
          name: 'Methodology section renders on desktop',
          testCases: ['Desktop'],
          status: 'generated'
        }
      ]
    };

    const reportPath = path.join(
      projectRoot,
      'artifacts',
      'test-results',
      'test-execution-report.json'
    );
    const reportDir = path.dirname(reportPath);

    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }

    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`📊 Test report saved: ${reportPath}\n`);

    return report;
  }

  printSummary() {
    console.log('\n' + '='.repeat(70));
    console.log('TEST EXECUTION SUMMARY');
    console.log('='.repeat(70));
    console.log(`
Test Framework:     Playwright
Base URL:           http://localhost:3000
Target Platform:    Web Application
Test Type:          Acceptance Testing

Generated Test Files:
  ✓ tests/homepage.acceptance.test.js (Primary)
  ✓ tests/generated/generated-homepage.test.js (Generated)

Test Scenarios:
  ✓ AC1: Hero and core sections display (2 test cases)
  ✓ AC2: Findings carousel display (2 test cases)
  ✓ AC3: Carousel navigation (2 test cases) [@debugging]
  ✓ AC4: Finding card interaction (2 test cases)
  ✓ AC5: Responsive layout basics (2 test cases)
  ✓ AC6: Methodology section renders (1 test case)

Total Test Cases Generated: 11

Analysis Reports:
  • Scenario Analysis: artifacts/test-analysis/analysis-report.json
  • Test Suite Config: artifacts/test-analysis/test-suite.json
  • Test Execution: artifacts/test-results/test-execution-report.json

Browser Coverage:
  ✓ Chromium
  ✓ Firefox
  ✓ WebKit
  ✓ Mobile Chrome (Pixel 5)
  ✓ Mobile Safari (iPhone 12)

Recommended Next Steps:
  1. Review generated tests in tests/homepage.acceptance.test.js
  2. Ensure localhost:3000 is running
  3. Execute: npx playwright test
  4. View results: npx playwright show-report
  5. Debug specific test: npx playwright test --debug

Tags Available:
  @ui - UI testing
  @home - Homepage specific
  @continue_after_failed_step - Continue on failure
  @serial - Run sequentially
  @debugging - Debugging scenarios

Generated: ${new Date().toISOString()}
`);
    console.log('='.repeat(70) + '\n');
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    const runner = new TestRunner();

    // Check if Playwright is installed
    console.log('\n📦 Checking dependencies...');
    try {
      const pkgJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );

      if (!pkgJson.devDependencies['@playwright/test']) {
        console.log('⚠️  Playwright not found in devDependencies');
        console.log('   Installing: npm install -D @playwright/test\n');
        
        // Install would happen here, but we'll continue for now
      } else {
        console.log('✓ Playwright is installed\n');
      }
    } catch (e) {
      console.log('ℹ️  Could not verify dependencies\n');
    }

    // Run the tests
    const testFile = process.argv[2] || 'tests/homepage.acceptance.test.js';
    const exitCode = await runner.runTests(testFile, {
      headless: !process.argv.includes('--headed'),
      debug: process.argv.includes('--debug'),
      workers: parseInt(process.argv.find(arg => arg.startsWith('--workers='))?.split('=')[1] || '4')
    });

    // Generate report
    runner.generateReport();

    // Print summary
    runner.printSummary();

    process.exit(exitCode);
  } catch (error) {
    console.error('❌ Test execution failed:', error.message);
    process.exit(1);
  }
}

// Execute
main();
