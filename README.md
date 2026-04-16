# UI Test Generation MCP - ATF Maintenance Guide

This repository is an MCP-enabled automation framework to generate, heal, and run Playwright ATF suites across environments.

Primary goal:
- Generate ATF from live pages
- Run on QA
- Re-run on Live after deploy

## 1) Project Setup

### Prerequisites
- Node.js `>=18`
- npm
- Playwright browsers

Install:
```bash
npm install
npx playwright install
```

Start MCP server (HTTP transport):
```bash
node cli.js --port 3001
```

MCP endpoint:
- `http://localhost:3001/mcp`

## 2) MCP Client Setup (Cursor, Codex, Claude)

Use this MCP server entry:
- Command mode: `node /path/to/ui-test-generation-mcp/cli.js`
- HTTP mode: `http://localhost:3001/mcp`

### Cursor (MCP client)
Add server in Cursor MCP settings (example):
```json
{
  "mcpServers": {
    "ui-test-generation-mcp": {
      "command": "node",
      "args": ["/path/to/ui-test-generation-mcp/cli.js"]
    }
  }
}
```

### Codex (MCP client)
Use same MCP server command setup:
```json
{
  "mcpServers": {
    "ui-test-generation-mcp": {
      "command": "node",
      "args": ["/path/to/ui-test-generation-mcp/cli.js"]
    }
  }
}
```

### Claude Desktop / Claude Cloud-connected MCP bridge
Use either stdio command mode or HTTP URL mode:
```json
{
  "mcpServers": {
    "ui-test-generation-mcp": {
      "command": "node",
      "args": ["/path/to/ui-test-generation-mcp/cli.js"]
    }
  }
}
```

If using HTTP client transport in your bridge:
- `url: "http://localhost:3001/mcp"`

## 3) Docs Inventory (analyzed)

`docs/` is organized by modules:
- `Module A - MCP Foundations/`
- `Module B - Generation Commands and Flows/`
- `Module C - Analysis and Crawler/`
- `Module D - Run and Report/`
- `Module E - Maintenance and Healing/`
- `Module F - Scenario and Prompt Inputs/`
- `Module G - e2e-testing-jira-ticket-mcp/`

Jira-driven flow entry point:
- `docs/Module G - e2e-testing-jira-ticket-mcp/README_E2E_TESTING_JIRA_TICKET_MCP.md`

## 4) Scripts Folder (`/scripts`) and How to Run

All scripts:
- `scripts/analyze-unused-mcp-tools.js`
- `scripts/create-and-run-project.js`
- `scripts/generate-tests.js`
- `scripts/login-save-storage-state.js`
- `scripts/record-scenario-header-video.js`
- `scripts/run-project-generate-sync-verify.sh`
- `scripts/run-as1-generate-tools-selfe-healed.sh`
- `scripts/run-atf-tests.js`
- `scripts/run-regression-and-test.js`

Run commands:

1. Analyze potentially unused MCP files
```bash
node scripts/analyze-unused-mcp-tools.js
```

2. Create project config + run analysis + run generation
```bash
node scripts/create-and-run-project.js --project <id> --base-url <url>
```

3. Generate sample tests (local demo flow)
```bash
node scripts/generate-tests.js
```

4. Login and save Playwright storage state
```bash
node scripts/login-save-storage-state.js \
  --base-url <url> \
  --username <user> \
  --password <pass> \
  --output artifacts/<project>/storage-state.json
```

5. Authenticated generate/analyze/self-heal flow
```bash
bash scripts/run-as1-generate-tools-selfe-healed.sh
```

6. ATF runner/report helper
```bash
node scripts/run-atf-tests.js
```

7. Global generate/sync/verify cycle (recommended)
```bash
bash scripts/run-project-generate-sync-verify.sh \
  --project <id> \
  --base-url <url>
```

Optional flags:
```bash
bash scripts/run-project-generate-sync-verify.sh \
  --project <id> \
  --base-url <url> \
  --verify-dir /path/to/playwright-mcp-verify \
  --skip-local-test \
  --skip-verify-test
```

8. Regression generate then run tests against another URL
```bash
node scripts/run-regression-and-test.js \
  --gen-url <url_for_generation> \
  --test-url <url_for_execution>
```

9. Record a Jira-linked scenario / table header validation video
```bash
npm run record-ticket-video -- --ticket PROJ-123
```

## 5) MCP Tools (What Exists)

Tool groups and purposes:

### Generation
- `generate_test_automation`: generate tests from manual scenarios
- `create_test_suite`: generate complete suite scaffolding
- `generate_visual_tests`: visual regression tests and baselines
- `generate_performance_tests`: performance test generation (FCP/LCP/CLS/TTFB/load time)
- `generate_accessibility_tests`: WCAG-focused checks
- `generate_detect_elements_tests`: convert element analysis into selector-based tests
- `webcrawl_extract_content`: crawl + extract page content
- `webcrawl_scan_linked_content`: crawl links as sitemap-like map
- `webcrawl_create_search_index`: build searchable JSON index from crawl artifacts

