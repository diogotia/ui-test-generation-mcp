# Phase 2 - Environment Setup

## Prerequisites

- Node.js 18+
- npm installed
- Playwright browsers installed

## Setup Steps

1. Install dependencies:

```bash
npm install
npx playwright install
```

2. Start MCP HTTP server:

```bash
node cli.js --port 3001
```

Expected:
- Server is reachable at `http://localhost:3001/mcp`
- Terminal stays running

3. Optional quick health check:

```bash
curl http://localhost:3001/mcp
```

4. MCP client setup (example):
- command mode: `node cli.js`
- HTTP mode: `http://localhost:3001/mcp`

## Common Setup Mistakes

- Using wrong port when client expects 3001
- Closing terminal where server is running
- Running tests without browser install

## Phase 2 Checkpoint

- [ ] `npm install` success
- [ ] `npx playwright install` success
- [ ] MCP server starts on 3001
- [ ] MCP endpoint responds

## Source Docs

- [docs/Module B - Generation Commands and Flows/GENERATION_TOOLS_QUICKSTART.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/GENERATION_TOOLS_QUICKSTART.md)
- [docs/Module A - MCP Foundations/MCP CONFIG.md](./docs/Module%20A%20-%20MCP%20Foundations/MCP%20CONFIG.md)
- [docs/Module B - Generation Commands and Flows/README_PROD_FUNCTIONAL_SCRIPTS.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/README_PROD_FUNCTIONAL_SCRIPTS.md)
