# Maintainance Check QA vs DEV

This document describes the full command flow for project-based generation on QA and execution on DEV using `p1`.

## 1. Generate All Tools on QA

Use this to run analysis + all generation tools:

```bash
npm run generate-tools -- --project p1 --base-url http://localhost:3000/
```

What this generates:
- `generate_test_automation`
- `create_test_suite`
- `generate_visual_tests`
- `generate_performance_tests`
- `generate_accessibility_tests`
- `generate_detect_elements_tests`

Outputs:
- Tests: `tests/p1`
- Artifacts: `artifacts/p1`

## 2. Run p1 Tests With Default QA URL

`test-p1` now supports fallback logic:
- if `BASE_URL` is provided, use it
- else use the default from `package.json` (localhost unless you set `BASE_URL`)

Run with default QA:

```bash
npm run test-p1
```

## 3. Run p1 Tests Against DEV URL

Override URL at runtime:

```bash
BASE_URL="https://your-dev-host.example/" npm run test-p1
```

## 4. Run Only Detect-Elements Generator

Generate selector-driven tests from `detect_page_elements`:

```bash
npm run generate:detect-elements -- --project p1 --base-url http://localhost:3000/
```

Output file:
- `tests/p1/generated-detect-elements-p1.test.js`

## 5. Run Only Detect-Elements Test File

```bash
BASE_URL="https://your-dev-host.example/" PW_SKIP_WEB_SERVER=1 npx playwright test tests/p1/generated-detect-elements-p1.test.js
```

## 6. List Tests Without Executing

```bash
BASE_URL="https://your-dev-host.example/" PW_SKIP_WEB_SERVER=1 npx playwright test tests/p1 --list
```

## 7. One-Cycle Commands (QA Generate, DEV Run)

```bash
npm run generate-tools -- --project p1 --base-url http://localhost:3000/
BASE_URL="https://your-dev-host.example/" npm run test-p1
```

## 8. Notes

- Generated tests now prefer `process.env.BASE_URL` and only fall back to generated URL.
- Detect-elements tests were updated for responsive layouts:
- Menu-toggle links can be hidden on some viewports.
- Optional links (without href) do not fail if absent on mobile.
