# Quick Cheat Sheet

## Most Used Commands

```bash
# Start MCP server
node cli.js --port 3001

# Full generation
npm run generate-tools -- --project <id> --base-url <url>

# Sitemap generation
npm run generate-tools-with-sitemap -- --project <id> --base-url <url> --sitemap-url <url>/sitemap.xml --parallel 10

# Crawl generation
npm run generate-tools-with-crowl-count -- --project <id> --base-url <url> --link-limit 2000 --crawl-depth 4 --run-limit 2000 --html-only 1

# Run tests
BASE_URL='<url>' PW_SKIP_WEB_SERVER=1 npx playwright test tests/<id> --project=chromium --workers=10

# Self-heal
npm run generate-tools-selfe-healed -- --project <id> --base-url <url>
```

## Output Paths

```text
tests/<project>/
artifacts/<project>/generation-tools-results.json
artifacts/<project>/analysis-results.json
artifacts/<project>/crawl/
artifacts/<project>/sitemap/
```

