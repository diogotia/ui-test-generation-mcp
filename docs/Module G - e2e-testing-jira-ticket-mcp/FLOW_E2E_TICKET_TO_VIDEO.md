# Flow: Jira Ticket to Video Artifact

This document describes the practical flow for turning a Jira issue into a repeatable E2E validation with screenshots and video output.

## 1. Inputs

Required inputs:

- Jira ticket id or full Jira URL
- target application URL

Example:

- Jira ticket: `PROJ-123`
- Jira URL: `https://your-org.atlassian.net/browse/PROJ-123`
- target URL: `http://localhost:3000/`

## 2. Start the prompt MCP server

Start the prompt server that exposes `e2e-testing-jira-ticket`:

```bash
node lib/mcp/mcp_jira/cli.js
```

The prompt server is implemented in:

- `lib/mcp/mcp_jira/cli.js`
- `lib/mcp/mcp_jira/server.js`
- `lib/mcp/mcp_jira/prompts.js`

## 3. Request the prompt

Example MCP request:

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

The prompt drives this sequence:

1. identify the Jira ticket
2. fetch or receive the ticket content
3. derive E2E scenarios
4. validate the issue on the target URL
5. generate a repeatable automation artifact
6. report results

## 4. If Atlassian MCP is not available

If `mcp-atlassian` is not active in the client, provide the ticket content manually.

Example ticket content used in this flow:

```text
"Geo scope (PUMA)" label in table not appearing for years after 2022

In our development site, we added 2023 and 2024 data -- we can see
"Geo scope (PUMA)" in the table header for 2022, but only see
"Geo scope" for years after 2022
```

## 5. Translate ticket content into a test scenario

Scenario:

1. open the data tool
2. load a configuration with:
   - indicator `Deep Poverty`
   - population `All`
   - breakdown `Geo scope`
   - year `2022`
3. switch to table view
4. verify the first column header is `Geo scope (PUMA)`
5. repeat for `2023`
6. repeat for `2024`

Expected result from the ticket:

- `2022` should show `Geo scope (PUMA)`
- `2023` should show `Geo scope (PUMA)`
- `2024` should show `Geo scope (PUMA)`

## 6. Validate interactively

The interactive validation can be done with browser automation or manually in the UI.

For the example above, the stable URL pattern is:

```text
/data-tool?povertyIndicator=5&population=4&startYear=<YEAR>&endYear=<YEAR>&<SCOPE_QUERY_PARAM>=<SCOPE_IDS>
```

Then switch to `Table` view and check the table header.

## 7. Generate a repeatable script with video

This repository includes a dedicated script:

- `scripts/record-scenario-header-video.js`

Purpose:

- open the target data tool for the requested years
- switch to table view
- capture the header text
- save screenshots
- record a Playwright video
- store output in a ticket-named directory

## 8. Run the video recorder for a single ticket

```bash
npm run record-ticket-video -- --ticket PROJ-123
```

## 9. Run the video recorder for multiple tickets

```bash
npm run record-ticket-video -- --ticket PROJ-123,PROJ-124
```

## 10. Run the recorder for specific years

```bash
npm run record-ticket-video -- --ticket PROJ-123 --years 2022,2023,2024
```

## 11. Output artifacts

Each run creates:

- `artifacts/video-runs/<TICKET>-<timestamp>/results.json`
- `artifacts/video-runs/<TICKET>-<timestamp>/<year>.png`
- `artifacts/video-runs/<TICKET>-<timestamp>/*.webm`

`results.json` includes:

- ticket id
- target URL
- year list
- resolved table header per year
- screenshot paths
- video path

## 12. Result interpretation

If the script reports:

- `2022: Geo scope (PUMA)`
- `2023: Geo scope (PUMA)`
- `2024: Geo scope (PUMA)`

then the reported regression is not reproducible on the tested environment.

If one or more years report:

- `Geo scope`

instead of:

- `Geo scope (PUMA)`

then the bug is reproducible and the saved video can be attached to the Jira ticket.