### Analysis
- `analyze_test_scenarios`: scenario + page analysis
- `detect_page_elements`: detect interactive elements/selectors

### Execution
- `execute_tests`: run generated tests

### Repair
- `heal_broken_test`: fix selectors/timing in broken tests

### Reporting
- `generate_test_report`: produce reports (html/json/junit/markdown)

## 6) Using Tools Separately (Independent Usage)

Run a single tool via npm wrappers:
```bash
npm run generate:test-automation -- --project <id> --base-url <url>
npm run generate:test-suite -- --project <id> --base-url <url>
npm run generate:visual-tests -- --project <id> --base-url <url>
npm run generate:performance -- --project <id> --base-url <url>
npm run generate:accessibility -- --project <id> --base-url <url>
npm run generate:detect-elements -- --project <id> --base-url <url>
```

Run only analysis:
```bash
npm run analyze -- --project <id> --base-url <url>
```

Run all generation tools:
```bash
npm run generate-tools -- --project <id> --base-url <url>
```

Run crawl-driven per-link flow:
```bash
npm run generate-tools-with-crowl -- --project <id> --base-url <url> --link-limit 100
```

Run crawl-driven flow with multi-round discovery:
```bash
npm run generate-tools-with-crowl-count -- \
  --project <id> \
  --base-url <url> \
  --link-limit 2000 \
  --crawl-depth 4 \
  --discover-rounds 2 \
  --html-only 1
```

Run sitemap-driven per-link flow:
```bash
npm run generate-tools-with-sitemap -- \
  --project <id> \
  --base-url <url> \
  --sitemap-url <url>/sitemap.xml \
  --parallel 4
```

Run execution only:
```bash
npm run mcp-execute-tests -- \
  --test-path latest \
  --url http://localhost:3001/mcp \
  --html-report-dir artifacts/playwright-report \
  --report-path artifacts/execute-report.json
```

## 7) Main Maintenance Flow (Live -> QA -> Live)

### Step A: Generate from Live
```bash
npm run generate-tools-with-sitemap -- \
  --project maintenance \
  --base-url https://live.example.com \
  --sitemap-url https://live.example.com/sitemap.xml \
  --parallel 10
```

Outputs:
- tests: `tests/maintenance/...`
- artifacts: `artifacts/maintenance/...`

### Step B: Run generated suite on QA
```bash
BASE_URL='https://qa.example.com' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/maintenance --project=chromium --workers=4
```

### Step C: After deployment, run same suite on Live
```bash
BASE_URL='https://live.example.com' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/maintenance --project=chromium --workers=4
```

### Step D: Heal and regenerate when needed
```bash
npm run generate-tools-selfe-healed -- --project maintenance --base-url https://live.example.com
```

## 8) Common Project Commands

Start MCP server:
```bash
node cli.js --port 3001
```

Run all generation tools:
```bash
npm run generate-tools -- --project <id> --base-url <url>
```

Verbose generation:
```bash
npm run generate-tools:verbose -- --project <id> --base-url <url>
```

Regression generate:
```bash
npm run generate-mcp-regression -- --url http://localhost:3001/mcp --base-url <url>
```

Improve regression report:
```bash
npm run analyse-regration-improve -- --report artifacts/mcp-regression-report-<timestamp>.md --url http://localhost:3001/mcp
```

Show Playwright report:
```bash
npm run test:report
```

Test execution with `npm run` vs `npx`:
- `npm run <script>` uses commands defined in `package.json` scripts.
- `npx playwright test ...` runs Playwright directly and does not require a script entry.
- If script is missing (example: `test-cp1`), `npm run test-cp1` fails with "Missing script".
- Use `npx` for ad-hoc runs, or add a script first.

Example (Chromium only, no script required):
```bash
BASE_URL='https://your-cms.example' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/cp1 --project=chromium
```

Optional script entry:
```json
"test-cp1": "PW_SKIP_WEB_SERVER=1 playwright test tests/cp1"
```

Then run:
```bash
BASE_URL='https://your-cms.example' npm run test-cp1 -- --project=chromium
```

## 9) Artifact and Test Paths

- Project config: `projects/<id>/config.js`
- Generated tests root: `tests/<id>/`
- Per-link tests: `tests/<id>/links/<slug>/`
- Artifacts root: `artifacts/<id>/`
- Crawl data: `artifacts/<id>/crawl/`
- Sitemap data: `artifacts/<id>/sitemap/`
- Playwright report: `artifacts/playwright-report/`
- JSON run result: `artifacts/test-results/results.json`

---

Use this file as the operational guide for ATF maintenance projects using MCP clients (Cursor, Codex, Claude) and environment promotion flows.
