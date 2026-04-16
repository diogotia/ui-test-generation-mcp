# Phase 4 - Running and Reviewing Tests

## Run Generated Suite on Chromium

For p1:

```bash
BASE_URL='https://example.com/' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/p1 \
  --project=chromium \
  --workers=10 \
  --global-timeout=0
```

For cp1:

```bash
BASE_URL='https://your-cms.example' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/cp1 \
  --project=chromium \
  --workers=10 \
  --global-timeout=0
```

## Review Reports

```bash
npm run test:report
```

Expected:
- HTML report opens
- Failures include traces/screenshots when enabled

## Basic Triage Checklist

- Confirm `BASE_URL` is correct
- Check first failed step and locator
- Check redirects, auth gates, interstitials
- Re-run with lower workers if flakiness suspected

## Phase 4 Checkpoint

- [ ] I can run Chromium-only suites
- [ ] I can open and read HTML report
- [ ] I can identify first actionable failure

## Source Docs

- [docs/Module D - Run and Report/RUN_TESTS.md](./docs/Module%20D%20-%20Run%20and%20Report/RUN_TESTS.md)
- [docs/Module D - Run and Report/FIX_TEST_RESULTS.md](./docs/Module%20D%20-%20Run%20and%20Report/FIX_TEST_RESULTS.md)
- [docs/Module D - Run and Report/README_GENERATE_MCP_REGRESSION.md](./docs/Module%20D%20-%20Run%20and%20Report/README_GENERATE_MCP_REGRESSION.md)
- [docs/Module B - Generation Commands and Flows/README_PROD_FUNCTIONAL_SCRIPTS.md](./docs/Module%20B%20-%20Generation%20Commands%20and%20Flows/README_PROD_FUNCTIONAL_SCRIPTS.md)
