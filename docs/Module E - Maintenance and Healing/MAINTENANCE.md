# Maintenance Guide - Multi-Project Setup

This repo supports multiple project configs under `projects/<id>/config.js`.
Each project has isolated artifacts in `artifacts/<id>/` and tests in `tests/<id>/`.

## What Changed for Multi-Project Support

- Added project configs under `projects/`
- Added CLI support for `--project <id>` and `--base-url <url>` in generation tools
- Added analysis runner: `npm run analyze`
- Mapped test outputs to `tests/<id>/` and artifacts to `artifacts/<id>/`

## Add a New Project

1. Create a config file:
   - `projects/<id>/config.js`
2. Use this template (adjust as needed):
   - `projects/p1/config.js`
3. Required fields:
   - `id`, `baseUrl`, `outputRoot`, `testsRoot`

### Example Config (Skeleton)

```js
const projectConfig = {
  id: 'myproject',
  name: 'My Project',
  baseUrl: 'https://example.com',
  framework: 'playwright',
  language: 'javascript',
  outputRoot: './artifacts/myproject',
  testsRoot: './tests/myproject',
  visualRoot: './artifacts/myproject/visual-tests',
  performanceRoot: './artifacts/myproject/performance-tests',
  accessibilityRoot: './artifacts/myproject/accessibility-tests',
  testSuitePath: './tests/myproject/generated-suite-myproject.json',
  testAutomationOutputPath: './tests/myproject/generated-myproject-{timestamp}.test.js',
  pages: ['/'],
  viewports: [
    { name: 'desktop', width: 1280, height: 720 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 667 },
  ],
  performance: {
    metrics: ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
    thresholds: {
      fcp: 1800,
      lcp: 2500,
      cls: 0.1,
      ttfb: 600,
      loadTime: 3000,
    },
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
      id: 'P1',
      name: 'Homepage loads and primary content is visible',
      steps: [
        'Navigate to homepage',
        'Wait for primary content to load',
        'Verify key sections are visible',
      ],
      expectedResults: [
        'Homepage renders without errors',
        'Primary content is visible',
      ],
      viewports: ['desktop', 'mobile'],
      tags: ['homepage', 'smoke'],
    },
  ],
};

export default projectConfig;
```

## Commands (Per Project)

Run analysis tools:
```bash
npm run analyze -- --project <id>
```

Run a specific analysis tool:
```bash
npm run analyze -- --project <id> --tool analyze_test_scenarios
npm run analyze -- --project <id> --tool detect_page_elements
```

Run all generation tools:
```bash
npm run generate-tools -- --project <id>
```

Run a specific generator:
```bash
npm run generate:test-automation -- --project <id>
npm run generate:test-suite -- --project <id>
npm run generate:visual-tests -- --project <id>
npm run generate:performance -- --project <id>
npm run generate:accessibility -- --project <id>
```

Override URL without editing config:
```bash
npm run generate-tools -- --project <id> --base-url https://example.com
```

Run Playwright tests (per project):
```bash
playwright test tests/<id>
```

Run tests via MCP (with HTML report):
```bash
npm run mcp-execute-tests -- \
  --test-path latest \
  --url http://localhost:3001/mcp \
  --html-report-dir artifacts/playwright-report \
  --report-path artifacts/execute-report.json
```

View the HTML report:
```bash
npx playwright show-report artifacts/playwright-report
```

**Note:** The `--html-report-dir` parameter is **required** for MCP test execution.

## Artifact Locations

- Results summary: `artifacts/<id>/generation-tools-results.json`
- Analysis summary: `artifacts/<id>/analysis-results.json`
- Visual baselines: `artifacts/<id>/tests/visual/`
- Performance metrics: `artifacts/<id>/tests/performance/`
- Accessibility report: `artifacts/<id>/tests/accessibility/report.html`

## Notes

- Generated Playwright tests must end in `.test.js` to be discovered by Playwright.
- The suite config is JSON and stored in `tests/<id>/generated-suite-<id>.json`.
```
