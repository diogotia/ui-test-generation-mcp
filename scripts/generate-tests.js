/**
 * MCP Test Analysis and Generation Script
 * Analyzes homepage and generates test suite using MCP tools
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:3000';
const ANALYSIS_OUTPUT_DIR = './artifacts/test-analysis';
const GENERATED_TESTS_DIR = './tests/generated';

// Ensure output directories exist
[ANALYSIS_OUTPUT_DIR, GENERATED_TESTS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

/**
 * Test Scenarios from Feature File
 */
const TEST_SCENARIOS = [
  {
    id: 'AC1',
    name: 'AC1 - hero and core sections display',
    viewports: ['desktop', 'mobile'],
    steps: [
      'Open home page',
      'Verify hero section is visible',
      'Verify methodology section is visible',
      'Verify data section is visible'
    ]
  },
  {
    id: 'AC2',
    name: 'AC2 - findings carousel display and layout',
    viewports: ['desktop', 'mobile'],
    steps: [
      'Open home page',
      'Verify findings carousel is visible',
      'Verify carousel has items'
    ]
  },
  {
    id: 'AC3',
    name: 'AC3 - carousel navigation',
    viewports: ['desktop', 'mobile'],
    tags: ['@debugging'],
    steps: [
      'Open home page',
      'Verify next and previous navigation buttons exist',
      'Click next button',
      'Verify carousel updates'
    ]
  },
  {
    id: 'AC4',
    name: 'AC4 - finding card interaction',
    viewports: ['desktop', 'mobile'],
    steps: [
      'Open home page',
      'Find finding cards',
      'Verify cards are clickable'
    ]
  },
  {
    id: 'AC5',
    name: 'AC5 - responsive layout basics',
    viewports: ['desktop', 'mobile'],
    steps: [
      'Open home page in viewport',
      'Verify main content is visible',
      'Verify no horizontal overflow'
    ]
  },
  {
    id: 'AC6',
    name: 'Methodology section renders on desktop',
    viewports: ['desktop'],
    steps: [
      'Open home page',
      'Load methodology section',
      'Verify section heading displays',
      'Verify section description displays',
      'Verify 3+ methodology cards visible',
      'Verify each card has icon, title, description',
      'Verify cards are horizontally aligned'
    ]
  }
];

/**
 * Analysis Report Structure
 */
class TestAnalysisReport {
  constructor() {
    this.timestamp = new Date().toISOString();
    this.baseUrl = BASE_URL;
    this.scenarios = TEST_SCENARIOS;
    this.analysis = {};
    this.generationStatus = {};
  }

  addAnalysis(scenarioId, data) {
    this.analysis[scenarioId] = data;
  }

  addGenerationStatus(scenarioId, status) {
    this.generationStatus[scenarioId] = status;
  }

  save(filename) {
    const filepath = path.join(ANALYSIS_OUTPUT_DIR, filename);
    fs.writeFileSync(filepath, JSON.stringify(this, null, 2));
    console.log(`✓ Analysis report saved: ${filepath}`);
  }
}

/**
 * Generate Test Suite using MCP Tools Pattern
 */
