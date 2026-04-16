/**
 * MCP Test Automation Specification
 * Generation Tools Runner for http://localhost:3000/
 * 
 * This specification runs generation tools targeting localhost:3000
 */

import path from 'path';
import { handlers } from './test-automation-handler.js';

/**
 * Test scenarios for localhost:3000
 */
export const LOCALHOST_SCENARIOS = [
  {
    id: 'AC1',
    name: 'Homepage hero section display',
    steps: [
      'Navigate to homepage',
      'Wait for hero section to load',
      'Verify hero content is visible',
    ],
    expectedResults: [
      'Hero section displays correctly',
      'Hero title and description are visible',
      'Call-to-action button is present',
    ],
    viewports: ['desktop', 'mobile'],
    tags: ['homepage', 'hero', 'critical'],
  },
  {
    id: 'AC2',
    name: 'Features section interaction',
    steps: [
      'Scroll to features section',
      'Verify feature cards are displayed',
      'Click on feature card',
      'Verify feature details expand',
    ],
    expectedResults: [
      'Feature cards are visible',
      'Click interaction works',
      'Feature details display correctly',
    ],
    viewports: ['desktop', 'mobile'],
    tags: ['features', 'interactive'],
  },
  {
    id: 'AC3',
    name: 'Navigation menu functionality',
    steps: [
      'Load homepage',
      'Verify navigation menu is visible',
      'Click menu items',
      'Verify navigation to correct pages',
    ],
    expectedResults: [
      'Navigation menu is accessible',
      'All menu items are clickable',
      'Navigation routes work correctly',
    ],
    viewports: ['desktop', 'mobile'],
    tags: ['navigation', 'menu'],
  },
  {
    id: 'AC4',
    name: 'Form submission',
    steps: [
      'Locate form on page',
      'Fill form fields with test data',
      'Submit form',
      'Verify success message',
    ],
    expectedResults: [
      'Form fields are accessible',
      'Form submission succeeds',
      'Success feedback is displayed',
    ],
    viewports: ['desktop', 'mobile'],
    tags: ['forms', 'submission'],
  },
  {
    id: 'AC5',
    name: 'Responsive layout across viewports',
    steps: [
      'Load page at desktop resolution',
      'Verify desktop layout',
      'Resize to tablet',
      'Verify tablet layout',
      'Resize to mobile',
      'Verify mobile layout',
    ],
    expectedResults: [
      'Desktop layout is correct',
      'Tablet layout is responsive',
      'Mobile layout is optimized',
      'No horizontal scrolling',
    ],
    viewports: ['desktop', 'tablet', 'mobile'],
    tags: ['responsive', 'design'],
  },
];

/**
 * Configuration for generation tools
 */
export const GENERATION_TOOLS_CONFIG = {
  baseUrl: 'http://localhost:3000',
  framework: 'playwright',
  language: 'javascript',
  outputFormat: 'code',
  scenarios: LOCALHOST_SCENARIOS,
};

/**
 * Tool: Generate Test Automation
 */
export const generateTestAutomationConfig = {
  name: 'generate_test_automation',
  description: 'Generate automated test code from scenarios',
  config: {
    scenarios: LOCALHOST_SCENARIOS,
    framework: 'playwright',
    language: 'javascript',
    baseUrl: 'http://localhost:3000',
    outputFormat: 'file',
    outputDir: './tests',
  },
};

/**
 * Tool: Create Test Suite
 */
export const createTestSuiteConfig = {
  name: 'create_test_suite',
  description: 'Create comprehensive test suite',
  config: {
    baseUrl: 'http://localhost:3000',
    testScenarios: [
      'Homepage hero section display',
      'Features section interaction',
      'Navigation menu functionality',
      'Form submission',
      'Responsive layout across viewports',
    ],
    framework: 'playwright',
    includeAssertions: true,
    includeDataDriven: true,
    includeErrorHandling: true,
    outputPath: './tests/generated-suite-localhost.js',
  },
};

/**
 * Tool: Generate Visual Tests
 */
