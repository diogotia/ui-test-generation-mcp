# Project Overview

This repository is a multi-project MCP + Playwright framework for automated test generation, analysis, execution, and maintenance.

## Current Structure

```text
ui-test-generation-mcp/
├─ cli.js
├─ package.json
├─ lib/
│  ├─ core/
│  └─ mcp/
│     ├─ server.js
│     ├─ test-automation-spec.js
│     ├─ test-automation-handler.js
│     ├─ run-analysis-tools.js
│     ├─ run-generation-tools.js
│     ├─ run-generation-tools-with-crowl.js
│     ├─ run-generation-tools-with-crowl-count.js
│     ├─ run-generation-tools-with_sitemap.js
│     └─ run-generation-tools-selfe-healed.js
├─ projects/
│  └─ <id>/config.js
├─ tests/
│  └─ <id>/...
├─ artifacts/
│  └─ <id>/...
├─ scripts/
└─ docs/
```

## What It Does

- Analyze target sites and detect elements/content
- Generate Playwright test assets per project
- Run generated suites against environment URLs
- Heal unstable selectors/timing in generated tests

## New Project Example

```bash
PROJECT_ID="p1"
BASE_URL="https://example.com"
SITEMAP_URL="https://example.com/sitemap.xml"
```

Create or auto-create project config:
- `projects/$PROJECT_ID/config.js`

Generate (sitemap preferred):

```bash
npm run generate-tools-with-sitemap -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL" \
  --sitemap-url "$SITEMAP_URL" \
  --parallel 10
```

Run tests:

```bash
BASE_URL="$BASE_URL" \
PW_SKIP_WEB_SERVER=1 \
npx playwright test "tests/$PROJECT_ID" --project=chromium --workers=4
```

## Primary npm Scripts

- `generate-tools`
- `generate-tools-with-crowl`
- `generate-tools-with-crowl-count`
- `generate-tools-with-sitemap`
- `generate-tools-selfe-healed`
- `analyze`
- `test:report`

## Operational Goal

Generate ATF from Live, validate on QA, rerun after deployment, and maintain with self-healing/regeneration.
