# Phase 6 - End-to-End Drill

## Exercise: Project `cp1`

Target:
- Base URL: `https://your-cms.example`
- Sitemap: `https://your-cms.example/sitemap.xml`

## Drill Steps

1. Start MCP server:

```bash
node cli.js --port 3001
```

2. Generate from sitemap:

```bash
npm run generate-tools-with-sitemap -- \
  --project cp1 \
  --base-url https://your-cms.example \
  --sitemap-url https://your-cms.example/sitemap.xml \
  --parallel 10
```

3. Run generated tests:

```bash
BASE_URL='https://your-cms.example' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/cp1 --project=chromium --workers=10 --global-timeout=0
```

4. Open report:

```bash
npm run test:report
```

5. (Optional) Run self-heal:

```bash
npm run generate-tools-selfe-healed -- \
  --project cp1 \
  --base-url https://your-cms.example
```

6. Validate summary file:
- `artifacts/cp1/sitemap/per-link-generation-summary.json`

## Completion Criteria

- [ ] Generation summary exists and is readable
- [ ] Test suite executes on Chromium
- [ ] HTML report opens
- [ ] I can describe one failure and root cause

## Source Docs

- [docs/Module B - Generation Commands and Flows/README_PROD_FUNCTIONAL_SCRIPTS.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/README_PROD_FUNCTIONAL_SCRIPTS.md)
- [docs/Module B - Generation Commands and Flows/crowler run project.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/crowler%20run%20project.md)
