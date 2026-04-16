# MCP Quick Reference

## Variables

```bash
PROJECT_ID="p1"
BASE_URL="https://example.com"
SITEMAP_URL="https://example.com/sitemap.xml"
```

## Install and Start

```bash
npm install
npx playwright install
node cli.js --port 3001
```

MCP endpoint:
- `http://localhost:3001/mcp`

## Most Used Commands

Generate all tools:

```bash
npm run generate-tools -- --project "$PROJECT_ID" --base-url "$BASE_URL"
```

Generate from sitemap:

```bash
npm run generate-tools-with-sitemap -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL" \
  --sitemap-url "$SITEMAP_URL" \
  --parallel 10
```

Generate from crawl:

```bash
npm run generate-tools-with-crowl-count -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL" \
  --link-limit 2000 \
  --crawl-depth 4 \
  --run-limit 2000 \
  --html-only 1
```

Run tests:

```bash
BASE_URL="$BASE_URL" \
PW_SKIP_WEB_SERVER=1 \
npx playwright test "tests/$PROJECT_ID" --project=chromium --workers=4
```

Self-heal:

```bash
npm run generate-tools-selfe-healed -- --project "$PROJECT_ID" --base-url "$BASE_URL"
```

Show report:

```bash
npm run test:report
```

## Key Output Paths

- `projects/$PROJECT_ID/config.js`
- `tests/$PROJECT_ID/`
- `artifacts/$PROJECT_ID/generation-tools-results.json`
- `artifacts/$PROJECT_ID/analysis-results.json`
- `artifacts/$PROJECT_ID/sitemap/per-link-generation-summary.json`
- `artifacts/$PROJECT_ID/crawl/per-link-generation-summary.json`