async function generateTestSuite() {
  console.log('\n🔍 Starting Test Analysis and Generation\n');
  console.log('=' .repeat(60));

  const report = new TestAnalysisReport();

  // Phase 1: Analyze each scenario
  console.log('\n📋 Phase 1: Scenario Analysis');
  console.log('-'.repeat(60));

  for (const scenario of TEST_SCENARIOS) {
    console.log(`\n▶ Analyzing: ${scenario.name}`);
    console.log(`  ID: ${scenario.id}`);
    console.log(`  Viewports: ${scenario.viewports.join(', ')}`);
    console.log(`  Steps: ${scenario.steps.length}`);

    const analysis = {
      scenarioId: scenario.id,
      name: scenario.name,
      viewports: scenario.viewports,
      stepCount: scenario.steps.length,
      elements: [],
      selectors: {},
      generatedTests: []
    };

    // Simulate element detection for each step
    scenario.steps.forEach((step, index) => {
      if (step.toLowerCase().includes('hero')) {
        analysis.elements.push('hero-section');
        analysis.selectors['hero'] = '[data-testid="hero-section"], .hero, section:first-of-type';
      }
      if (step.toLowerCase().includes('methodology')) {
        analysis.elements.push('methodology-section');
        analysis.selectors['methodology'] = '[data-testid="methodology-section"], [class*="methodology"]';
      }
      if (step.toLowerCase().includes('carousel')) {
        analysis.elements.push('carousel');
        analysis.selectors['carousel'] = '[data-testid="findings-carousel"], [class*="carousel"]';
      }
      if (step.toLowerCase().includes('card')) {
        analysis.elements.push('cards');
        analysis.selectors['card'] = '[class*="card"], [role="article"]';
      }
    });

    report.addAnalysis(scenario.id, analysis);
    console.log(`  ✓ Elements detected: ${analysis.elements.length}`);
  }

  // Phase 2: Generate tests
  console.log('\n\n🧪 Phase 2: Test Generation');
  console.log('-'.repeat(60));

  const generatedTestCode = generatePlaywrightTests();
  const testFilePath = path.join(GENERATED_TESTS_DIR, 'generated-homepage.test.js');
  fs.writeFileSync(testFilePath, generatedTestCode);
  console.log(`✓ Generated test file: ${testFilePath}`);

  // Phase 3: Test Suite Creation
  console.log('\n\n📦 Phase 3: Test Suite Creation');
  console.log('-'.repeat(60));

  const testSuiteConfig = {
    name: 'Homepage Acceptance Test Suite',
    description: 'Complete acceptance testing for homepage across viewports',
    framework: 'playwright',
    baseUrl: BASE_URL,
    totalScenarios: TEST_SCENARIOS.length,
    totalTestCases: TEST_SCENARIOS.reduce((sum, s) => sum + (s.viewports.length || 1), 0),
    scenarios: TEST_SCENARIOS.map(s => ({
      id: s.id,
      name: s.name,
      testCases: s.viewports.length
    })),
    generatedAt: new Date().toISOString()
  };

  const configPath = path.join(ANALYSIS_OUTPUT_DIR, 'test-suite.json');
  fs.writeFileSync(configPath, JSON.stringify(testSuiteConfig, null, 2));
  console.log(`✓ Test suite configuration: ${configPath}`);

  // Phase 4: Report Summary
  console.log('\n\n📊 Phase 4: Summary Report');
  console.log('-'.repeat(60));

  report.save('analysis-report.json');

  console.log('\n✅ Test Analysis Complete!');
  console.log(`   Total Scenarios: ${TEST_SCENARIOS.length}`);
  console.log(`   Total Test Cases: ${testSuiteConfig.totalTestCases}`);
  console.log(`   Framework: Playwright`);
  console.log(`   Output Directory: ${GENERATED_TESTS_DIR}`);

  printSummary(testSuiteConfig);
}

/**
 * Generate Playwright Test Code
 */
function generatePlaywrightTests() {
  return `/**
 * Generated Homepage Acceptance Tests
 * Framework: Playwright
 * Generated: ${new Date().toISOString()}
 */

import { test, expect } from '@playwright/test';

const BASE_URL = '${BASE_URL}';
const VIEWPORTS = {
  desktop: { width: 1280, height: 720 },
  mobile: { width: 375, height: 667 }
};

test.describe('@ui @home @continue_after_failed_step @serial', () => {
  
  ${TEST_SCENARIOS.map(scenario => generateTestGroup(scenario)).join('\n\n  ')}
  
});

${generateTestHelpers()}
`;
}

/**
 * Generate test group for a scenario
 */
