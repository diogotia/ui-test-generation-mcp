# 🎯 Generation Tools - Command Reference

## Essential Commands

### Run All Tools (Recommended)
```bash
npm run generate-tools
```
**What it does:** Executes all 5 generation tools for http://localhost:3000  
**Output:** 5 test suites, results saved to JSON  
**Time:** ~2-3 minutes

### Run Individual Tools

#### 1. Generate Test Automation
```bash
npm run generate:test-automation
```
**Output:** `tests/generated-[timestamp].js`  
**Size:** ~2-5 KB

#### 2. Create Test Suite
```bash
npm run generate:test-suite
```
**Output:** `tests/generated-suite-localhost.js`  
**Features:** Assertions, error handling

#### 3. Generate Visual Tests
```bash
npm run generate:visual-tests
```
**Output:** `tests/visual/localhost/` (12 baselines)  
**Coverage:** 3 viewports × 4 pages

#### 4. Generate Performance Tests
```bash
npm run generate:performance
```
**Output:** `tests/performance/`  
**Metrics:** FCP, LCP, CLS, TTFB, Load Time

#### 5. Generate Accessibility Tests
```bash
npm run generate:accessibility
```
**Output:** `tests/accessibility/localhost/`  
**Standard:** WCAG Level AA

### Verbose Mode (For Debugging)
```bash
npm run generate-tools:verbose
```
**What it does:** Show detailed output for each tool  
**Use when:** Troubleshooting or verifying tool output

## View Results

### Quick Summary
```bash
cat lib/mcp/generation-tools-results.json | jq '.summary'
```

### All Results (Pretty)
```bash
jq '.' lib/mcp/generation-tools-results.json
```

### Tool Status Only
```bash
jq '.tools[] | {name, status}' lib/mcp/generation-tools-results.json
```

### Generated Files
```bash
ls -la tests/generated-*
ls -la tests/visual/localhost/
ls -la tests/performance/
ls -la tests/accessibility/
```

## Run Generated Tests

### Run All Tests
```bash
npm run test-homepage
```

### Run Tests with Debug
```bash
npm run test-homepage:debug
```

### Run Tests in Headed Mode
```bash
npm run test-homepage:headed
```

### View HTML Report
```bash
npm run test:report
```

## Documentation

### Quick Start (5 min read)
```bash
cat GENERATION_TOOLS_QUICKSTART.md
```

### Complete Implementation (10 min read)
```bash
cat GENERATION_TOOLS_IMPLEMENTATION.md
```

### Full Specification (15 min read)
```bash
cat lib/mcp/GENERATION_TOOLS_SPEC.md
```

### Current Status
```bash
cat GENERATION_TOOLS_STATUS.md
```

## Configuration

### View Tool Specifications
```bash
cat lib/mcp/generation-tools-spec.js
```

### View Tool Runner
```bash
cat lib/mcp/run-generation-tools.js
```

### View Handler Implementations
```bash
cat lib/mcp/test-automation-handler.js
```

## Help

### CLI Help
```bash
npm run generate-tools -- --help
```

### Test Help
```bash
npx playwright test --help
```

### MCP Specification Tests
```bash
npm run test-mcp-spec
```

## Development Workflow

### 1. Prepare Environment
```bash
# Terminal 1: Start web app
npm run dev

# Terminal 2: Check app is running
curl http://localhost:3000
```

### 2. Generate Tests
```bash
npm run generate-tools
```

### 3. Review Generated Code
```bash
cat tests/generated-*.js | head -50
```

### 4. Run Tests
```bash
npm run test-homepage
```

### 5. View Results
```bash
npm run test:report
```

## Advanced Usage

### Run Specific Tool Programmatically
```javascript
import { executeGenerationTools } from './lib/mcp/generation-tools-spec.js';

const results = await executeGenerationTools([
  'generate_test_automation',
  'generate_visual_tests'
]);
```

### Access Scenarios
```javascript
import { LOCALHOST_SCENARIOS } from './lib/mcp/generation-tools-spec.js';

LOCALHOST_SCENARIOS.forEach(scenario => {
  console.log(`${scenario.id}: ${scenario.name}`);
});
```

### Parse Results
```bash
# Get succeeded tools
jq '.tools[] | select(.status=="succeeded") | .name' lib/mcp/generation-tools-results.json

# Get failed tools
jq '.tools[] | select(.status=="succeeded" | not) | .name' lib/mcp/generation-tools-results.json

# Get success percentage
jq '.summary | (.succeeded / .total * 100)' lib/mcp/generation-tools-results.json
```

