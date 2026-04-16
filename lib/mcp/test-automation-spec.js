/**
 * MCP Test Automation Specification
 * New tools and handlers for automated test generation and execution
 * 
 * This module extends the core MCP server with test-specific functionality
 */

import { z } from 'zod';

/**
 * Test Generation Tool Specification
 */
export const TestGenerationToolSpec = {
  name: 'generate_test_automation',
  title: 'Generate Test Automation from Scenarios',
  description: 'Generate automated test code from manual test scenarios and acceptance criteria',
  type: 'readOnly',
  inputSchema: z.object({
    scenarios: z.array(z.object({
      id: z.string().describe('Unique scenario identifier'),
      name: z.string().describe('Scenario name'),
      steps: z.array(z.string()).describe('Manual test steps'),
      expectedResults: z.array(z.string()).describe('Expected outcomes'),
      viewports: z.array(z.string()).optional().describe('Viewport configurations to test'),
      tags: z.array(z.string()).optional().describe('Scenario tags'),
    })).describe('Array of test scenarios to automate'),
    framework: z.enum(['playwright', 'cypress', 'selenium']).default('playwright').describe('Test framework to generate'),
    language: z.enum(['javascript', 'typescript', 'python']).default('javascript').describe('Output programming language'),
    baseUrl: z.string().url().describe('Base URL for testing'),
    outputFormat: z.enum(['file', 'code', 'json']).default('code').describe('Output format'),
    outputPath: z.string().optional().describe('Optional output file path when outputFormat is file'),
    outputDir: z.string().optional().describe('Optional output directory when outputFormat is file'),
  })
};

/**
 * Test Analysis Tool Specification
 */
export const TestAnalysisToolSpec = {
  name: 'analyze_test_scenarios',
  title: 'Analyze Test Scenarios',
  description: 'Analyze test scenarios to identify elements, selectors, and potential automation challenges',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().describe('URL to analyze'),
    urls: z.array(z.string().url()).optional().describe('Batch URLs to analyze'),
    scenarios: z.array(z.string()).describe('Test scenarios to analyze'),
    enableElementDetection: z.boolean().default(true).describe('Automatically detect page elements'),
    generateSelectors: z.boolean().default(true).describe('Generate element selectors'),
    detectDynamicContent: z.boolean().default(true).describe('Detect dynamic/async content'),
    enableCrawl: z.boolean().default(false).describe('Extract content and map links for the target URLs'),
    extractContent: z.boolean().default(true).describe('Extract page content and save as markdown'),
    mapLinks: z.boolean().default(true).describe('Map page links and structure'),
    outputDir: z.string().optional().describe('Output directory for markdown files'),
    maxConcurrentRequests: z.number().default(5).describe('Maximum parallel crawl requests'),
    requestTimeout: z.number().default(30000).describe('Request timeout in milliseconds'),
  })
};

/**
 * Test Execution Tool Specification
 */
export const TestExecutionToolSpec = {
  name: 'execute_tests',
  title: 'Execute Test Suite',
  description: 'Execute generated tests and return results',
  type: 'destructive',
  inputSchema: z.object({
    testPath: z.string().describe('Path to test file or directory'),
    browsers: z.array(z.enum(['chromium', 'firefox', 'webkit'])).default(['chromium']).describe('Browsers to test on'),
    headless: z.boolean().default(true).describe('Run in headless mode'),
    timeout: z.number().default(30000).describe('Test timeout in milliseconds'),
    parallel: z.boolean().default(false).describe('Run tests in parallel'),
    workers: z.number().default(1).describe('Number of parallel workers'),
    htmlReportDir: z.string().optional().describe('Output directory for Playwright HTML report'),
  })
};

/**
 * Test Report Tool Specification
 */
export const TestReportToolSpec = {
  name: 'generate_test_report',
  title: 'Generate Test Report',
  description: 'Generate comprehensive test execution report',
  type: 'readOnly',
  inputSchema: z.object({
    resultsPath: z.string().describe('Path to test results JSON file'),
    format: z.enum(['html', 'json', 'junit', 'markdown']).default('html').describe('Report format'),
    includeScreenshots: z.boolean().default(true).describe('Include screenshots in report'),
    includeVideo: z.boolean().default(false).describe('Include video recordings'),
    outputPath: z.string().optional().describe('Output file path'),
  })
};

/**
 * Element Detection Tool Specification
 */
export const ElementDetectionToolSpec = {
  name: 'detect_page_elements',
  title: 'Detect Page Elements',
  description: 'Detect interactive elements on a webpage for test automation',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().describe('Page URL to analyze'),
    selector: z.string().optional().describe('CSS selector for specific element'),
    detectInteractive: z.boolean().default(true).describe('Detect interactive elements only'),
    generateDataTestIds: z.boolean().default(false).describe('Suggest data-testid attributes'),
    includeAccessibility: z.boolean().default(true).describe('Include accessibility information'),
  })
};

