# README: analyse_regration_improve

## Purpose

`lib/mcp/analyse_regration_improve.js` reads an MCP regression report and generates an improved follow-up report with actionable recommendations.

Use it after baseline regression generation.

## Script

- File: `lib/mcp/analyse_regration_improve.js`
- npm script: `analyse-regration-improve`

## When To Run In Flow

Execution order in current flow:

1. Run baseline regression generator first:
   - `npm run generate-mcp-regression -- --base-url <url> [--url http://localhost:3001/mcp]`
2. Run this script on the created report:
   - `npm run analyse-regration-improve -- --report artifacts/mcp-regression-report-<timestamp>.md ...`
3. Run the generated/improved tests:
   - via `npm run mcp-execute-tests ...` or Playwright directly.

Do not run this script before step 1, because it requires an existing `mcp-regression-report-*.md` file.

## Preconditions

- Report file exists:
  - `artifacts/mcp-regression-report-*.md`
- MCP server is reachable (if using `--url`):
  - `node cli.js --port 3001`
  - `http://localhost:3001/mcp`
- Node dependencies installed:
  - `npm install`

## Basic Usage

Direct:

```bash
node lib/mcp/analyse_regration_improve.js \
  --report artifacts/mcp-regression-report-1768980204132.md
```

npm:

```bash
npm run analyse-regration-improve -- \
  --report artifacts/mcp-regression-report-1768980204132.md
```

HTTP mode (as in your run):

```bash
npm run analyse-regration-improve -- \
  --report artifacts/mcp-regression-report-1772390477037.md \
  --url http://localhost:3001/mcp
```

## Options

```text
--report <path>     MCP regression report markdown file (required)
--url <url>         MCP server URL (streamable HTTP), e.g. http://localhost:3001/mcp
--base-url <url>    Override target URL parsed from report
--output-dir <path> Output directory for regenerated tests
--framework <name>  playwright | cypress | selenium
--language <name>   javascript | typescript | python
```

## Reuse in Current Generation Flow

Recommended sequence:

1. Generate baseline regression report
2. Run `analyse_regration_improve.js` on that report
3. Execute generated/improved tests

Example:

```bash
# 1) Baseline regression report
npm run generate-mcp-regression -- \
  --url http://localhost:3001/mcp \
  --base-url https://example.com

# 2) Improve regression report
npm run analyse-regration-improve -- \
  --report artifacts/mcp-regression-report-<timestamp>.md \
  --url http://localhost:3001/mcp \
  --base-url https://example.com

# 3) Run tests
BASE_URL='https://example.com' PW_SKIP_WEB_SERVER=1 \
npx playwright test tests --project=chromium
```

## How To Run Generated/Improved Tests

Improved suite (recommended):

```bash
BASE_URL='https://example.com/' PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/generated-suite-regression-improved.js --project=chromium
```

Baseline generated suite:

```bash
BASE_URL='https://example.com/' PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/generated-suite-regression.js --project=chromium
```

Alternative via MCP executor (auto-pick latest generated test):

```bash
npm run mcp-execute-tests -- \
  --test-path latest \
  --url http://localhost:3001/mcp \
  --browsers chromium \
  --workers 1 \
  --report-path artifacts/execute-report.json \
  --html-report-dir artifacts/playwright-report
```

Open HTML report:

```bash
npm run test:report
```

## Expected Artifacts

- Input report: `artifacts/mcp-regression-report-*.md`
- Improved report: `artifacts/mcp-regression-improve-*.md`
- Generated suite updates under configured tests output directory

## What This Script Actually Runs

Based on runtime logs, it performs:

1. Connect to MCP (`--url` or stdio spawn of `cli.js`)
2. List available tools and build execution plan
3. Run browser checks:
   - `browser_navigate`
   - optional `browser_wait_for`
   - `browser_snapshot`
   - `browser_hover` / `browser_click` / `browser_navigate_back`
   - `browser_console_messages`
   - `browser_network_requests`
   - `browser_take_screenshot` (optional in practice)
   - `browser_resize` (mobile + restore)
   - `browser_press_key`
4. Run analysis/generation tools:
   - `detect_page_elements`
   - `analyze_test_scenarios`
   - `generate_test_automation`
   - `create_test_suite`
   - `generate_visual_tests`
   - `generate_performance_tests`
   - `generate_accessibility_tests`
5. Close browser and write improvement report:
   - `artifacts/mcp-regression-improve-<timestamp>.md`

## Interpreting Failures In This Script

Some tool failures are non-blocking and the script can still complete/report:

- `browser_wait_for` timeout on text like `"Main navigation"` can fail if page text differs.
- `browser_take_screenshot` can fail due to tool/runtime mismatch (example: `javascript.formatObject is not a function`).

If downstream generation tools complete and report is written, the run is still useful.
