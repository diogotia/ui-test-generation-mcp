# Crawl + Snapshot + Report + Suite Flow

This guide documents the crawl-driven generation flow and expected outputs.

## What This Flow Does

1. Crawls pages from a seed URL (link crawl).
2. Captures page snapshots.
3. Generates a joined markdown report.
4. Generates a Playwright suite spec file.

## Tool

- Tool name: `crawl_user_journeys_suite_report`
- Location: `lib/core/tools/crawl-suite-report.js`
- Registered in: `lib/core/tools.js`

## Output Structure

The tool writes a timestamped project folder under `generated_projects/` by default:

```text
generated_projects/
  suite-YYYYMMDD-HHMMSS/
    crawl/
      links.json
    snapshots/
      *.snapshot.md
      link-crawl/
        *.snapshot.md
    tests/
      generated_suite.spec.js
    joined_report.md
    metadata.json
```

## Typical Run (Script-Based Flow)

If your environment includes the script wrapper:

```bash
MCP_SERVER_URL=http://localhost:3002/mcp npm run run:crawl-suite-report
```

If you use the integrated generation+crawl runner in this project:

```bash
npm run generate-tools-with-crowl -- --project p1 --base-url https://example.com/
```

## Link Crawl Mode Example (No Sitemap)

```bash
ANALYZE_PAGE=1 \
LINK_CRAWL=1 \
LINK_CRAWL_SCENARIOS=1 \
LINK_CRAWL_REQUIRE=1 \
LINK_CRAWL_LIMIT=100 \
LINK_CRAWL_DEPTH=2 \
APP_URL=https://example.com/ \
MCP_SERVER_URL=http://localhost:7000/mcp \
OUTPUT_ROOT_DIR=my_runs \
PROJECT_NAME=cip_prod_v7 \
SKIP_JOURNEYS=1 \
npm run run:crawl-suite-report
```

For the integrated runner with stronger crawl coverage:

```bash
npm run generate-tools-with-crowl -- \
  --project p1 \
  --base-url https://example.com/ \
  --link-limit 200 \
  --crawl-depth 2 \
  --html-only 1
```

## Full Example (Regenerate + Run)

Use this when you want a clean rerun for one project id:

```bash
rm -rf tests/p1/links artifacts/p1/links artifacts/p1/crawl

npm run generate-tools-with-crowl -- \
  --project p1 \
  --base-url "http://localhost:3000/" \
  --link-limit 200 \
  --crawl-depth 2 \
  --html-only 1
```

Run tests with safer parallelism first:

```bash
BASE_URL="http://localhost:3000/" \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/p1/links --project=chromium --workers=12
```

If stable, increase workers gradually:

```bash
# step 2
BASE_URL="http://localhost:3000/" PW_SKIP_WEB_SERVER=1 npx playwright test tests/p1/links --project=chromium --workers=20

# step 3
BASE_URL="http://localhost:3000/" PW_SKIP_WEB_SERVER=1 npx playwright test tests/p1/links --project=chromium --workers=30

# step 4
BASE_URL="http://localhost:3000/" PW_SKIP_WEB_SERVER=1 npx playwright test tests/p1/links --project=chromium --workers=50
```

## Run Generated Suite

```bash
npx playwright test generated_projects/<project>/tests/generated_suite.spec.js
```

## Tool Inputs (Core)

- `app_url` (required): base URL to crawl.
- `output_root_dir` (default: `generated_projects`): output parent folder.
- `project_name`: optional run folder override.
- `link_crawl` (default: `true`): enable link discovery.
- `link_crawl_limit` (default: `100`): max discovered pages.
- `link_crawl_depth` (default: `2`): crawl BFS depth.
- `link_crawl_same_origin` (default: `true`): keep same-origin only.
- `link_crawl_require` (default: `false`): fail if crawl returns no pages.
- `scenarios`: optional scenario list override.
- `skip_journeys` (default: `false`): skip built-in journey snapshots.
- `strict_journeys` (default: `false`): fail on missing expected journey steps.

## Integrated Runner Options (`generate-tools-with-crowl`)

- `--project <id>`: base project id used for crawl and per-link outputs.
- `--base-url <url>`: crawl seed URL.
- `--link-limit <n>` (default: `100`): max linked pages crawled per root.
- `--crawl-depth <n>` (default: `1`): link traversal depth from seed/root.
  - `1` = root page + linked pages from root only
  - `2` = also crawl links discovered from those linked pages
- `--html-only <0|1>` (default: `1`):
  - `1` filters likely non-HTML assets (`.pdf`, images, media, css/js, docs, etc.)
  - `0` allows all discovered URLs

## Parameter Reference (What Each Setting Controls)

- `--project p1`
  - Logical project key.
  - Output roots:
    - `artifacts/p1/...`
    - `tests/p1/...`

- `--base-url "http://user:pass@host/"`
  - Seed URL for crawl and default base for generated tests.
  - If credentials are embedded, browser requests are sent with those URL credentials.

- `--link-limit 200`
  - Upper bound for linked pages discovered per root seed.
  - Higher values increase coverage and runtime.
  - For large sites start at `100`, then `200+` if needed.

- `--crawl-depth 2`
  - `1`: crawl root and first-level links.
  - `2`: includes second-level links discovered from first-level pages.
  - Higher depth increases coverage but can increase noise and duration.

- `--html-only 1`
  - Keeps crawl focused on HTML pages.
  - Excludes common binary/static assets (PDF/images/media/css/js/docs).
  - Usually recommended for UI test generation.

- `BASE_URL=...` (during `playwright test`)
  - Runtime override consumed by generated tests that use `process.env.BASE_URL`.
  - Useful when reusing generated tests across environments.

- `--project=chromium`
  - Runs only one Playwright browser project.
  - Faster and less noisy while stabilizing test generation.

- `--workers=<n>`
  - Parallel worker count for Playwright execution.
  - More workers increase speed but also resource contention/timeouts.
  - Recommended ramp: `12 -> 20 -> 30 -> 50`.

## Discovery Logic Notes

- URLs are canonicalized before dedupe:
  - removes fragment/hash
  - normalizes `/index.php/...` to `...` path form
  - normalizes repeated slashes and trailing slash
- Dedupe happens before applying crawl limits to avoid wasting slots.
- Same-origin filtering remains enabled in this runner.
- Per-link full generation cycle is executed in separate folders:
  - `artifacts/<project>/links/<link-slug>/...`
  - `tests/<project>/links/<link-slug>/...`

## Notes

- Use `PROJECT_NAME` to keep stable folder names for CI.
- Use `OUTPUT_ROOT_DIR` to isolate runs per environment (`dev`, `qa`, `uat`).
- If `LINK_CRAWL_REQUIRE=1`, the run fails when no crawl pages are found.
