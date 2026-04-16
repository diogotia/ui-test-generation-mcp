# README: generate-mcp-regression

## Goal

Run a regression probe/session against a live URL through MCP browser tools.

## Script

- npm script: `generate-mcp-regression`
- maps to: `node lib/mcp/generate_mcp_regression.js`

## Nature

This is a diagnostic/reporting workflow.

It performs browser-level regression checks (navigation, snapshot, console/network checks, screenshots/interactions where available), then writes a summarized markdown report.

## Inputs

Required:
- `--base-url <url>`

Optional:
- `--url <mcp-endpoint>` (HTTP MCP endpoint, for example `http://localhost:3001/mcp`)

## Output

- `artifacts/mcp-regression-report-<timestamp>.md`

## Usage

Default mode (stdio, script spawns `cli.js`):

```bash
npm run generate-mcp-regression -- \
  --base-url https://example.com
```

HTTP mode (existing MCP server):

```bash
node cli.js --port 3001

npm run generate-mcp-regression -- \
  --url http://localhost:3001/mcp \
  --base-url https://example.com
```

## Where It Fits In Current Flow

1. `generate-mcp-regression` -> produce baseline report
2. `analyse-regration-improve` -> improve/analyze that report
3. run generated/improved tests

