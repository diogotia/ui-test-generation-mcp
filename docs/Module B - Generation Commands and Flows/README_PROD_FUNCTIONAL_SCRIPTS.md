# README: Prod Functional Script Commands

This guide provides command templates to run each main functional script against:

- Prod base URL: `https://example.com/`
- Sitemap URL: `https://your-cms.example/sitemap.xml`

## 1) Start MCP HTTP server

```bash
node cli.js --port 3001
```

Expected result:
- MCP HTTP server starts and listens on `http://localhost:3001/mcp`.
- Terminal shows server startup logs without crash.

## 2) Generation scripts

### A. Standard generation flow (all generation tools from project config)

```bash
npm run generate-tools -- \
  --project p1 \
  --base-url https://example.com/
```

Expected result:
- Full generation pipeline runs for project `p1`.
- Summary file is updated/created at `artifacts/p1/generation-tools-results.json`.

Main outputs:
- `tests/p1/` (generated test files)
- `artifacts/p1/analysis-results.json`
- `artifacts/p1/visual-tests/`
- `artifacts/p1/performance-tests/`
- `artifacts/p1/accessibility-tests/`
- `artifacts/p1/generation-tools-results.json`

### B. Crawl flow (single crawl + per-link generation)

```bash
npm run generate-tools-with-crowl -- \
  --project p1 \
  --base-url https://example.com/ \
  --link-limit 2000 \
  --crawl-depth 4 \
  --html-only 1
```

Expected result:
- Crawl discovers links from the base URL.
- Per-link generation runs for discovered links (subject to limits and filtering).

Main outputs:
- `artifacts/p1/crawl/content-map.json`
- `artifacts/p1/crawl/discovered-urls.txt`
- `artifacts/p1/crawl/crawl-suite-report.md`
- `artifacts/p1/crawl/snapshots/`
- `tests/p1/links/` (per-link generated tests)

### C. Crawl-count flow (extended crawl/fanout controls)

```bash
npm run generate-tools-with-crowl-count -- \
  --project p1 \
  --base-url https://example.com/ \
  --link-limit 2000 \
  --crawl-depth 4 \
  --run-limit 2000 \
  --html-only 1
```

Expected result:
- Base crawl + optional fanout crawl logic runs using runner defaults.
- Final summary prints discovered/executed/succeeded counters.

Main outputs:
- `artifacts/p1/crawl/content-map.json`
- `artifacts/p1/crawl/discovered-urls.txt`
- `artifacts/p1/crawl/fanout/` (if fanout enabled)
- `artifacts/p1/crawl/per-link-generation-summary.json`
- `tests/p1/links/`

### D. Sitemap flow (preferred when sitemap is known)

```bash
npm run generate-tools-with-sitemap -- \
  --project cp1 \
  --base-url https://your-cms.example \
  --sitemap-url https://your-cms.example/sitemap.xml \
  --parallel 10
```

If `--sitemap-url` is omitted, the sitemap runner falls back to standard crawl flow.

Expected result:
- URLs are parsed from sitemap.
- Per-link generation runs in parallel (up to `--parallel`).
- Final summary reports parsed/executed/succeeded totals.

Main outputs:
- `artifacts/cp1/sitemap/sitemap-urls.txt`
- `artifacts/cp1/sitemap/per-link-generation-summary.json`
- `tests/cp1/links/`

## 3) Tool-specific generation scripts

```bash
npm run generate:test-automation -- --project p1 --base-url https://example.com/
npm run generate:test-suite -- --project p1 --base-url https://example.com/
npm run generate:visual-tests -- --project p1 --base-url https://example.com/
npm run generate:performance -- --project p1 --base-url https://example.com/
npm run generate:accessibility -- --project p1 --base-url https://example.com/
npm run generate:detect-elements -- --project p1 --base-url https://example.com/
```

Expected result:
- Only the selected generation tool runs each time.
- Tool-specific files are created under project test/artifact folders.

Typical outputs:
- `generate:test-automation` -> `tests/p1/generated-*.test.js`
- `generate:test-suite` -> `tests/p1/generated-suite-p1.json`
- `generate:visual-tests` -> `tests/p1/generated-visual-*.test.js`, `artifacts/p1/visual-tests/`
- `generate:performance` -> `tests/p1/generated-performance-*.test.js`, `artifacts/p1/performance-tests/`
- `generate:accessibility` -> `tests/p1/generated-accessibility-*.test.js`, `artifacts/p1/accessibility-tests/`
- `generate:detect-elements` -> `tests/p1/generated-detect-elements-*.test.js`

## 4) Analysis scripts

```bash
npm run analyze -- --project p1 --base-url https://example.com/
npm run analyze -- --project cp1 --base-url https://your-cms.example
```

Expected result:
- Analysis tools run and aggregate findings per project.

Main outputs:
- `artifacts/p1/analysis-results.json`
- `artifacts/cp1/analysis-results.json`

## 5) Execute Playwright tests

### Run project suite on Chromium only

```bash
BASE_URL='https://example.com/' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/p1 \
  --project=chromium \
  --workers=10 \
  --global-timeout=0
```

Expected result:
- Playwright executes only Chromium tests for `tests/p1`.
- Console shows pass/fail counts and duration.

Main outputs:
- `test-results/` (per-test failure assets, traces/screenshots/videos when enabled)
- `playwright-report/` or configured HTML report output

### Run cp1 suite generated from sitemap target

```bash
BASE_URL='https://your-cms.example' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/cp1 \
  --project=chromium \
  --workers=10 \
  --global-timeout=0
```

Expected result:
- Chromium executes generated `cp1` tests against `BASE_URL`.
- Runtime output includes test summary and failures (if any).

Main outputs:
- `test-results/`
- `playwright-report/` or configured HTML report output

## 6) Output locations

- Generated tests: `tests/<project>/`
- Crawl artifacts: `artifacts/<project>/crawl/`
- Sitemap artifacts: `artifacts/<project>/sitemap/`
- Generation summary: `artifacts/<project>/generation-tools-results.json`
- Per-link summary (sitemap flow): `artifacts/<project>/sitemap/per-link-generation-summary.json`