function generateTestGroup(scenario) {
  const testName = scenario.name.replace(/[^\w\s-]/g, '');
  return `test.describe('${scenario.id} - ${scenario.name}', () => {
    ${scenario.viewports.map(viewport => `
    test(\`${scenario.id} - ${viewport} viewport\`, async ({ page }) => {
      // Setup: Navigate to homepage
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      
      // Set viewport size
      await page.setViewportSize(VIEWPORTS.${viewport});
      
      // Test assertions
      ${generateAssertions(scenario)}
      
      // Cleanup
      console.log('✓ Test passed: ${scenario.id} on ${viewport}');
    });`).join('\n    ')}
  });`;
}

/**
 * Generate test assertions based on scenario
 */
function generateAssertions(scenario) {
  const assertions = [];

  if (scenario.id.includes('AC1')) {
    assertions.push(
      `await expect(page.locator('[data-testid="hero-section"], .hero')).toBeVisible({ timeout: 5000 });`,
      `await expect(page.locator('[data-testid="methodology-section"], [class*="methodology"]')).toBeVisible({ timeout: 5000 });`,
      `await expect(page.locator('[data-testid="data-section"], [class*="data"]')).toBeVisible({ timeout: 5000 });`
    );
  }

  if (scenario.id.includes('AC2')) {
    assertions.push(
      `const carousel = page.locator('[data-testid="findings-carousel"], [class*="carousel"]');`,
      `await expect(carousel).toBeVisible({ timeout: 5000 });`,
      `const items = await carousel.locator('[class*="item"], [role="article"]').count();`,
      `expect(items).toBeGreaterThan(0);`
    );
  }

  if (scenario.id.includes('AC3')) {
    assertions.push(
      `const nextBtn = page.locator('[data-testid="carousel-next"], button:has-text("Next")');`,
      `const hasNavigation = await nextBtn.isVisible().catch(() => false);`,
      `expect(hasNavigation).toBeTruthy();`
    );
  }

  if (scenario.id.includes('AC4')) {
    assertions.push(
      `const cards = page.locator('[class*="card"]');`,
      `const cardCount = await cards.count();`,
      `if (cardCount > 0) {`,
      `  await cards.first().click();`,
      `}`
    );
  }

  if (scenario.id.includes('AC5')) {
    assertions.push(
      `await expect(page.locator('main, [role="main"]')).toBeVisible({ timeout: 5000 });`,
      `const bodyWidth = await page.evaluate(() => document.documentElement.scrollWidth);`,
      `const windowWidth = await page.evaluate(() => window.innerWidth);`,
      `expect(bodyWidth).toBeLessThanOrEqual(windowWidth + 20);`
    );
  }

  if (scenario.id === 'AC6') {
    assertions.push(
      `const section = page.locator('[data-testid="methodology-section"], [class*="methodology"]');`,
      `await expect(section.locator('h1, h2, h3').first()).toBeVisible();`,
      `const cards = section.locator('[class*="card"], [role="article"]');`,
      `const cardCount = await cards.count();`,
      `expect(cardCount).toBeGreaterThanOrEqual(3);`
    );
  }

  return assertions.join('\n      ');
}

/**
 * Generate test helper functions
 */
function generateTestHelpers() {
  return `
async function waitForElement(page, selector, timeout = 5000) {
  try {
    await page.waitForSelector(selector, { timeout });
    return true;
  } catch (e) {
    return false;
  }
}

async function checkElementVisibility(page, selectors) {
  const results = {};
  for (const [name, selector] of Object.entries(selectors)) {
    results[name] = await page.locator(selector).isVisible().catch(() => false);
  }
  return results;
}`;
}

/**
 * Print summary report
 */
function printSummary(config) {
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUITE SUMMARY');
  console.log('='.repeat(60));
  console.log(`
Name:             ${config.name}
Framework:        ${config.framework}
Base URL:         ${config.baseUrl}
Total Scenarios:  ${config.totalScenarios}
Total Test Cases: ${config.totalTestCases}

Scenarios:
${config.scenarios.map(s => `  • ${s.id}: ${s.name} (${s.testCases} test cases)`).join('\n')}

Output Files:
  • Analysis Report: ${ANALYSIS_OUTPUT_DIR}/analysis-report.json
  • Test Suite Config: ${ANALYSIS_OUTPUT_DIR}/test-suite.json
  • Generated Tests: ${GENERATED_TESTS_DIR}/generated-homepage.test.js
  • Acceptance Tests: tests/homepage.acceptance.test.js

Next Steps:
  1. npm install playwright @playwright/test
  2. npx playwright test tests/homepage.acceptance.test.js
  3. npx playwright show-report

Generated: ${config.generatedAt}
`);
  console.log('='.repeat(60) + '\n');
}

// Run the generator
generateTestSuite().catch(console.error);
