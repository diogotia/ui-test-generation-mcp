# Regression Workflow (Generate → Improve → Run)

This guide shows how to generate a regression report, improve it, and run tests with different report types for any URL. It also includes how to add a new project configuration directory.

Dedicated script guide:
- `docs/Module D - Run and Report/README_GENERATE_MCP_REGRESSION.md`
- `docs/Module D - Run and Report/README_ANALYSE_REGRATION_IMPROVE.md`

## Prerequisites

- MCP server running (HTTP):
  - `node cli.js --port 3001`
- Node 18+

If you prefer stdio instead of HTTP, omit `--url http://localhost:3001/mcp` in the commands below.

## 1) Generate Regression Report

Generate a baseline regression report for a target URL:

```
node lib/mcp/generate_mcp_regression.js \
  --url http://localhost:3001/mcp \
  --base-url https://example.com \
  --output-dir ./tests
```

This produces a report file like:
- `artifacts/mcp-regression-report-<timestamp>.md`

## 2) Improve Regression Report

Use the generated report to create an improved suite + artifacts:

```
node lib/mcp/analyse_regration_improve.js \
  --report artifacts/mcp-regression-report-<timestamp>.md \
  --url http://localhost:3001/mcp
```

This writes:
- `tests/generated-suite-regression-improved.js`
- `artifacts/mcp-regression-improve-<timestamp>.md`

Important:
- Run step 1 before step 2 (step 2 requires existing report input).
- See detailed behavior, preconditions, and failure interpretation in:
  - `docs/Module D - Run and Report/README_ANALYSE_REGRATION_IMPROVE.md`

## 3) Run Tests (MCP Execute)

Run the latest generated suite:

```
npm run mcp-execute-tests -- \
  --test-path latest \
  --url http://localhost:3001/mcp \
  --report-path artifacts/execute-report.json
```

Run concrete generated suites directly with Playwright:

```bash
BASE_URL='https://example.com/' PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/generated-suite-regression-improved.js --project=chromium

BASE_URL='https://example.com/' PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/generated-suite-regression.js --project=chromium
```

## Report Types

### JSON (default)

The MCP runner always returns JSON. Save it with:

```
--report-path artifacts/execute-report.json
```

To pretty-print the JSON content:

```
node -e "const r=require('./artifacts/execute-report.json'); console.log(JSON.parse(r.content[0].text));"
```

### HTML (Playwright-style report)

Generate an HTML report directory:

```
npm run mcp-execute-tests -- \
  --test-path latest \
  --url http://localhost:3001/mcp \
  --html-report-dir artifacts/playwright-report \
  --report-path artifacts/execute-report.json
```

Open the report:

```
npx playwright show-report artifacts/playwright-report
```

### JUnit / Other Reporters

If you need other report formats, run Playwright directly:

```
cp tests/generated-suite-regression-improved.js tests/generated-suite-regression-improved.test.js
npx playwright test tests/generated-suite-regression-improved.test.js --reporter=junit
```

## Create a New Project Config Directory

1) Create a project directory:

```
mkdir -p projects/<project-id>
```

2) Add `projects/<project-id>/config.js` (copy and edit from `projects/p1/config.js`):

```
const projectConfig = {
  id: '<project-id>',
  name: 'My Project',
  baseUrl: 'https://example.com',
  framework: 'playwright',
  language: 'javascript',
  outputRoot: './artifacts/<project-id>',
  testsRoot: './tests/<project-id>',
  visualRoot: './artifacts/<project-id>/visual-tests',
  performanceRoot: './artifacts/<project-id>/performance-tests',
  accessibilityRoot: './artifacts/<project-id>/accessibility-tests',
  testSuitePath: './tests/<project-id>/generated-suite-<project-id>.json',
  testAutomationOutputPath: './tests/<project-id>/generated-<project-id>-{timestamp}.test.js',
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
      id: 'REG-1',
      name: 'Homepage loads',
      steps: ['Navigate to homepage', 'Verify main content is visible'],
      expectedResults: ['Homepage loads successfully', 'Primary navigation is visible'],
      viewports: ['desktop', 'mobile'],
      tags: ['regression', 'smoke'],
    },
  ],
};

export default projectConfig;
```

3) Use the new project ID wherever a project config is required (the loader uses `projects/<project-id>/config.js`).

## Playwright CLI vs MCP Config

### Playwright CLI config

Playwright reads `playwright.config.js` by default when you run:

```
npx playwright test
```

That file controls:
- `testDir`, `testMatch`
- `reporter`
- `projects` (browsers/devices)
- `webServer`
- `use` (baseURL, trace, screenshot, video)

