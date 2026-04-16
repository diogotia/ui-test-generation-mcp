# Playwright UI Test Automation MCP Server

This project exposes MCP tools for generating, analyzing, running, and healing Playwright-based UI tests.

## Scope

- Start MCP server via `cli.js` (stdio or HTTP)
- Use MCP tools through a client (Codex, Cursor, Claude, etc.)
- Generate ATF artifacts into project-scoped folders
- Run generated suites against QA/Live using `BASE_URL`

## Requirements

- Node.js 18+
- npm
- Playwright browsers

```bash
npm install
npx playwright install
```

## Start Server

HTTP mode:

```bash
node cli.js --port 3001
```

Expected endpoint:
- `http://localhost:3001/mcp`

## MCP Client Configuration

Stdio mode:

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

HTTP mode URL:
- `http://localhost:3001/mcp`

## Primary Tools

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

## Project Variables (Use in all examples)

```bash
PROJECT_ID="p1"
BASE_URL="https://example.com"
SITEMAP_URL="https://example.com/sitemap.xml"
```

## Core Command Examples

Generate all tools:

```bash
npm run generate-tools -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL"
```

Sitemap flow:

```bash
npm run generate-tools-with-sitemap -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL" \
  --sitemap-url "$SITEMAP_URL" \
  --parallel 10
```

Crawl flow:

```bash
npm run generate-tools-with-crowl-count -- \
  --project "$PROJECT_ID" \
  --base-url "$BASE_URL" \
  --link-limit 2000 \
  --crawl-depth 4 \
  --run-limit 2000 \
  --html-only 1
```

Run generated tests:

```bash
BASE_URL="$BASE_URL" \
PW_SKIP_WEB_SERVER=1 \
npx playwright test "tests/$PROJECT_ID" --project=chromium --workers=4
```

## Output Structure

- `projects/<id>/config.js`
- `tests/<id>/`
- `artifacts/<id>/`
- `artifacts/<id>/crawl/`
- `artifacts/<id>/sitemap/`

## Architecture

```text
MCP Client
  -> MCP Server (cli.js)
    -> MCP tools
      -> tests/<project> + artifacts/<project>
```