## Troubleshooting

### App Not Running
```bash
# Check if port 3000 is accessible
curl http://localhost:3000

# If not, start your app
npm run dev

# Wait 5 seconds for app to start
sleep 5

# Then run generation tools
npm run generate-tools
```

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Kill it if needed
kill -9 <PID>

# Start app fresh
npm run dev
```

### Tests Not Running
```bash
# Check Playwright is installed
npx playwright --version

# Install if needed
npm install

# Try running tests again
npm run test-homepage
```

### No Results File
```bash
# Check if generation tools ran
ls -la lib/mcp/generation-tools-results.json

# Run tools again with verbose output
npm run generate-tools:verbose

# Check errors in terminal output
```

## Performance Tips

### Parallel Execution
```bash
# Run tests in parallel (Playwright default)
npm run test-homepage

# Run tests serially if needed
npx playwright test tests/homepage.acceptance.test.js --workers=1
```

### Skip Tests
```bash
# Run only specific test files
npx playwright test tests/generated-suite-localhost.js

# Run only tests with tag
npx playwright test --grep @critical
```

### Debug Mode
```bash
# Interactive debug mode
npm run test-homepage:debug

# Shows browser, allows step-through
npm run test-homepage:headed
```

## Common Sequences

### Full Workflow
```bash
# 1. Ensure app is running
npm run dev &

# 2. Wait for app
sleep 5

# 3. Generate all tests
npm run generate-tools

# 4. Review results
cat lib/mcp/generation-tools-results.json | jq '.summary'

# 5. Run tests
npm run test-homepage

# 6. View report
npm run test:report
```

### Single Tool Iteration
```bash
# Generate just visual tests
npm run generate:visual-tests

# View the results
cat lib/mcp/generation-tools-results.json | jq '.tools[] | select(.name=="generate_visual_tests")'

# Run tests immediately
npm run test-homepage
```

### Performance Monitoring
```bash
# Generate performance tests
npm run generate:performance

# Check results
cat lib/mcp/generation-tools-results.json | jq '.tools[] | select(.name=="generate_performance_tests")'

# Run performance profiling
npm run test-homepage -- --project=chromium
```

## Clean Up

### Remove Generated Files
```bash
# Remove test results
rm -rf artifacts/test-results/

# Remove generated tests
rm tests/generated-*.js

# Remove visual baselines
rm -rf tests/visual/

# Remove performance data
rm -rf tests/performance/

# Remove accessibility reports
rm -rf tests/accessibility/
```

### Reset Everything
```bash
# Clean all generated files
npm run clean

# Reinstall dependencies
npm install

# Rebuild TypeScript
npm run build

# Fresh start: generate new tests
npm run generate-tools
```

## Verification Checklist

### Before Running Tests
```bash
# ✓ Node.js installed
node --version

# ✓ npm installed
npm --version

# ✓ Playwright installed
npx playwright --version

# ✓ App running on 3000
curl http://localhost:3000

# ✓ Generation tools present
ls lib/mcp/generation-tools-spec.js
```

### After Running Tests
```bash
# ✓ Results file exists
ls -lah lib/mcp/generation-tools-results.json

# ✓ All tools succeeded
jq '.summary' lib/mcp/generation-tools-results.json

# ✓ Generated files exist
ls tests/generated-*.js
```

## Quick Reference Card

```
┌────────────────────────────────────────────────────────┐
│           GENERATION TOOLS QUICK REFERENCE             │
├────────────────────────────────────────────────────────┤
│ npm run generate-tools           → Run all 5 tools     │
│ npm run generate:test-automation → Generate test code  │
│ npm run generate:visual-tests    → Visual regression   │
│ npm run generate:performance     → Performance metrics │
│ npm run generate:accessibility   → Accessibility tests │
│ npm run generate-tools:verbose   → Debug mode          │
│                                                        │
│ npm run test-homepage            → Run tests           │
│ npm run test:report              → View HTML report    │
│ npm run test-homepage:debug      → Debug mode          │
│ npm run test-homepage:headed     → Headed mode         │
│                                                        │
│ npm run test-mcp-spec            → Test MCP tools      │
│ npm run generate-tests           → Generate from CLI   │
│                                                        │
│ cat lib/mcp/generation-tools-results.json → View results
│ npm run generate-tools -- --help → Show help          │
└────────────────────────────────────────────────────────┘
```

## Files Involved

```
Core Files:
  lib/mcp/generation-tools-spec.js      - Specifications
  lib/mcp/run-generation-tools.js       - CLI Runner
  lib/mcp/test-automation-handler.js    - Handlers
  lib/mcp/test-automation-spec.js       - MCP Tools