export const generateVisualTestsConfig = {
  name: 'generate_visual_tests',
  description: 'Generate visual regression tests',
  config: {
    url: 'http://localhost:3000',
    pages: [
      '/',
      '/features',
      '/about',
      '/contact',
    ],
    viewports: [
      { name: 'desktop', width: 1280, height: 720 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 375, height: 667 },
    ],
    generateBaseline: true,
    outputPath: './tests/visual/localhost',
  },
};

/**
 * Tool: Generate Performance Tests
 */
export const generatePerformanceTestsConfig = {
  name: 'generate_performance_tests',
  description: 'Generate performance measurement tests',
  config: {
    url: 'http://localhost:3000',
    metrics: ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
    thresholds: {
      fcp: 1800,      // First Contentful Paint
      lcp: 2500,      // Largest Contentful Paint
      cls: 0.1,       // Cumulative Layout Shift
      ttfb: 600,      // Time to First Byte
      loadTime: 3000, // Total load time
    },
    iterations: 3,
  },
};

/**
 * Tool: Generate Accessibility Tests
 */
export const generateAccessibilityTestsConfig = {
  name: 'generate_accessibility_tests',
  description: 'Generate WCAG compliance tests',
  config: {
    url: 'http://localhost:3000',
    wcagLevel: 'AA',
    checkContrast: true,
    checkKeyboard: true,
    checkAriaLabels: true,
    outputPath: './tests/accessibility/localhost',
  },
};

/**
 * Tool: Generate Detect Elements Tests
 */
export const generateDetectElementsTestsConfig = {
  name: 'generate_detect_elements_tests',
  description: 'Generate selector-driven tests from detect_page_elements analysis',
  config: {
    url: 'http://localhost:3000',
    outputPath: './tests/generated-detect-elements-localhost.test.js',
    includeHrefAssertions: true,
  },
};

/**
 * All generation tools configurations
 */
export const ALL_GENERATION_TOOLS = [
  generateTestAutomationConfig,
  createTestSuiteConfig,
  generateVisualTestsConfig,
  generatePerformanceTestsConfig,
  generateAccessibilityTestsConfig,
  generateDetectElementsTestsConfig,
];

/**
 * Execute all generation tools
 */
export async function executeAllGenerationTools() {
  return executeAllGenerationToolsWithConfig(ALL_GENERATION_TOOLS, GENERATION_TOOLS_CONFIG.baseUrl);
}

export async function executeAllGenerationToolsWithConfig(toolConfigs, baseUrl, options = {}) {
  const truncateResult = options.truncateResult !== false;
  const maxLength = options.maxLength ?? 500;
  const results = {
    timestamp: new Date().toISOString(),
    baseUrl,
    tools: [],
    summary: {
      total: toolConfigs.length,
      succeeded: 0,
      failed: 0,
    },
  };

  for (const toolConfig of toolConfigs) {
    try {
      const handler = handlers[toolConfig.name];
      if (!handler) {
        throw new Error(`Handler not found for ${toolConfig.name}`);
      }

      const result = await handler(toolConfig.config);
      const textResult = result.content?.[0]?.text ?? '';

      results.tools.push({
        name: toolConfig.name,
        description: toolConfig.description,
        status: result.isError ? 'failed' : 'succeeded',
        result: truncateResult ? textResult.substring(0, maxLength) : textResult,
      });

      if (!result.isError) {
        results.summary.succeeded++;
      } else {
        results.summary.failed++;
      }
    } catch (error) {
      results.tools.push({
        name: toolConfig.name,
        description: toolConfig.description,
        status: 'error',
        error: error.message,
      });
      results.summary.failed++;
    }
  }

  return results;
}

/**
 * Execute specific generation tools
 */
export async function executeGenerationTools(toolNames = []) {
  return executeGenerationToolsWithConfig(toolNames, ALL_GENERATION_TOOLS, GENERATION_TOOLS_CONFIG.baseUrl);
}

