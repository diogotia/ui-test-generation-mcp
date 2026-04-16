# Phase 5 - Maintenance and Self-Healing

## Core Maintenance Cycle

```text
Generate from Live -> Run on QA -> Deploy -> Run on Live -> Self-heal if needed
```

## Standard Maintenance Commands

Generate from sitemap:

```bash
npm run generate-tools-with-sitemap -- \
  --project maintenance \
  --base-url https://live.example.com \
  --sitemap-url https://live.example.com/sitemap.xml \
  --parallel 10
```

Run on QA:

```bash
BASE_URL='https://qa.example.com' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/maintenance --project=chromium --workers=4
```

Run on Live:

```bash
BASE_URL='https://live.example.com' \
PW_SKIP_WEB_SERVER=1 \
npx playwright test tests/maintenance --project=chromium --workers=4
```

Self-heal:

```bash
npm run generate-tools-selfe-healed -- \
  --project maintenance \
  --base-url https://live.example.com
```

## Authenticated Flows

Create storage state:

```bash
node scripts/login-save-storage-state.js \
  --base-url https://example.com \
  --username myuser \
  --password mypassword \
  --output artifacts/maintenance/storage-state.json
```

Run auth helper script:

```bash
bash scripts/run-as1-generate-tools-selfe-healed.sh
```

## When to Heal vs Regenerate

| Situation | Action |
|-----------|--------|
| Few flaky/broken selectors | Self-heal |
| Major redesign or new IA | Regenerate from sitemap |
| New subset of pages | Tool-specific generation for target pages |

## Phase 5 Checkpoint

- [ ] I can explain self-heal trigger command
- [ ] I know when to regenerate instead of healing
- [ ] I can run authenticated flow with storage state

## Source Docs

- [docs/Module E - Maintenance and Healing/generate-tools-selfe-healed.md](./docs/Module%20E%20-%20Maintenance%20and%20Healing/generate-tools-selfe-healed.md)
- [docs/Module E - Maintenance and Healing/MAINTENANCE.md](./docs/Module%20E%20-%20Maintenance%20and%20Healing/MAINTENANCE.md)
- [docs/Module D - Run and Report/README_REGRESSION.md](./docs/Module%20D%20-%20Run%20and%20Report/README_REGRESSION.md)
- [docs/Module D - Run and Report/README_ANALYSE_REGRATION_IMPROVE.md](./docs/Module%20D%20-%20Run%20and%20Report/README_ANALYSE_REGRATION_IMPROVE.md)
- [docs/Module E - Maintenance and Healing/maitensecheckqavsdev.md](./docs/Module%20E%20-%20Maintenance%20and%20Healing/maitensecheckqavsdev.md)