Output Files:
  lib/mcp/generation-tools-results.json - Results
  tests/generated-*.js                  - Generated tests
  tests/visual/localhost/               - Visual baselines
  tests/performance/                    - Performance data
  tests/accessibility/                  - A11y reports

Config Files:
  package.json                          - NPM scripts
  playwright.config.js                  - Playwright config

Documentation:
  GENERATION_TOOLS_COMPLETE.md          - Complete summary
  GENERATION_TOOLS_IMPLEMENTATION.md    - Implementation
  GENERATION_TOOLS_QUICKSTART.md        - Quick start
  GENERATION_TOOLS_STATUS.md            - Status
  lib/mcp/GENERATION_TOOLS_SPEC.md     - Full spec
```

## Success Indicators

```
✅ Tool runs without errors
✅ Results file is created
✅ All 5 tools show status: "succeeded"
✅ Success rate: 100%
✅ Test files are generated
✅ No errors in console output
```

---

**For more details, see:**
- Quick Start: `GENERATION_TOOLS_QUICKSTART.md`
- Full Spec: `lib/mcp/GENERATION_TOOLS_SPEC.md`
- Status: `GENERATION_TOOLS_STATUS.md`


---

## Merged Legacy V2 Content

Source file merged into this document: 

# Generation Tools Commands Reference

Complete command reference for MCP generation tools and test automation workflows.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Core Commands](#core-commands)
3. [Generation Tools](#generation-tools)
4. [Analysis Tools](#analysis-tools)
5. [Regression Workflow](#regression-workflow)
6. [Custom Project Setup](#custom-project-setup)
7. [MCP Client Integration](#mcp-client-integration)

---

## Quick Start

### Start MCP Server

```bash
# Stdio transport (default)
node cli.js

# HTTP transport (port 3001)
node cli.js --port 3001
```

### Run All Generation Tools

```bash
npm run generate-tools -- --base-url http://localhost:3000
```

### Run Single Generation Tool

```bash
npm run generate:test-automation -- --base-url http://localhost:3000
npm run generate:visual-tests -- --base-url http://localhost:3000
npm run generate:performance -- --base-url http://localhost:3000
npm run generate:accessibility -- --base-url http://localhost:3000
```

---

## Core Commands

### Build and Lint

```bash
npm run build              # Compile TypeScript
npm run lint              # Lint and type check
npm run lint-fix          # Fix linting issues
npm run watch             # Watch mode TypeScript compilation
```

### Test Execution

```bash
npm test                  # Run all tests (Playwright)
npm run ctest             # Chromium only
npm run ftest             # Firefox only
npm run wtest             # WebKit only
npm run test:report       # Show HTML test report
```

### Server Management

```bash
npm run run-server        # Start browser server
npm run clean             # Remove compiled lib/ directory
```

---

## Generation Tools

### 1. Generate Test Automation

**Command:**
```bash
npm run generate:test-automation -- --base-url <URL>
```

**Options:**
```bash
node lib/mcp/run-generation-tools.js --tool generate_test_automation \
  --base-url http://localhost:3000 \
  --framework playwright \
  --language javascript
```

**What it generates:**
- Playwright test code from scenarios
- Test files in `./tests/generated-<timestamp>.js`
- Supports Playwright, Cypress, Selenium frameworks
- Output in JavaScript, TypeScript, or Python

---

### 2. Create Test Suite

**Command:**
```bash
npm run generate:test-suite -- --base-url <URL>
```

**Output:**
- Comprehensive test suite with assertions
- Data-driven test support
- Error handling included
- File: `tests/generated-suite-<project-id>.json`

---

### 3. Generate Visual Tests

**Command:**
```bash
npm run generate:visual-tests -- --base-url <URL>
```

**Coverage:**
- Desktop (1280x720)
- Tablet (768x1024)
- Mobile (375x667)

**Output:**
- Visual baseline images
- Regression test config
- Directory: `visual-tests/<project-id>/`

---

### 4. Generate Performance Tests

**Command:**
```bash
npm run generate:performance -- --base-url <URL>
```

**Metrics tracked:**
- FCP (First Contentful Paint)
- LCP (Largest Contentful Paint)
- CLS (Cumulative Layout Shift)
- TTFB (Time to First Byte)
- Load Time

**Thresholds (default):**
```json
{
  "fcp": 1800,
  "lcp": 2500,
  "cls": 0.1,
  "ttfb": 600,
  "loadTime": 3000
}
```

---

### 5. Generate Accessibility Tests

**Command:**
```bash
npm run generate:accessibility -- --base-url <URL>
```

**Checks:**
- WCAG AA compliance
- Color contrast verification
- Keyboard navigation
- ARIA labels and roles

---

## Analysis Tools

### Run All Analysis Tools

```bash
npm run analyze -- --base-url http://localhost:3000
```

### Element Detection

```bash
node lib/mcp/run-analysis-tools.js --base-url http://localhost:3000 \
  --detect-elements \
  --generate-selectors