/**
 * Test Healing Tool Specification
 */
export const TestHealingToolSpec = {
  name: 'heal_broken_test',
  title: 'Heal Broken Test',
  description: 'Analyze and fix broken test automation with updated selectors',
  type: 'destructive',
  inputSchema: z.object({
    testCode: z.string().describe('Current test code'),
    errorMessage: z.string().describe('Error message from test failure'),
    url: z.string().url().describe('URL of the application under test'),
    framework: z.enum(['playwright', 'cypress', 'selenium']).default('playwright').describe('Test framework'),
    suggestions: z.boolean().default(true).describe('Provide multiple fix suggestions'),
  })
};

/**
 * Test Suite Creation Tool Specification
 */
export const TestSuiteCreationToolSpec = {
  name: 'create_test_suite',
  title: 'Create Comprehensive Test Suite',
  description: 'Generate a complete test suite for an application',
  type: 'readOnly',
  inputSchema: z.object({
    baseUrl: z.string().url().describe('Application base URL'),
    testScenarios: z.array(z.string()).describe('Test scenarios to cover'),
    framework: z.enum(['playwright', 'cypress', 'selenium']).default('playwright'),
    includeAssertions: z.boolean().default(true).describe('Generate assertion statements'),
    includeDataDriven: z.boolean().default(false).describe('Generate data-driven tests'),
    includeErrorHandling: z.boolean().default(true).describe('Include error handling'),
    outputPath: z.string().optional().describe('Output directory for test files'),
  })
};

/**
 * Visual Testing Tool Specification
 */
export const VisualTestingToolSpec = {
  name: 'generate_visual_tests',
  title: 'Generate Visual Regression Tests',
  description: 'Generate visual regression tests with screenshot comparisons',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().describe('URL to test'),
    pages: z.array(z.string()).describe('Page paths to test'),
    viewports: z.array(z.object({
      name: z.string(),
      width: z.number(),
      height: z.number(),
    })).describe('Viewport configurations'),
    generateBaseline: z.boolean().default(true).describe('Generate baseline screenshots'),
    outputPath: z.string().optional().describe('Output directory'),
    testOutputPath: z.string().optional().describe('Output path for generated Playwright test file'),
  })
};

/**
 * Performance Testing Tool Specification
 */
export const PerformanceTestingToolSpec = {
  name: 'generate_performance_tests',
  title: 'Generate Performance Tests',
  description: 'Generate tests to measure page performance and load times',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().describe('URL to test'),
    metrics: z.array(z.enum(['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'])).describe('Performance metrics to measure'),
    thresholds: z.record(z.number()).optional().describe('Performance thresholds'),
    iterations: z.number().default(3).describe('Number of test iterations'),
    outputPath: z.string().optional().describe('Output directory for performance artifacts'),
    testOutputPath: z.string().optional().describe('Output path for generated Playwright test file'),
  })
};

/**
 * Accessibility Testing Tool Specification
 */
export const AccessibilityTestingToolSpec = {
  name: 'generate_accessibility_tests',
  title: 'Generate Accessibility Tests',
  description: 'Generate tests to verify WCAG compliance and accessibility',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().describe('URL to test'),
    wcagLevel: z.enum(['A', 'AA', 'AAA']).default('AA').describe('WCAG compliance level'),
    checkContrast: z.boolean().default(true).describe('Check color contrast'),
    checkKeyboard: z.boolean().default(true).describe('Check keyboard navigation'),
    checkAriaLabels: z.boolean().default(true).describe('Verify ARIA labels'),
    outputPath: z.string().optional().describe('Output directory'),
    testOutputPath: z.string().optional().describe('Output path for generated Playwright test file'),
  })
};

/**
 * Detect Elements Test Generation Tool Specification
 */
export const DetectElementsTestGenerationToolSpec = {
  name: 'generate_detect_elements_tests',
  title: 'Generate Detect Elements Tests',
  description: 'Generate selector-driven Playwright tests from detect_page_elements analysis output',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().describe('URL to test'),
    analysisPath: z.string().optional().describe('Path to analysis-results.json containing detect_page_elements output'),
    outputPath: z.string().optional().describe('Output path for generated Playwright test file'),
    includeHrefAssertions: z.boolean().default(true).describe('Assert href attributes for detected links with href values'),
  })
};

/**
 * Webcrawl: Extract Content Tool Specification
 */
export const WebcrawlExtractContentToolSpec = {
  name: 'webcrawl_extract_content',
  title: 'Extract Content via Web Crawler',
  description: 'Crawl pages and extract content for analysis and indexing',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().optional().describe('Single URL to crawl'),
    urls: z.array(z.string().url()).optional().describe('Array of URLs to crawl'),
    extractContent: z.boolean().default(true).describe('Extract page HTML and text'),
    mapLinks: z.boolean().default(true).describe('Map links between pages'),
    outputDir: z.string().optional().describe('Directory to save crawl artifacts'),
    maxConcurrentRequests: z.number().default(5).describe('Parallel requests'),
    requestTimeout: z.number().default(30000).describe('Request timeout ms'),
    depth: z.number().default(2).describe('Link crawl depth'),
  })
};

