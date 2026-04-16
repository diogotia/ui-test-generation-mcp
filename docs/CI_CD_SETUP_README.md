# CI/CD Setup README

This document describes how to run this repository from Jenkins, what each CI/CD phase does, which files are involved, and which environment constraints were discovered during setup.

## Goal

The Jenkins job should:

1. Check out this repository from Bitbucket.
2. Generate tests from a QA environment using the crawl-driven generator.
3. Run the generated Playwright tests against a QA environment.
4. Publish a Playwright HTML report and machine-readable test results in Jenkins.

The intended flow is:

- `PROD_ENV_URL` -> generation and crawl source
- `QA_ENV_URL` -> execution target
- Jenkins UI -> report publishing

## Main Files

### Pipeline

- [Jenkinsfile](./Jenkinsfile)
  Main Jenkins declarative pipeline.

### Jenkins Runtime Wrapper

- [scripts/jenkins-generate-and-run.sh](./scripts/jenkins-generate-and-run.sh)
  Single wrapper script executed by Jenkins to install dependencies, generate tests, run tests, and write deterministic report metadata.

### Docker Definition

- [Dockerfile.jenkins](./Dockerfile.jenkins)
  Docker image definition for Jenkins-capable Playwright execution. This is useful when Jenkins has Docker Pipeline support or when a team wants a reproducible runtime image.

### Playwright Report Configuration

- [playwright.config.js](./playwright.config.js)
  Reads report output paths from environment variables so Jenkins can publish deterministic per-build report folders.

### Package Script

- [package.json](./package.json)
  Includes the `jenkins:generate-and-run` wrapper entry.

## Jenkins Parameters

The Jenkins job should define these as `String Parameter` values:

- `PROJECT_ID`
  Example: `pdqa-jenkins`
- `PROD_ENV_URL`
  Example: `https://prod.example.com/`
- `QA_ENV_URL`
  Example: `https://qa.example.com/`
- `GIT_BRANCH`
  Example: `main`
- `LINK_LIMIT`
  Example: `500`
- `CRAWL_DEPTH`
  Example: `3`

For a first smoke run, use smaller values:

- `LINK_LIMIT=50`
- `CRAWL_DEPTH=1` or `2`

## CI/CD Phases

## Phase 1: Source Checkout

Jenkins loads the pipeline from Git and checks out the repository.

Expected Jenkins job configuration:

- `Definition`: `Pipeline script from SCM`
- `SCM`: `Git`
- `Repository URL`: `git@bitbucket.org:Insom1/ui-test-generation-mcp.git`
- `Branches to build`: `*/main`
- `Script Path`: `Jenkinsfile`

Important note:

- Once Jenkins is already using `Pipeline script from SCM`, the pipeline does not strictly need to perform a second explicit checkout stage.
- A second checkout stage can still work, but the credential id inside the pipeline must match a real Jenkins credential.

## Phase 2: Runtime Validation

The current plugin-light pipeline uses:

- `agent any`
- `timestamps()`
- no `dockerfile {}` agent
- no `ansiColor(...)`

This was done because the target Jenkins instance did not have:

- Docker Pipeline plugin
- AnsiColor plugin

The pipeline now performs a minimal runtime check:

- `node --version`
- `npm --version`

This verifies the Jenkins node is capable of running the repo before generation starts.

## Phase 3: Dependency Installation

Jenkins calls:

```bash
npm ci
```

Then the wrapper installs Playwright browsers.

Current script:

- [scripts/jenkins-generate-and-run.sh](./scripts/jenkins-generate-and-run.sh)

Important environment discovery:

- The tested Jenkins host had `Node v18.2.0`
- several packages in this repo expect `Node >= 18.18.0`
- the job still reached `npm ci`, but it produced many `EBADENGINE` warnings

Recommendation:

- upgrade Jenkins node runtime to `Node 18.18+` or `Node 20.x`

## Phase 4: Test Generation From QA

Generation is executed with:

