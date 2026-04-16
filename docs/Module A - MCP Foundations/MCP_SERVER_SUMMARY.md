# MCP Server Summary: UI Test Generation MCP

## Current Status (Validated)

This repository is set up for multi-project Playwright generation with MCP tooling and includes:

- MCP server entry: `cli.js`
- Generation runners:
  - `lib/mcp/run-generation-tools.js`
  - `lib/mcp/run-generation-tools-with-crowl.js`
  - `lib/mcp/run-generation-tools-with-crowl-count.js`
  - `lib/mcp/run-generation-tools-with_sitemap.js`
  - `lib/mcp/run-generation-tools-selfe-healed.js`
- Analysis runner: `lib/mcp/run-analysis-tools.js`
- Project configs in `projects/<id>/config.js`

## Quick Ops

```bash
PROJECT_ID="p1"
BASE_URL="https://example.com"
SITEMAP_URL="https://example.com/sitemap.xml"
```

Install and start:

```bash
npm install
npx playwright install
node cli.js --port 3001
```

Generate:

```bash
npm run generate-tools -- --project "$PROJECT_ID" --base-url "$BASE_URL"
npm run generate-tools-with-sitemap -- --project "$PROJECT_ID" --base-url "$BASE_URL" --sitemap-url "$SITEMAP_URL" --parallel 10
npm run generate-tools-with-crowl-count -- --project "$PROJECT_ID" --base-url "$BASE_URL" --link-limit 2000 --crawl-depth 4 --run-limit 2000 --html-only 1
```

Execute and heal:

```bash
BASE_URL="$BASE_URL" PW_SKIP_WEB_SERVER=1 npx playwright test "tests/$PROJECT_ID" --project=chromium --workers=4
npm run generate-tools-selfe-healed -- --project "$PROJECT_ID" --base-url "$BASE_URL"
```

## Standard New Project Pattern

Use this variable in examples:

```bash
PROJECT_ID="p1"
BASE_URL="https://example.com"
SITEMAP_URL="https://example.com/sitemap.xml"
```

## QA Flow

1. Start MCP server:

```bash
node cli.js --port 3001
```

2. Generate tests from sitemap (preferred):

```bash
npm run generate-tools-with-sitemap -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL" \
  --sitemap-url "$SITEMAP_URL" \
  --parallel 10
```

3. Run generated tests on target env:

```bash
BASE_URL="$BASE_URL" \
PW_SKIP_WEB_SERVER=1 \
npx playwright test "tests/$PROJECT_ID" --project=chromium --workers=4
```

4. If failures are selector/timing related:

```bash
npm run generate-tools-selfe-healed -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL"
```

## Outputs To Verify

- `tests/$PROJECT_ID/`
- `artifacts/$PROJECT_ID/generation-tools-results.json`
- `artifacts/$PROJECT_ID/analysis-results.json`
- `artifacts/$PROJECT_ID/sitemap/per-link-generation-summary.json` (sitemap flow)
- `artifacts/$PROJECT_ID/crawl/per-link-generation-summary.json` (crawl flow)

## Recommended Maintenance Loop

Generate from Live -> Run on QA -> Deploy -> Re-run on Live -> Self-heal or regenerate.