### MCP server config

MCP has its own config (separate from Playwright):
- CLI flags when starting the MCP server (`node cli.js ...`)
- Env vars (`PLAYWRIGHT_MCP_*`)
- Optional JSON config via `--config <path>`

Core config logic lives in `lib/config.js`.

Example `mcp-config.json`:

```json
{
  "browser": {
    "browserName": "chromium",
    "launchOptions": {
      "headless": true
    },
    "contextOptions": {
      "viewport": { "width": 1280, "height": 720 }
    }
  },
  "server": { "port": 3001, "host": "localhost" },
  "outputDir": "./artifacts/mcp-output"
}
```

Run with:

```
node cli.js --config ./mcp-config.json
```

## Reusing MCP Tools and Scripts

The MCP server provides reusable tools and scripts for generating tests, analyzing sites, and running regressions across different URLs and projects. This section covers how to adapt and reuse the existing infrastructure.

### Generation Tools for Any URL

Use the generation tools to create test suites for any website:

```
# Generate all 5 tools for a custom URL
npm run generate-tools -- --base-url https://your-site.com

# Generate specific tools
npm run generate:test-automation -- --base-url https://your-site.com
npm run generate:visual-tests -- --base-url https://your-site.com
npm run generate:performance -- --base-url https://your-site.com
npm run generate:accessibility -- --base-url https://your-site.com
```

These use `lib/mcp/generation-tools-spec.js` which defines configurations for:
- Test automation generation
- Test suite creation
- Visual regression tests
- Performance tests
- Accessibility tests

### Custom Project Configurations

For complex projects, create custom configs using `createGenerationToolsForProject()` from `lib/mcp/generation-tools-spec.js`:

```javascript
import { createGenerationToolsForProject } from './lib/mcp/generation-tools-spec.js';

const projectConfig = {
  id: 'my-project',
  baseUrl: 'https://my-site.com',
  framework: 'playwright',
  language: 'javascript',
  scenarios: [
    {
      id: 'TEST-1',
      name: 'Custom test scenario',
      steps: ['Navigate to page', 'Click button'],
      expectedResults: ['Page loads', 'Action completes'],
      viewports: ['desktop'],
      tags: ['custom'],
    },
  ],
  // Add performance, accessibility, etc. as needed
};

const { toolConfigs } = createGenerationToolsForProject(projectConfig);
// Use toolConfigs to execute tools
```

### Analysis Tools for Site Exploration

Run analysis tools to explore and understand any site:

```
# Run analysis tools (element detection, content extraction)
npm run analyze -- --base-url https://your-site.com

# Include web crawling
npm run analyze -- --base-url https://your-site.com --include-crawler
```

This generates:
- Element detection reports
- Content maps
- Crawl indexes in `artifacts/`

### Regression Scripts for Multiple Environments

Reuse the regression workflow for different environments:

```
# Generate for staging
node lib/mcp/generate_mcp_regression.js --base-url https://staging.your-site.com

# Generate for production
node lib/mcp/generate_mcp_regression.js --base-url https://your-site.com

# Compare results between environments
node lib/mcp/analyse_regration_improve.js --report artifacts/mcp-regression-report-staging.md
node lib/mcp/analyse_regration_improve.js --report artifacts/mcp-regression-report-prod.md
```

### MCP Client Integration

For programmatic reuse, connect via MCP client:

```javascript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

const client = new Client({ /* config */ });
await client.connect();

// Call any tool
const result = await client.callTool('generate_test_automation', {
  baseUrl: 'https://your-site.com',
  scenarios: [/* your scenarios */]
});
```

### Available Scripts Summary

| Script | Purpose | Usage |
|--------|---------|-------|
| `npm run generate-tools` | Run all 5 generation tools | `--base-url <url>` |
| `npm run generate:test-automation` | Generate test code | `--base-url <url>` |
| `npm run generate:visual-tests` | Create visual tests | `--base-url <url>` |
| `npm run generate:performance` | Performance tests | `--base-url <url>` |
| `npm run generate:accessibility` | Accessibility tests | `--base-url <url>` |
| `npm run analyze` | Run analysis tools | `--base-url <url> [--include-crawler]` |
| `npm run mcp-execute-tests` | Run generated tests via MCP | `--test-path <path>` |
| `node lib/mcp/generate_mcp_regression.js` | Full regression generation | `--base-url <url>` |
| `node lib/mcp/analyse_regration_improve.js` | Improve regression reports | `--report <path>` |

All tools support custom configurations and can be extended for specific project needs.