```bash
node lib/mcp/run-generation-tools-with-crowl-count.js \
  --project "$PROJECT_ID" \
  --base-url "$PROD_ENV_URL" \
  --link-limit "$LINK_LIMIT" \
  --crawl-depth "$CRAWL_DEPTH" \
  --html-only 1
```

This script:

- crawls the production site
- extracts discoverable links
- generates Playwright tests and related artifacts
- stores outputs under `tests/<project>` and `artifacts/<project>`

Source file:

- [lib/mcp/run-generation-tools-with-crowl-count.js](./lib/mcp/run-generation-tools-with-crowl-count.js)

## Phase 5: Test Execution On QA

Execution is run against QA by overriding `BASE_URL`:

```bash
BASE_URL="$QA_ENV_URL" \
PW_SKIP_WEB_SERVER=1 \
npx playwright test "tests/$PROJECT_ID" --project=chromium
```

This is an important design point:

- the generation script does not accept a dedicated execution URL flag
- QA is applied only during Playwright execution

## Phase 6: Deterministic Report Output

The Jenkins wrapper sets these environment variables:

- `PLAYWRIGHT_HTML_REPORT`
- `PLAYWRIGHT_JSON_REPORT`
- `PLAYWRIGHT_JUNIT_REPORT`

Those are consumed by:

- [playwright.config.js](./playwright.config.js)

This makes report paths deterministic per build:

```text
artifacts/jenkins/<PROJECT_ID>/build-<BUILD_NUMBER>/playwright-report
artifacts/jenkins/<PROJECT_ID>/build-<BUILD_NUMBER>/test-results/results.json
artifacts/jenkins/<PROJECT_ID>/build-<BUILD_NUMBER>/test-results/junit.xml
```

The wrapper also writes:

```text
artifacts/jenkins/<PROJECT_ID>/build-<BUILD_NUMBER>/build-metadata.json
```

## Phase 7: Jenkins Publishing

The pipeline archives:

- `artifacts/jenkins/**/*`
- generated analysis and generation result files

And publishes:

- Playwright HTML report
- JUnit XML results

This allows Jenkins users to open the latest Playwright report directly in the job UI.

## Docker Setup

The repository includes:

- [Dockerfile.jenkins](./Dockerfile.jenkins)

Purpose:

- provide a reproducible Playwright runtime
- pin a working base image for browser execution
- install Git and SSH client tools

Current status:

- the initial Jenkins pipeline used `agent { dockerfile { ... } }`
- this failed because the target Jenkins instance did not support `dockerfile` agents
- the pipeline was changed to `agent any` for compatibility

When Docker Pipeline is available in Jenkins, the project can switch back to a Docker-based agent model.

## Jenkins Configuration Summary

Recommended job setup:

- Job type: `Pipeline`
- Definition: `Pipeline script from SCM`
- SCM: `Git`
- Repository URL: `git@bitbucket.org:Insom1/ui-test-generation-mcp.git`
- Branch: `*/main`
- Script Path: `Jenkinsfile`

Parameters:

- `PROJECT_ID`
- `PROD_ENV_URL`
- `QA_ENV_URL`
- `GIT_BRANCH`
- `LINK_LIMIT`
- `CRAWL_DEPTH`

Recommended Jenkins plugins:

- Pipeline
- Git
- HTML Publisher
- JUnit
- Workspace Cleanup

Optional but useful:

- Docker Pipeline
- AnsiColor

## Issues Found During Real Setup

### 1. Groovy parsing failure in Jenkins UI

Cause:

- multiline parameter descriptions were pasted incorrectly into the Jenkins UI script block

Fix:

- keep Groovy strings on one line
- prefer `Pipeline script from SCM`

### 2. Missing Docker Pipeline plugin

Error:

- invalid agent type `dockerfile`

Fix:

- changed pipeline to `agent any`

### 3. Missing AnsiColor plugin

Error:

- invalid option type `ansiColor`

Fix:

- removed `ansiColor('xterm')`

### 4. Missing credential id inside pipeline stage

Observed message:

- `CredentialId "bitbucket-ssh" could not be found`

