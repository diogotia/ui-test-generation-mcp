# Generation Tools Specification for localhost:3000

Complete specification for running all 5 generation tools targeting http://localhost:3000/

## Overview

This specification provides configurations and execution utilities for all 5 MCP generation tools:

1. **Generate Test Automation** - Creates automated test code from scenarios
2. **Create Test Suite** - Builds comprehensive test suites
3. **Generate Visual Tests** - Generates visual regression tests
4. **Generate Performance Tests** - Creates performance measurement tests
5. **Generate Accessibility Tests** - Produces WCAG compliance tests

## Features

### Test Scenarios (5 AC)

Pre-configured acceptance criteria for localhost:3000:

- **AC1:** Homepage hero section display
- **AC2:** Features section interaction
- **AC3:** Navigation menu functionality
- **AC4:** Form submission
- **AC5:** Responsive layout across viewports

### Framework Support

- **Framework:** Playwright
- **Language:** JavaScript/TypeScript
- **Base URL:** http://localhost:3000
- **Output Format:** Code, Files, JSON

### Viewport Coverage

- Desktop: 1280x720
- Tablet: 768x1024
- Mobile: 375x667

## File Structure

```
lib/mcp/
├── generation-tools-spec.js          # Configurations and functions
├── run-generation-tools.js           # CLI runner and executor
├── generation-tools-results.json     # Results output
└── GENERATION_TOOLS_SPEC.md         # This file
```

## Usage

### Run All Tools

```bash
npm run generate-tools
# or
node lib/mcp/run-generation-tools.js
```

### Run Specific Tool

```bash
node lib/mcp/run-generation-tools.js --tool generate_test_automation
node lib/mcp/run-generation-tools.js --tool create_test_suite
node lib/mcp/run-generation-tools.js --tool generate_visual_tests
node lib/mcp/run-generation-tools.js --tool generate_performance_tests
node lib/mcp/run-generation-tools.js --tool generate_accessibility_tests
```

### Verbose Output

```bash
node lib/mcp/run-generation-tools.js --verbose
```

### Help

```bash
node lib/mcp/run-generation-tools.js --help
```

## Programmatic Usage

```javascript
import {
  executeAllGenerationTools,
  executeGenerationTools,
  LOCALHOST_SCENARIOS,
  ALL_GENERATION_TOOLS,
} from './lib/mcp/generation-tools-spec.js';

// Run all tools
const results = await executeAllGenerationTools();

// Run specific tools
const results = await executeGenerationTools([
  'generate_test_automation',
  'create_test_suite',
]);

// Access scenarios
console.log(LOCALHOST_SCENARIOS);

// Access tool configs
console.log(ALL_GENERATION_TOOLS);
```

## Tool Configurations

### 1. Generate Test Automation

Generates test code from Gherkin scenarios.

**Configuration:**
```javascript
{
  scenarios: [5 AC scenarios],
  framework: 'playwright',
  language: 'javascript',
  baseUrl: 'http://localhost:3000',
  outputFormat: 'file'
}
```

**Output:** `./tests/generated-test-code.js`

### 2. Create Test Suite

Creates comprehensive test suite with assertions and error handling.

**Configuration:**
```javascript
{
  baseUrl: 'http://localhost:3000',
  testScenarios: [5 scenario names],
  framework: 'playwright',
  includeAssertions: true,
  includeDataDriven: true,
  includeErrorHandling: true,
  outputPath: './tests/generated-suite-localhost.js'
}
```

**Output:** `./tests/generated-suite-localhost.js`

### 3. Generate Visual Tests

Creates visual regression tests for responsive design.

**Configuration:**
```javascript
{
  url: 'http://localhost:3000',
  pages: ['/', '/features', '/about', '/contact'],
  viewports: [
    { name: 'desktop', width: 1280, height: 720 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 667 }
  ],
  generateBaseline: true,
  outputPath: './tests/visual/localhost'
}
```

**Output:** `./tests/visual/localhost/`

### 4. Generate Performance Tests

Creates performance measurement tests with thresholds.

**Configuration:**
```javascript
{
  url: 'http://localhost:3000',
  metrics: ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
  thresholds: {
    fcp: 1800,      // First Contentful Paint (ms)
    lcp: 2500,      // Largest Contentful Paint (ms)
    cls: 0.1,       // Cumulative Layout Shift
    ttfb: 600,      // Time to First Byte (ms)
    loadTime: 3000  // Total load time (ms)
  },
  iterations: 3
}
```

**Output:** `./tests/performance/`

### 5. Generate Accessibility Tests

Creates WCAG compliance tests.

**Configuration:**
```javascript
{
  url: 'http://localhost:3000',
  wcagLevel: 'AA',
  checkContrast: true,
  checkKeyboard: true,
  checkAriaLabels: true,
  outputPath: './tests/accessibility/localhost'
}
```

**Output:** `./tests/accessibility/localhost/`

## Results

Results are saved to `lib/mcp/generation-tools-results.json`:

```json
{
  "timestamp": "2026-01-15T10:30:00.000Z",
  "baseUrl": "http://localhost:3000",
  "tools": [
    {
      "name": "generate_test_automation",
      "description": "Generate automated test code from scenarios",
      "status": "succeeded",
      "result": "..."
    },
    ...
  ],
  "summary": {
    "total": 5,
    "succeeded": 5,
    "failed": 0
  }
}
```

## Test Scenarios

### Scenario Details

```javascript
LOCALHOST_SCENARIOS = [
  {
    id: 'AC1',
    name: 'Homepage hero section display',
    steps: [...],
    expectedResults: [...],
    viewports: ['desktop', 'mobile'],
    tags: ['homepage', 'hero', 'critical']
  },
  // ... 4 more scenarios
]
```

