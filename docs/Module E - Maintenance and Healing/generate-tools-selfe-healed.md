# generate-tools-selfe-healed

This document summarizes the `generate-tools-selfe-healed` workflow, what was added/modified, and how to run generation and test execution across UAT/QA.

## What This Workflow Does

`generate-tools-selfe-healed` runs the normal generation pipeline and then applies stabilization/self-heal logic before running project tests.

Core behavior:
- Runs generation tools for the target project.
- Ensures `test-<project>` npm script exists.
- Applies post-generation rewrites to stabilize generated tests.
- Runs tests.
- If test run fails, analyzes artifacts and retries after healing.
- Prints a final summary and test coverage checklist.

## Added Files

- `lib/mcp/run-generation-tools-selfe-healed.js`
- `scripts/login-save-storage-state.js`
- `scripts/run-as1-generate-tools-selfe-healed.sh`

## Modified Files

- `lib/mcp/test-automation-handler.js`
- `package.json`

## Key Stabilization Rules Added

- Generated tests prefer `process.env.BASE_URL` where applicable.
- Accessibility checks are report-first (warnings + artifacts), not hard-blocking by default.
- Detect-elements checks are report-first for unstable/mobile selectors.
- Self-heal pass rewrites strict assertions that commonly fail on responsive or auth-gated pages.
- Analysis/crawl can run with authenticated storage state via `PLAYWRIGHT_STORAGE_STATE`.

## Usage

### 1) Standard generation (self-healed)

```bash
npm run generate-tools-selfe-healed -- --project <project_id> --base-url <target_url>
```

### 2) UAT generate, QA run (same tests)

```bash
npm run generate-tools-selfe-healed -- --project ac1 --base-url https://example.com/
BASE_URL=http://localhost:3000/ npm run test-ac1
```

### 3) Authenticated generation wrapper (login first, then generate)

```bash
AS1_USERNAME=changeme AS1_PASSWORD=changeme PROJECT=cr31 BASE_URL=http://localhost:3000/ LOGIN_URL=http://localhost:3000/user/login npm run as1:generate-auth
```

Then:

```bash
BASE_URL=http://localhost:3000/ npm run test-cr31
```

## Debugging Login Issues

If login field detection fails, debug artifacts are generated:
- `artifacts/<project>/login-debug/page.html`
- `artifacts/<project>/login-debug/page.png`

Use these artifacts to fine-tune selectors for username/password/submit.

## Notes

- Nested submodule path `lib/mcp/mcp_jira/mcp-atlassian` may show as modified content (`m`) and is managed separately.
- If a project folder has stale generated tests, clean and regenerate:

```bash
rm -rf tests/<project_id> artifacts/<project_id> test-results/<project_id>*
npm run generate-tools-selfe-healed -- --project <project_id> --base-url <target_url>
```
