# Generation Tools Status (Summary)

## Status

- Implementation: complete
- Core generation tools: 5/5 available
- Framework: Playwright (primary)
- Current model: project-based generation (`--project`, `--base-url`)
- Recommended flow: sitemap first, crawl fallback

## Core Commands

```bash
# all tools
npm run generate-tools -- --project <id> --base-url https://example.com

# sitemap flow (preferred)
npm run generate-tools-with-sitemap -- \
  --project <id> \
  --base-url https://example.com \
  --sitemap-url https://example.com/sitemap.xml \
  --parallel 10

# crawl flow
npm run generate-tools-with-crowl-count -- \
  --project <id> \
  --base-url https://example.com \
  --link-limit 2000 \
  --crawl-depth 4 \
  --run-limit 2000 \
  --html-only 1
```

## Tool Coverage

- `generate_test_automation`
- `create_test_suite`
- `generate_visual_tests`
- `generate_performance_tests`
- `generate_accessibility_tests`

## Expected Outputs

- `tests/<project>/`
- `artifacts/<project>/generation-tools-results.json`
- `artifacts/<project>/analysis-results.json`
- `artifacts/<project>/sitemap/` (sitemap flow)
- `artifacts/<project>/crawl/` (crawl flow)

## Execution

```bash
BASE_URL='https://example.com' PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/<project> --project=chromium --workers=4
```

## Maintenance

Use self-heal for selector/timing failures:

```bash
npm run generate-tools-selfe-healed -- --project <id> --base-url https://example.com
```

Use full regeneration after major UI/content changes.