export async function executeGenerationToolsWithConfig(toolNames = [], toolConfigs, baseUrl, options = {}) {
  const truncateResult = options.truncateResult !== false;
  const maxLength = options.maxLength ?? 500;
  if (toolNames.length === 0) {
    return executeAllGenerationToolsWithConfig(toolConfigs, baseUrl, options);
  }

  const results = {
    timestamp: new Date().toISOString(),
    baseUrl,
    tools: [],
    summary: {
      total: toolNames.length,
      succeeded: 0,
      failed: 0,
    },
  };

  for (const toolName of toolNames) {
    const toolConfig = toolConfigs.find(t => t.name === toolName);
    if (!toolConfig) {
      results.tools.push({
        name: toolName,
        status: 'not_found',
        error: `Tool ${toolName} not found`,
      });
      results.summary.failed++;
      continue;
    }

    try {
      const handler = handlers[toolName];
      if (!handler) {
        throw new Error(`Handler not found for ${toolName}`);
      }

      const result = await handler(toolConfig.config);
      const textResult = result.content?.[0]?.text ?? '';

      results.tools.push({
        name: toolName,
        description: toolConfig.description,
        status: result.isError ? 'failed' : 'succeeded',
        result: truncateResult ? textResult.substring(0, maxLength) : textResult,
      });

      if (!result.isError) {
        results.summary.succeeded++;
      } else {
        results.summary.failed++;
      }
    } catch (error) {
      results.tools.push({
        name: toolName,
        status: 'error',
        error: error.message,
      });
      results.summary.failed++;
    }
  }

  return results;
}

export function createGenerationToolsForProject(projectConfig) {
  const baseUrl = projectConfig.baseUrl;
  const scenarios = projectConfig.scenarios || [];
  const testsRoot = projectConfig.testsRoot || path.join('.', 'tests', projectConfig.id);
  const outputRoot = projectConfig.outputRoot || path.join('.', 'artifacts', projectConfig.id);
  const visualRoot = projectConfig.visualRoot || path.join(outputRoot, 'visual-tests');
  const performanceRoot = projectConfig.performanceRoot || path.join(outputRoot, 'performance-tests');
  const accessibilityRoot = projectConfig.accessibilityRoot || path.join(outputRoot, 'accessibility-tests');

  const generateTestAutomation = {
    name: 'generate_test_automation',
    description: 'Generate automated test code from scenarios',
    config: {
      scenarios,
      framework: projectConfig.framework || 'playwright',
      language: projectConfig.language || 'javascript',
      baseUrl,
      outputFormat: 'file',
      outputPath: projectConfig.testAutomationOutputPath
        || path.join(testsRoot, `generated-${projectConfig.id}-{timestamp}.test.js`),
      analysisPath: projectConfig.analysisPath
        || path.join(outputRoot, 'analysis-results.json'),
    },
  };

  const createTestSuite = {
    name: 'create_test_suite',
    description: 'Create comprehensive test suite',
    config: {
      baseUrl,
      testScenarios: scenarios.map(scenario => scenario.name),
      framework: projectConfig.framework || 'playwright',
      includeAssertions: true,
      includeDataDriven: true,
      includeErrorHandling: true,
      outputPath: projectConfig.testSuitePath || path.join(testsRoot, `generated-suite-${projectConfig.id}.json`),
    },
  };

  const generateVisualTests = {
    name: 'generate_visual_tests',
    description: 'Generate visual regression tests',
    config: {
      url: baseUrl,
      pages: projectConfig.pages || ['/'],
      viewports: projectConfig.viewports || [
        { name: 'desktop', width: 1280, height: 720 },
        { name: 'tablet', width: 768, height: 1024 },
        { name: 'mobile', width: 375, height: 667 },
      ],
      generateBaseline: true,
      outputPath: visualRoot,
      testOutputPath: projectConfig.visualTestOutputPath
        || path.join(testsRoot, `generated-visual-${projectConfig.id}.test.js`),
    },
  };

  const generatePerformanceTests = {
    name: 'generate_performance_tests',
    description: 'Generate performance measurement tests',
    config: {
      url: baseUrl,
      metrics: projectConfig.performance?.metrics || ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
      thresholds: projectConfig.performance?.thresholds || {
        fcp: 1800,
        lcp: 2500,
        cls: 0.1,
        ttfb: 600,
        loadTime: 3000,
      },
      iterations: projectConfig.performance?.iterations || 3,
      outputPath: performanceRoot,
      testOutputPath: projectConfig.performanceTestOutputPath
        || path.join(testsRoot, `generated-performance-${projectConfig.id}.test.js`),
    },
  };

  const generateAccessibilityTests = {
    name: 'generate_accessibility_tests',
    description: 'Generate WCAG compliance tests',
    config: {
      url: baseUrl,
      wcagLevel: projectConfig.accessibility?.wcagLevel || 'AA',
      checkContrast: projectConfig.accessibility?.checkContrast ?? true,
      checkKeyboard: projectConfig.accessibility?.checkKeyboard ?? true,
      checkAriaLabels: projectConfig.accessibility?.checkAriaLabels ?? true,
      outputPath: accessibilityRoot,
      testOutputPath: projectConfig.accessibilityTestOutputPath
        || path.join(testsRoot, `generated-accessibility-${projectConfig.id}.test.js`),
    },
  };

  const generateDetectElementsTests = {
    name: 'generate_detect_elements_tests',
    description: 'Generate selector-driven tests from detect_page_elements analysis',
    config: {
      url: baseUrl,
      analysisPath: projectConfig.analysisPath
        || path.join(outputRoot, 'analysis-results.json'),
      outputPath: projectConfig.detectElementsTestOutputPath
        || path.join(testsRoot, `generated-detect-elements-${projectConfig.id}.test.js`),
      includeHrefAssertions: projectConfig.includeHrefAssertions ?? true,
    },
  };

  return {
    scenarios,
    baseUrl,
    outputRoot,
    toolConfigs: [
      generateTestAutomation,
      createTestSuite,
      generateVisualTests,
      generatePerformanceTests,
      generateAccessibilityTests,
      generateDetectElementsTests,
    ],
  };
}

