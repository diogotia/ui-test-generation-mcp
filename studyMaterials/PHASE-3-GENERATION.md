# Phase 3 - Test Generation Commands

## Learning Goal

Run single-tool generation, full generation, sitemap flow, and crawl flow. Verify outputs after each run.

## A) Single Tool Runs

```bash
npm run generate:test-automation -- --project p1 --base-url https://example.com/
npm run generate:test-suite -- --project p1 --base-url https://example.com/
npm run generate:visual-tests -- --project p1 --base-url https://example.com/
npm run generate:performance -- --project p1 --base-url https://example.com/
npm run generate:accessibility -- --project p1 --base-url https://example.com/
npm run generate:detect-elements -- --project p1 --base-url https://example.com/
```

Expected outputs:
- `tests/p1/generated-*.test.js`
- `tests/p1/generated-suite-p1.json`
- `artifacts/p1/visual-tests/`
- `artifacts/p1/performance-tests/`
- `artifacts/p1/accessibility-tests/`

## B) Full Generation Pipeline

```bash
npm run generate-tools -- \
  --project p1 \
  --base-url https://example.com/
```

Expected output:
- `artifacts/p1/generation-tools-results.json`

## C) Sitemap Flow (Preferred)

```bash
npm run generate-tools-with-sitemap -- \
  --project cp1 \
  --base-url https://your-cms.example \
  --sitemap-url https://your-cms.example/sitemap.xml \
  --parallel 10
```

Expected outputs:
- `artifacts/cp1/sitemap/sitemap-urls.txt`
- `artifacts/cp1/sitemap/per-link-generation-summary.json`
- `tests/cp1/links/`

## D) Crawl Flow

```bash
npm run generate-tools-with-crowl-count -- \
  --project p1 \
  --base-url https://example.com/ \
  --link-limit 2000 \
  --crawl-depth 4 \
  --run-limit 2000 \
  --html-only 1
```

Expected outputs:
- `artifacts/p1/crawl/content-map.json`
- `artifacts/p1/crawl/discovered-urls.txt`
- `artifacts/p1/crawl/per-link-generation-summary.json`
- `tests/p1/links/`

## Phase 3 Checkpoint

- [ ] I ran one single-tool command
- [ ] I ran `generate-tools`
- [ ] I ran sitemap flow and found summary JSON
- [ ] I ran crawl flow and found crawl artifacts

## Source Docs

- [docs/Module B - Generation Commands and Flows/README_PROD_FUNCTIONAL_SCRIPTS.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/README_PROD_FUNCTIONAL_SCRIPTS.md)
- [docs/Module B - Generation Commands and Flows/crowler run project.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/crowler%20run%20project.md)
- [docs/Module B - Generation Commands and Flows/GENERATION_TOOLS_COMMANDS.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/GENERATION_TOOLS_COMMANDS.md)
