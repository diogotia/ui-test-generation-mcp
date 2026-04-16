# README: Prompts and Flow Directions

This document lists prompt-related files used in this repository and explains where each one is used in execution flows.

## 1) Runtime MCP Prompt (Served by MCP server)

### File
- `lib/mcp/mcp_jira/prompts.js`

### What it contains
- Prompt name: `e2e-testing-jira-ticket`
- Prompt name: `project-generation-flow`
- Rendered workflow prompt text for QA/Jira-driven E2E flow

### How it is used
- Exposed by MCP prompt server:
  - `lib/mcp/mcp_jira/server.js` (`ListPromptsRequestSchema`, `GetPromptRequestSchema`)
- Started via:
  - `node lib/mcp/mcp_jira/cli.js`
  - npm script: `mcp-server-qa-prompts`

### Flow stage
- Discovery/planning stage (before generation and execution)
- Prompt-driven generation bootstrap (server start -> `generate-tools` -> run tests)

## 2) Prompt Templates for Client/Agent Instructions (Manual/Reference)

### File
- `docs/Module F - Scenario and Prompt Inputs/prompt-navigation-test.md`

### Purpose
- Instruction template to generate navigation/footer-focused tests with strict locator guidance.

### Flow stage
- Scenario authoring and guided generation.

---

### File
- `docs/Module D - Run and Report/prompt-regression-integration.md`

### Purpose
- Instruction template for integrating regression generation flow with MCP client code.

### Flow stage
- Regression integration and automation setup.

---

### File
- `.github/prompts/generate_tests.prompt.md`

### Purpose
- Agent-mode prompt for Playwright test generation via MCP tools.

### Flow stage
- IDE/agent-assisted test generation.

## 3) Prompt-like System Instruction in `playwright-mcp-verify` Subproject

### File
- `playwright-mcp-verify/src/prompts/system-prompt.ts`

### Export
- `SELF_VERIFICATION_PROMPT`

### Purpose
- Enforces a verification loop for UI changes (plan -> generate+verify -> analyze/report).

### Flow stage
- Post-change verification (subproject-specific flow).

## 4) Generation Scripts in Main Flow (Not Prompt Files)

These are executable workflows, not static prompt templates:

- `lib/mcp/generate_mcp_regression.js`
- `lib/mcp/analyse_regration_improve.js`
- `lib/mcp/run-generation-tools.js`
- `lib/mcp/run-generation-tools-with_sitemap.js`
- `lib/mcp/run-generation-tools-with-crowl.js`
- `lib/mcp/run-generation-tools-with-crowl-count.js`

They embed tool-call sequences and defaults, but do not expose MCP prompt endpoints like `mcp_jira/prompts.js`.

## 5) Current Client Flow Direction (Recommended)

1. Start MCP server:
   - `node cli.js --port 3001`
2. Baseline regression:
   - `npm run generate-mcp-regression -- --base-url https://example.com --url http://localhost:3001/mcp`
3. Improve regression:
   - `npm run analyse-regration-improve -- --report artifacts/mcp-regression-report-<timestamp>.md --url http://localhost:3001/mcp`
4. Run generated/improved tests:
   - `BASE_URL='https://example.com' PW_SKIP_WEB_SERVER=1 npx playwright test tests/generated-suite-regression-improved.js --project=chromium`
5. If using Jira prompt workflow, start prompts server and request:
- prompt `e2e-testing-jira-ticket`
- prompt `project-generation-flow` with args:
  - `project` (example: `p1`)
  - `base_url` (example: `https://example.com`)