export function createAnalysisToolsForProject(projectConfig, options = {}) {
  const baseUrl = projectConfig.baseUrl;
  const scenarios = projectConfig.scenarios || [];
  const scenarioNames = scenarios.map(scenario => scenario.name);
  const includeCrawler = options.includeCrawler === true;
  const outputRoot = projectConfig.outputRoot || path.join('.', 'artifacts', projectConfig.id || 'default');
  const crawlOutputRoot = path.join(outputRoot, 'webcrawl');
  const contentMapPath = path.join(outputRoot, 'linked-content.json');
  const crawlIndexPath = path.join(outputRoot, 'crawl-index.md');

  const tools = [
    {
      name: 'analyze_test_scenarios',
      description: 'Analyze test scenarios for elements and selectors',
      config: {
        url: baseUrl,
        scenarios: scenarioNames,
        enableElementDetection: true,
        generateSelectors: true,
        detectDynamicContent: true,
      },
    },
    {
      name: 'detect_page_elements',
      description: 'Detect interactive elements for automation',
      config: {
        url: baseUrl,
        detectInteractive: true,
        generateDataTestIds: false,
        includeAccessibility: true,
      },
    },
  ];

  if (includeCrawler) {
    tools.push(
      {
        name: 'extract_content',
        description: 'Extract website content as markdown',
        config: {
          url: baseUrl,
          outputDir: crawlOutputRoot,
          extractContent: true,
          mapLinks: true,
        },
      },
      {
        name: 'scan_linked_content',
        description: 'Scan linked pages and build content map',
        config: {
          url: baseUrl,
          outputDir: crawlOutputRoot,
          outputPath: contentMapPath,
          extractContent: true,
          mapLinks: true,
          maxLinkedPages: 10,
          sameOriginOnly: true,
        },
      },
      {
        name: 'create_index',
        description: 'Create markdown index from content map',
        config: {
          contentMapPath,
          outputPath: crawlIndexPath,
        },
      },
    );
  }

  return tools;
}

export default {
  LOCALHOST_SCENARIOS,
  GENERATION_TOOLS_CONFIG,
  generateTestAutomationConfig,
  createTestSuiteConfig,
  generateVisualTestsConfig,
  generatePerformanceTestsConfig,
  generateAccessibilityTestsConfig,
  ALL_GENERATION_TOOLS,
  executeAllGenerationTools,
  executeGenerationTools,
  executeAllGenerationToolsWithConfig,
  executeGenerationToolsWithConfig,
  createGenerationToolsForProject,
  createAnalysisToolsForProject,
};