## Performance Thresholds

These are the default performance targets for localhost:3000:

| Metric | Threshold | Description |
|--------|-----------|-------------|
| FCP | 1800ms | First Contentful Paint |
| LCP | 2500ms | Largest Contentful Paint |
| CLS | 0.1 | Cumulative Layout Shift |
| TTFB | 600ms | Time to First Byte |
| Load | 3000ms | Total page load |

## WCAG Compliance

All 5 accessibility tests check:

- ✓ WCAG 2.1 Level AA
- ✓ Color contrast ratios
- ✓ Keyboard navigation
- ✓ ARIA labels and attributes
- ✓ Semantic HTML
- ✓ Focus management
- ✓ Alternative text

## NPM Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "generate-tools": "node lib/mcp/run-generation-tools.js",
    "generate-tools:verbose": "node lib/mcp/run-generation-tools.js --verbose",
    "generate:test-automation": "node lib/mcp/run-generation-tools.js --tool generate_test_automation",
    "generate:visual-tests": "node lib/mcp/run-generation-tools.js --tool generate_visual_tests",
    "generate:performance": "node lib/mcp/run-generation-tools.js --tool generate_performance_tests",
    "generate:accessibility": "node lib/mcp/run-generation-tools.js --tool generate_accessibility_tests"
  }
}
```

## Workflow

### 1. Prepare localhost:3000

Ensure your application is running:
```bash
npm run dev  # or your start command
```

### 2. Run Generation Tools

```bash
npm run generate-tools
```

### 3. Review Generated Files

- Test code: `./tests/generated-*.js`
- Visual tests: `./tests/visual/localhost/`
- Performance tests: `./tests/performance/`
- Accessibility tests: `./tests/accessibility/localhost/`

### 4. Run Generated Tests

```bash
npm run test-homepage
```

### 5. View Results

```bash
# View Playwright HTML report
npx playwright show-report

# View accessibility report
cat ./tests/accessibility/localhost/report.html
```

## Example Output

```
════════════════════════════════════════════════════════════════════════════════
  MCP GENERATION TOOLS RUNNER
════════════════════════════════════════════════════════════════════════════════

Target URL: http://localhost:3000
Timestamp: 2026-01-15T10:30:00.000Z

▶ Test Scenarios for localhost:3000
────────────────────────────────────────────────────────────
Total Scenarios: 5

ℹ AC1: Homepage hero section display
  Tags: homepage, hero, critical
  Viewports: desktop, mobile

ℹ AC2: Features section interaction
  Tags: features, interactive
  Viewports: desktop, mobile

... [3 more scenarios]

▶ Available Generation Tools
────────────────────────────────────────────────────────────
Total Tools: 5

1. generate_test_automation
   Generate automated test code from scenarios

... [4 more tools]

▶ Executing Generation Tools
────────────────────────────────────────────────────────────
Running all 5 generation tools

▶ Execution Results
────────────────────────────────────────────────────────────

Tools Summary:
  Total: 5
✓ Succeeded: 5

... [detailed results for each tool]

✓ Results saved to: lib/mcp/generation-tools-results.json

▶ Final Summary
────────────────────────────────────────────────────────────
✓ All 5 tools executed successfully!

Next Steps:
  1. Review generated test files in ./tests/
  2. Check visual test baseline in ./tests/visual/
  3. Review accessibility report in ./tests/accessibility/
  4. Run tests with: npm run test-homepage

════════════════════════════════════════════════════════════════════════════════
```

## Troubleshooting

### localhost:3000 Not Running

```bash
Error: Cannot connect to http://localhost:3000

Solution:
1. Start your web application first
2. npm run dev (or your start command)
3. Verify it's accessible at http://localhost:3000
4. Run generation tools again
```

### No Handler Found

```bash
Error: Handler not found for [tool_name]

Solution:
1. Check tool name is spelled correctly
2. Verify handlers are imported from test-automation-handler.js
3. Run with: npm run test-mcp-spec to validate handlers
```

### File Permissions

```bash
Error: EACCES: permission denied

Solution:
chmod +x lib/mcp/run-generation-tools.js
node lib/mcp/run-generation-tools.js
```

## Integration with MCP Server

To integrate these tools into your MCP server:

```javascript
import { createTestAutomationServer } from './lib/mcp/integration.js';
import { executeAllGenerationTools } from './lib/mcp/generation-tools-spec.js';

// In your MCP server initialization
const server = createTestAutomationServer(backend);

// Execute tools on demand
const results = await executeAllGenerationTools();
```

## Performance Considerations

- **Visual Tests:** Can take 30-60 seconds (3 viewports, 4 pages)
- **Performance Tests:** 5-10 seconds (3 iterations per metric)
- **Accessibility Tests:** 15-30 seconds (full page scan)
- **Total Time:** ~2-3 minutes for all 5 tools

## Next Steps

1. ✅ Specification created
2. ⏭ Run: `npm run generate-tools`
3. ⏭ Review generated test files
4. ⏭ Execute tests: `npm run test-homepage`
5. ⏭ View reports in Playwright HTML report

## References

- [Playwright Testing Guide](https://playwright.dev/docs/intro)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Web Vitals Metrics](https://web.dev/vitals/)
- [Accessibility Testing](https://www.w3.org/WAI/test-evaluate/)

## Support

For issues or questions:

1. Check `generation-tools-results.json` for error details
2. Run with `--verbose` flag for detailed output
3. Review handler implementations in `test-automation-handler.js`
4. Validate tools with `npm run test-mcp-spec`
