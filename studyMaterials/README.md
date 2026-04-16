# Junior QA Study Materials
## UI Test Generation MCP Framework
> Audience: QA engineers familiar with Playwright, new to MCP automation tooling
> Goal: Understand, operate, and maintain the MCP-driven ATF pipeline end-to-end

## Learning Plan Overview

| Phase | Topic | Format | Est. Time |
|-------|-------|--------|-----------|
| 1 | What is MCP and how it fits | Concept reading | 1 day |
| 2 | Environment setup | Step-by-step tutorial | 1 day |
| 3 | Test generation commands | Hands-on practice | 2 days |
| 4 | Running and reviewing tests | Hands-on practice | 1 day |
| 5 | Maintenance and self-healing | Tutorial + reference | 2 days |
| 6 | Full workflow drill | End-to-end exercise | 1 day |

## Start Here

1. Read [PHASE-1-MCP-FOUNDATIONS.md](./PHASE-1-MCP-FOUNDATIONS.md)
2. Complete [PHASE-2-SETUP.md](./PHASE-2-SETUP.md)
3. Practice commands in [PHASE-3-GENERATION.md](./PHASE-3-GENERATION.md)
4. Run suites using [PHASE-4-RUN-AND-REPORT.md](./PHASE-4-RUN-AND-REPORT.md)
5. Learn repair flow in [PHASE-5-MAINTENANCE-AND-HEALING.md](./PHASE-5-MAINTENANCE-AND-HEALING.md)
6. Complete [PHASE-6-END-TO-END-DRILL.md](./PHASE-6-END-TO-END-DRILL.md)

## Study Outputs You Should Be Able To Explain

- What MCP server does in this repository (`cli.js` with HTTP mode on port 3001)
- Difference between sitemap generation and crawl generation
- How project IDs control output paths (`tests/<project>`, `artifacts/<project>`)
- How to run generated suites safely against QA and Live with `BASE_URL`
- When to use self-heal vs full regeneration

## Reference Index

- Commands and expected outputs: [README_PROD_FUNCTIONAL_SCRIPTS.md](../docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/README_PROD_FUNCTIONAL_SCRIPTS.md)
- Source coverage map: [DOCS-SOURCE-MAP.md](./DOCS-SOURCE-MAP.md)