```

**Output:**
- Interactive element detection
- Smart selector generation
- Element map in `artifacts/<project-id>/analysis-results.json`

---

### Web Crawling

```bash
npm run analyze -- --base-url http://localhost:3000 --include-crawler
```

**Crawler outputs:**
- Content extraction (Markdown)
- Link mapping
- Content index
- Directory: `artifacts/<project-id>/webcrawl/`

---

## Regression Workflow

### 1. Generate Regression Report

```bash
node lib/mcp/generate_mcp_regression.js --base-url http://localhost:3000/findings
```

**Options:**
```bash
node lib/mcp/generate_mcp_regression.js \
  --base-url http://localhost:3000/findings \
  --framework playwright \
  --language javascript \
  --output-dir ./tests \
  --include-crawler
```

**Output:**
- File: `artifacts/mcp-regression-report-<timestamp>.md`
- Generated test: `tests/generated-<timestamp>.js`

---

### 2. Improve Regression Report

```bash
node lib/mcp/analyse_regration_improve.js \
  --report artifacts/mcp-regression-report-<timestamp>.md
```

**Output:**
- Improved test suite: `tests/generated-suite-regression-improved.js`
- Enhancement report: `artifacts/mcp-regression-improve-<timestamp>.md`

---

### 3. Execute Tests

```bash
npm run mcp-execute-tests -- \
  --test-path latest \
  --report-path artifacts/execute-report.json
```

**Report formats:**
```bash
# HTML report (Playwright style)
npm run mcp-execute-tests -- \
  --test-path latest \
  --html-report-dir artifacts/playwright-report

# Show report
npx playwright show-report artifacts/playwright-report
```

---

### 4. Full Workflow (One Command)

```bash
npm run run-regression-and-test
```

This script:
1. Generates tests for `http://localhost:3000/findings`
2. Runs tests against `http://localhost:1000/findings`
3. Saves results to `test-results/` and `artifacts/`

---

## Custom Project Setup

### 1. Create Project Config

```bash
mkdir -p projects/my-project
```

**File:** `projects/my-project/config.js`

```javascript
const projectConfig = {
  id: 'my-project',
  name: 'My Test Project',
  baseUrl: 'https://example.com',
  framework: 'playwright',
  language: 'javascript',
  pages: ['/', '/about', '/contact'],
  viewports: [
    { name: 'desktop', width: 1280, height: 720 },
    { name: 'mobile', width: 375, height: 667 },
  ],
  scenarios: [
    {
      id: 'TEST-1',
      name: 'Homepage navigation',
      steps: ['Navigate to homepage', 'Click menu'],
      expectedResults: ['Navigation works'],
      viewports: ['desktop', 'mobile'],
      tags: ['smoke', 'navigation'],
    },
  ],
  performance: {
    metrics: ['fcp', 'lcp', 'cls'],
    thresholds: { fcp: 1800, lcp: 2500, cls: 0.1 },
    iterations: 3,
  },
  accessibility: {
    wcagLevel: 'AA',
    checkContrast: true,
    checkKeyboard: true,
  },
};

export default projectConfig;
```

### 2. Generate Tests for Project

```bash
# Using generation-tools-spec.js
node -e "
import { createGenerationToolsForProject } from './lib/mcp/generation-tools-spec.js';
import config from './projects/my-project/config.js';

const { toolConfigs } = createGenerationToolsForProject(config);
console.log(JSON.stringify(toolConfigs, null, 2));
"
```

### 3. Create Analysis Tools

```javascript
import { createAnalysisToolsForProject } from './lib/mcp/generation-tools-spec.js';
import config from './projects/my-project/config.js';

const tools = createAnalysisToolsForProject(config, { includeCrawler: true });
// Execute analysis tools...
```

---

## MCP Client Integration

### 1. Connect via Stdio

```javascript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({
  name: 'test-generator',
  version: '1.0.0',
});

const transport = new StdioClientTransport({
  command: 'node',
  args: ['cli.js'],
});

await client.connect(transport);
const tools = await client.listTools();
console.log(tools);
```