Context:

- Jenkins could still load the Jenkinsfile because the SCM configuration for the job itself had a valid credential
- the explicit `git` step inside the pipeline used a different credential id

Fix options:

- remove the duplicate checkout stage entirely
- or replace `bitbucket-ssh` with the real Jenkins credential id

### 5. Node version too old

Observed runtime:

- `Node v18.2.0`

Impact:

- `npm ci` produced multiple `EBADENGINE` warnings

Fix:

- upgrade Jenkins node to `Node 18.18+` or `20.x`

### 6. Playwright dependency installation hit host APT issues

Observed failure context:

- Playwright install path triggered OS package installation
- Jenkins host had a broken APT key/repository configuration

Impact:

- browser dependency install can fail even when the pipeline itself is correct

Fix options:

- use a Dockerized Playwright runtime
- or ensure the Jenkins node already has Playwright system dependencies installed
- or avoid `--with-deps` if the host is already prepared

## Wrapper Script Behavior

The wrapper script:

1. validates required inputs
2. prepares deterministic artifact directories
3. exports Playwright report paths
4. runs `npm ci`
5. installs Playwright browser(s)
6. generates tests from `PROD_ENV_URL`
7. executes tests against `QA_ENV_URL`
8. writes build metadata for Jenkins reporting

File:

- [scripts/jenkins-generate-and-run.sh](./scripts/jenkins-generate-and-run.sh)

## Suggested Next Improvements

- remove the duplicate Git checkout stage from [Jenkinsfile](./Jenkinsfile)
- add an early Node version guard to the wrapper script
- optionally change Playwright browser installation to avoid host package installation when Jenkins nodes are pre-provisioned
- re-enable Docker agent mode only after Docker Pipeline plugin is available
- document the exact Jenkins credential id expected by the pipeline

## Quick Start

1. Configure Jenkins job as `Pipeline script from SCM`.
2. Point it to this repository and `Jenkinsfile`.
3. Add the six string parameters.
4. Start with:
   `PROJECT_ID=pdqa-jenkins`
   `LINK_LIMIT=50`
   `CRAWL_DEPTH=1`
5. Use the same URL for production and QA for the first smoke run if needed.
6. Open the published Playwright HTML report in Jenkins after build completion.

## Current Execution Model: MCP vs Scripts vs LLM

The current Jenkins flow is essentially script-driven. No real external MCP client or LLM is being used in the way the job runs today.

What is actually happening:

- Jenkins runs [scripts/jenkins-generate-and-run.sh](./scripts/jenkins-generate-and-run.sh)
- that script calls [lib/mcp/run-generation-tools-with-crowl-count.js](./lib/mcp/run-generation-tools-with-crowl-count.js)
- that file imports handlers from [lib/mcp/test-automation-handler.js](./lib/mcp/test-automation-handler.js)
- those handlers directly launch Playwright, crawl pages, analyze DOM, and generate test files locally

So in this Jenkins run:

- no MCP server process is started
- no MCP client connects over stdio, SSE, or HTTP
- no OpenAI, Claude, Cursor, or Codex-style LLM client is involved
- no Jira MCP service is involved
- no prompt server from [lib/mcp/mcp_jira/cli.js](./lib/mcp/mcp_jira/cli.js) is involved

Why it looks like "MCP":

- the repo is structured around MCP-style tool handlers
- the same handler code can be exposed as MCP tools
- but Jenkins is calling those handlers as normal local Node functions, not through MCP protocol

So the current flow is:

1. shell script
2. local Node script
3. local Playwright/browser automation
4. generated tests
5. local Playwright execution

That means this is closer to:

- pure scripts running local handler logic

than:

- a real MCP service orchestration
- an LLM-driven generation flow at runtime

If a true MCP-based Jenkins flow is needed later, one of these would need to change:

- start an MCP server and have a client invoke tools over MCP protocol
- call an LLM client that uses the MCP server/tooling
- run the QA prompt server and/or Atlassian MCP server as part of the pipeline
