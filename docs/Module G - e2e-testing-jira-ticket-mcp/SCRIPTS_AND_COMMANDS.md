# Scripts and Commands

This document lists the scripts and commands used in the `e2e-testing-jira-ticket` workflow.

## 1. Prompt server

Start the Jira prompt MCP server:

```bash
node lib/mcp/mcp_jira/cli.js
```

Purpose:

- exposes the `e2e-testing-jira-ticket` prompt
- allows a client to call `get_prompt`

## 2. Prompt request example

```json
{
  "method": "get_prompt",
  "params": {
    "name": "e2e-testing-jira-ticket",
    "arguments": {
      "ticket": "https://your-org.atlassian.net/browse/PROJ-123"
    }
  }
}
```

## 3. Main video recording script

Script:

- `scripts/record-scenario-header-video.js`

NPM command:

```bash
npm run record-ticket-video -- --ticket PROJ-123
```

## 3.1 Jira-backed video recording script

Script:

- `scripts/record-ticket-video-with-jira.js`

NPM commands:

```bash
npm run record-ticket-video-with-jira -- --ticket PROJ-123
npm run record-ticket-video_with_jira -- --ticket PROJ-123
```

Behavior:

- calls `jira_get_issue` from `mcp-atlassian`
- attempts to resolve project details with `jira_get_all_projects`
- writes Jira issue and project metadata into `results.json`
- then runs the same Playwright video capture flow as `record-ticket-video`

## 4. Command options

### `--ticket`

Single ticket:

```bash
npm run record-ticket-video -- --ticket PROJ-123
```

Multiple tickets:

```bash
npm run record-ticket-video -- --ticket PROJ-123,PROJ-124,PROJ-125
```

### `--base-url`

```bash
npm run record-ticket-video -- \
  --ticket PROJ-123 \
  --base-url http://localhost:3000/
```

Jira-backed variant:

```bash
npm run record-ticket-video_with_jira -- \
  --ticket PROJ-123 \
  --base-url http://localhost:3000/
```

### `--project`

Optional local project id label to include in the Jira-backed report:

```bash
npm run record-ticket-video_with_jira -- \
  --ticket PROJ-123 \
  --project p1
```

### `--jira-url`

Connect to an already running MCP Atlassian server instead of spawning a local one:

```bash
npm run record-ticket-video_with_jira -- \
  --ticket PROJ-123 \
  --jira-url http://localhost:9393/sse
```

### `--years`

```bash
npm run record-ticket-video -- \
  --ticket PROJ-123 \
  --years 2022,2023,2024
```

## 5. Example full command

```bash
npm run record-ticket-video -- \
  --ticket PROJ-123 \
  --base-url http://localhost:3000/ \
  --years 2022,2023,2024
```

## 6. Script behavior

For each ticket:

1. create a folder in `artifacts/video-runs/`
2. visit the data tool for each requested year
3. switch to table view
4. read the first table header cell
5. save a screenshot for that year
6. record the browser video
7. write `results.json`

## 7. Example artifact folder

```text
artifacts/video-runs/PROJ-123-<timestamp>/
```

Expected files:

```text
results.json
2022.png
2023.png
2024.png
<playwright-video>.webm
```

## 8. Related repository files

- `lib/mcp/mcp_jira/prompts.js`
- `lib/mcp/mcp_jira/server.js`
- `lib/mcp/mcp_jira/cli.js`
- `scripts/record-scenario-header-video.js`
- `package.json`
