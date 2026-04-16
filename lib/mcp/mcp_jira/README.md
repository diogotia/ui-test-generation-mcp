# QA Prompts MCP + Atlassian MCP Integration

This MCP server provides prompts for QA-driven E2E testing workflows. It works best when paired with the `mcp-atlassian` server for Jira/Confluence access.

Available prompts:
- `e2e-testing-jira-ticket`
- `project-generation-flow` (prompt-driven generation flow for `npm run generate-tools -- --project <id> --base-url <url>`)

## Quick Start (mcp-atlassian)

1) Get an API token:
- Create one at https://id.atlassian.com/manage-profile/security/api-tokens
- For Jira Server/Data Center, use a Personal Access Token (PAT) instead.

2) Configure your MCP client (Claude Desktop/Cursor example):

```json
{
  "mcpServers": {
    "mcp-atlassian": {
      "command": "uvx",
      "args": ["mcp-atlassian"],
      "env": {
        "JIRA_URL": "https://your-company.atlassian.net",
        "JIRA_USERNAME": "your.email@company.com",
        "JIRA_API_TOKEN": "your_api_token",
        "CONFLUENCE_URL": "https://your-company.atlassian.net/wiki",
        "CONFLUENCE_USERNAME": "your.email@company.com",
        "CONFLUENCE_API_TOKEN": "your_api_token"
      }
    }
  }
}
```

Notes:
- Python 3.14 is not supported by `mcp-atlassian`. Use `args: ["--python=3.12", "mcp-atlassian"]` if needed.
- Server/Data Center users: use `JIRA_PERSONAL_TOKEN` instead of `JIRA_USERNAME` + `JIRA_API_TOKEN`.

3) Start using it:
- “Find issues assigned to me in PROJ project”
- “Search Confluence for onboarding docs”
- “Create a bug ticket for the login issue”
- “Update the status of PROJ-123 to Done”
- “Run prompt `project-generation-flow` for project `p1` and base_url `https://example.com`”

## Combined MCP Client Config (qa-testing-prompts + mcp-atlassian)

Use this when you want both the QA prompt server and the Atlassian server available in the same client:

```json
{
  "mcpServers": {
    "qa-testing-prompts-mcp": {
      "command": "node",
      "args": [
        "./lib/mcp/mcp_jira/cli.js"
      ]
    },
    "mcp-atlassian": {
      "command": "uvx",
      "args": ["mcp-atlassian"],
      "env": {
        "JIRA_URL": "https://your-company.atlassian.net",
        "JIRA_USERNAME": "your.email@company.com",
        "JIRA_API_TOKEN": "your_api_token",
        "CONFLUENCE_URL": "https://your-company.atlassian.net/wiki",
        "CONFLUENCE_USERNAME": "your.email@company.com",
        "CONFLUENCE_API_TOKEN": "your_api_token"
      }
    }
  }
}
```

## Local Clone (this workspace)

The `mcp-atlassian` repo is cloned at:

```
lib/mcp/mcp_jira/mcp-atlassian
```

If you want to run it from the local clone, follow its dev workflow:

```
cd lib/mcp/mcp_jira/mcp-atlassian
uv sync --frozen --all-extras --dev
uv run mcp-atlassian
```

Then configure your MCP client to point at the running server (stdio/SSE/streamable) as described in the upstream README.

## Documentation
- https://personal-1d37018d.mintlify.app
- https://personal-1d37018d.mintlify.app/llms.txt
- https://personal-1d37018d.mintlify.app/llms-full.txt

## Compatibility
- Confluence Cloud: fully supported
- Confluence Server/Data Center: supported (v6.0+)
- Jira Cloud: fully supported
- Jira Server/Data Center: supported (v8.14+)

## Key Tools (selected)
Jira:
- jira_search
- jira_get_issue
- jira_create_issue
- jira_update_issue
- jira_transition_issue
- jira_get_issue_sla

Confluence:
- confluence_search
- confluence_get_page
- confluence_create_page
- confluence_update_page
- confluence_add_comment
- confluence_get_page_views (Cloud only)

See the tools reference in the documentation for the complete list.