/**
 * Webcrawl: Scan Linked Content Tool Specification
 */
export const WebcrawlScanLinkedContentToolSpec = {
  name: 'webcrawl_scan_linked_content',
  title: 'Scan Linked Content',
  description: 'Scan pages discovered via links and return a sitemap-like structure',
  type: 'readOnly',
  inputSchema: z.object({
    url: z.string().url().optional(),
    urls: z.array(z.string().url()).optional(),
    maxPages: z.number().default(200),
    outputDir: z.string().optional(),
  })
};

/**
 * Webcrawl: Create Index Tool Specification
 */
export const WebcrawlCreateIndexToolSpec = {
  name: 'webcrawl_create_search_index',
  title: 'Create Search Index from Crawl',
  description: 'Create a searchable index (JSON) from crawl artifacts for quick lookup',
  type: 'destructive',
  inputSchema: z.object({
    crawlPath: z.string().describe('Path to crawl artifacts'),
    outputPath: z.string().optional().describe('Path to write index JSON'),
    tokenizer: z.string().default('simple').describe('Tokenizer to use'),
  })
};

/**
 * All available tool specifications
 */
export const ALL_TOOL_SPECS = [
  TestGenerationToolSpec,
  TestAnalysisToolSpec,
  TestExecutionToolSpec,
  TestReportToolSpec,
  ElementDetectionToolSpec,
  TestHealingToolSpec,
  TestSuiteCreationToolSpec,
  WebcrawlExtractContentToolSpec,
  WebcrawlScanLinkedContentToolSpec,
  WebcrawlCreateIndexToolSpec,
  VisualTestingToolSpec,
  PerformanceTestingToolSpec,
  AccessibilityTestingToolSpec,
  DetectElementsTestGenerationToolSpec,
];

/**
 * Tool Category Registry
 */
export const ToolCategories = {
  generation: [
    'generate_test_automation',
    'create_test_suite',
    'generate_visual_tests',
    'generate_performance_tests',
    'generate_accessibility_tests',
    'generate_detect_elements_tests',
    'webcrawl_extract_content',
    'webcrawl_scan_linked_content',
    'webcrawl_create_search_index',
  ],
  analysis: [
    'analyze_test_scenarios',
    'detect_page_elements',
  ],
  execution: [
    'execute_tests',
  ],
  repair: [
    'heal_broken_test',
  ],
  reporting: [
    'generate_test_report',
  ],
};

/**
 * Tool capabilities and permissions
 */
export const ToolCapabilities = {
  'generate_test_automation': {
    requires: ['browser_access', 'file_write'],
    affects: ['test_generation', 'code_output'],
  },
  'analyze_test_scenarios': {
    requires: ['browser_access'],
    affects: ['analysis_data'],
  },
  'execute_tests': {
    requires: ['browser_access', 'file_read', 'process_execution'],
    affects: ['test_execution', 'test_results'],
  },
  'generate_test_report': {
    requires: ['file_read', 'file_write'],
    affects: ['report_output'],
  },
  'detect_page_elements': {
    requires: ['browser_access'],
    affects: ['element_detection'],
  },
  'heal_broken_test': {
    requires: ['browser_access', 'ai_analysis'],
    affects: ['test_repair'],
  },
  'create_test_suite': {
    requires: ['browser_access', 'file_write'],
    affects: ['test_suite_generation'],
  },
  'generate_visual_tests': {
    requires: ['browser_access', 'file_write', 'screenshot'],
    affects: ['visual_testing', 'baseline_generation'],
  },
  'generate_performance_tests': {
    requires: ['browser_access', 'performance_api'],
    affects: ['performance_testing'],
  },
  'generate_accessibility_tests': {
    requires: ['browser_access', 'accessibility_api'],
    affects: ['accessibility_testing'],
  },
  'generate_detect_elements_tests': {
    requires: ['browser_access', 'file_write'],
    affects: ['selector_test_generation', 'code_output'],
  },
};

export default {
  TestGenerationToolSpec,
  TestAnalysisToolSpec,
  TestExecutionToolSpec,
  TestReportToolSpec,
  ElementDetectionToolSpec,
  TestHealingToolSpec,
  TestSuiteCreationToolSpec,
  VisualTestingToolSpec,
  PerformanceTestingToolSpec,
  AccessibilityTestingToolSpec,
  DetectElementsTestGenerationToolSpec,
  ALL_TOOL_SPECS,
  ToolCategories,
  ToolCapabilities,
};