### 2. Connect via HTTP

```javascript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const transport = new StreamableHTTPClientTransport({
  baseUrl: 'http://localhost:3001/mcp',
});

const client = new Client({ name: 'test-gen', version: '1.0' });
await client.connect(transport);
```

### 3. Call Generation Tool

```javascript
const result = await client.callTool('generate_test_automation', {
  baseUrl: 'http://localhost:3000',
  scenarios: [
    {
      id: 'NAV-1',
      name: 'Navigation test',
      steps: ['Navigate to page', 'Click menu'],
      expectedResults: ['Navigation works'],
      viewports: ['desktop'],
      tags: ['navigation'],
    },
  ],
  framework: 'playwright',
  language: 'javascript',
});

console.log(result.content[0].text);
```

### 4. VS Code Copilot Agent Mode

Use prompt file: `lib/mcp/prompt-navigation-test.md`

```bash
# Send prompt to Copilot Agent
cat lib/mcp/prompt-navigation-test.md | # Copy to Copilot
```

---

## Npm Scripts Summary

| Script | Purpose | Usage |
|--------|---------|-------|
| `npm run build` | Compile TypeScript | No args |
| `npm test` | Run all tests | No args |
| `npm run generate-tools` | Run all 5 tools | `--base-url <url>` |
| `npm run generate:test-automation` | Generate tests | `--base-url <url>` |
| `npm run generate:visual-tests` | Visual tests | `--base-url <url>` |
| `npm run generate:performance` | Performance tests | `--base-url <url>` |
| `npm run generate:accessibility` | Accessibility tests | `--base-url <url>` |
| `npm run analyze` | Run analysis tools | `--base-url <url> --include-crawler` |
| `npm run mcp-execute-tests` | Execute tests via MCP | `--test-path <path>` |
| `npm run generate-mcp-regression` | Full regression | `--base-url <url>` |
| `npm run run-regression-and-test` | Generate + Run | No args |

---

## Common Workflows

### Workflow 1: Quick Test Generation

```bash
# 1. Start server
node cli.js &

# 2. Generate tests
npm run generate-tools -- --base-url http://localhost:3000

# 3. Run tests
npm test

# 4. View report
npm run test:report
```

### Workflow 2: Regression Testing

```bash
# 1. Generate regression
npm run generate-mcp-regression -- --base-url https://staging.example.com

# 2. Improve
node lib/mcp/analyse_regration_improve.js \
  --report artifacts/mcp-regression-report-*.md

# 3. Execute
npm run mcp-execute-tests -- --test-path latest

# 4. Compare results
cat artifacts/execute-report.pretty.json
```

### Workflow 3: Custom Project Analysis

```bash
# 1. Create project config
mkdir -p projects/my-app
# Edit projects/my-app/config.js

# 2. Run analysis
npm run analyze -- --base-url https://my-app.com --include-crawler

# 3. Generate all tests
npm run generate-tools -- --base-url https://my-app.com

# 4. Run tests
npm test -- tests/generated-*.js
```

### Workflow 4: Multi-Environment Testing

```bash
# Staging
node lib/mcp/generate_mcp_regression.js --base-url https://staging.example.com

# Production
node lib/mcp/generate_mcp_regression.js --base-url https://example.com

# Compare artifacts
diff artifacts/mcp-regression-report-staging.md artifacts/mcp-regression-report-prod.md
```

---

## Troubleshooting

### MCP Server Won't Start

```bash
# Check if port is in use
lsof -i :3001

# Use different port
node cli.js --port 3002
```

### Browser Launch Fails (macOS)

```bash
# Run with elevated permissions
sudo npm run generate-tools -- --base-url http://localhost:3000

# Or use Firefox instead
PLAYWRIGHT_BROWSER=firefox npm run generate-tools -- --base-url http://localhost:3000
```

### Tests Not Found

```bash
# Check generated files
ls -la tests/generated-*.js

# Verify test directory in config
cat playwright.config.js | grep testDir
```

---

## See Also

- [README.md](README.md) - Project overview
- [README_REGRESSION.md](../Module%20D%20-%20Run%20and%20Report/README_REGRESSION.md) - Detailed regression guide
- [lib/mcp/GENERATION_TOOLS_SPEC.md](lib/mcp/GENERATION_TOOLS_SPEC.md) - Tool specifications
- [lib/mcp/prompt-navigation-test.md](lib/mcp/prompt-navigation-test.md) - Sample prompt
