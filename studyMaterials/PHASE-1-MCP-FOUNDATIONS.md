# Phase 1 - Understanding MCP in This Framework

## What is MCP Here

MCP (Model Context Protocol) is the interface layer that exposes test automation tools from this repo to clients (Codex, Cursor, Claude, etc.).

Mental model:

```text
Client
  -> MCP Server (node cli.js --port 3001)
    -> MCP Tools (generate, analyze, heal, report, crawl)
      -> Playwright tests + artifacts
```

## Key Terms

| Term | Meaning in this repo |
|------|----------------------|
| MCP server | `cli.js` server exposing tools |
| MCP tool | one callable capability, e.g. `generate_accessibility_tests` |
| Project | config in `projects/<id>/config.js` |
| Sitemap flow | generation from XML URL list |
| Crawl flow | generation from discovered links |
| Self-healing | automated selector/timing repair flow |

## Must-Know Tools

- `generate_test_automation`
- `create_test_suite`
- `generate_visual_tests`
- `generate_performance_tests`
- `generate_accessibility_tests`
- `generate_detect_elements_tests`
- `scan_linked_content`
- `heal_broken_test`

## Phase 1 Checkpoint

- [ ] I can explain MCP server role in one sentence
- [ ] I know the difference between sitemap and crawl flows
- [ ] I know where project configs and outputs are stored

## Source Docs

- [docs/Module A - MCP Foundations/MCP CONFIG.md](./docs/Module%20A%20-%20MCP%20Foundations/MCP%20CONFIG.md)
- [docs/Module A - MCP Foundations/MCP_SERVER_SUMMARY.md](./docs/Module%20A%20-%20MCP%20Foundations/MCP_SERVER_SUMMARY.md)
- [docs/Module A - MCP Foundations/PROJECT_OVERVIEW.md](./docs/Module%20A%20-%20MCP%20Foundations/PROJECT_OVERVIEW.md)
- [docs/Module A - MCP Foundations/MCP_QUICK_REFERENCE.md](./docs/Module%20A%20-%20MCP%20Foundations/MCP_QUICK_REFERENCE.md)
