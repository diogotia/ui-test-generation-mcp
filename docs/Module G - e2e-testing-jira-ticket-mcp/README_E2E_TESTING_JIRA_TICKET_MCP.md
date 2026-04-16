# E2E Testing Jira Ticket MCP

This module documents the end-to-end flow for the `e2e-testing-jira-ticket` MCP prompt.

It covers:

- starting from a Jira ticket id or Jira URL
- rendering and using the `e2e-testing-jira-ticket` prompt
- validating the issue on the target application
- converting the manual flow into a repeatable Playwright script
- recording a video artifact for one or more Jira tickets

## Files in this module

- `FLOW_E2E_TICKET_TO_VIDEO.md`
- `SCRIPTS_AND_COMMANDS.md`

## Primary runtime files used by this flow

- `lib/mcp/mcp_jira/prompts.js`
- `lib/mcp/mcp_jira/server.js`
- `lib/mcp/mcp_jira/cli.js`
- `scripts/record-scenario-header-video.js`

## Prompt name

- `e2e-testing-jira-ticket`

## Example ticket used in this repository flow

- `PROJ-123`

## Example target URL used in validation

- `http://localhost:3000/`
