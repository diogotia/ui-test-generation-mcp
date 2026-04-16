# MCP Test Automation Implementation Guide

## Overview

The MCP implementation in `lib/mcp/` provides generation, analysis, execution, reporting, and healing capabilities used by the project runners.

## Core Implementation Files

- `lib/mcp/test-automation-spec.js`
- `lib/mcp/test-automation-handler.js`
- `lib/mcp/integration.js`
- `lib/mcp/run-spec.js`
- `lib/mcp/run-analysis-tools.js`
- `lib/mcp/run-generation-tools.js`
- `lib/mcp/run-generation-tools-with-crowl.js`
- `lib/mcp/run-generation-tools-with-crowl-count.js`
- `lib/mcp/run-generation-tools-with_sitemap.js`
- `lib/mcp/run-generation-tools-selfe-healed.js`

## Tool Groups

Generation:
- `generate_test_automation`
- `create_test_suite`
- `generate_visual_tests`
- `generate_performance_tests`
- `generate_accessibility_tests`
- `generate_detect_elements_tests`

Analysis and crawl:
- `analyze_test_scenarios`
- `detect_page_elements`
- `extract_content`
- `scan_linked_content`
- `create_index`

Execution and maintenance:
- `execute_tests`
- `generate_test_report`
- `heal_broken_test`

## Validate Spec Wiring

```bash
npm run test-mcp-spec
npm run test-mcp
```

## New Project Example (Standardized)

```bash
PROJECT_ID="p1"
BASE_URL="https://example.com"
SITEMAP_URL="https://example.com/sitemap.xml"
```

Run analysis:

```bash
npm run analyze -- --project "$PROJECT_ID" --base-url "$BASE_URL"
```

Run generation:

```bash
npm run generate-tools -- --project "$PROJECT_ID" --base-url "$BASE_URL"
```

Sitemap generation:

```bash
npm run generate-tools-with-sitemap -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL" \
  --sitemap-url "$SITEMAP_URL" \
  --parallel 10
```

Execution:

```bash
BASE_URL="$BASE_URL" \
PW_SKIP_WEB_SERVER=1 \
npx playwright test "tests/$PROJECT_ID" --project=chromium --workers=4
```

Healing:

```bash
npm run generate-tools-selfe-healed -- --project "$PROJECT_ID" --base-url "$BASE_URL"
```

## Expected Outputs

- `projects/$PROJECT_ID/config.js`
- `tests/$PROJECT_ID/`
- `artifacts/$PROJECT_ID/analysis-results.json`
- `artifacts/$PROJECT_ID/generation-tools-results.json`
- `artifacts/$PROJECT_ID/sitemap/per-link-generation-summary.json` or crawl summaries
