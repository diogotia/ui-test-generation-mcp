#!/usr/bin/env bash
set -euo pipefail

ROOT_DEFAULT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

PROJECT_ID=""
PROD_ENV_URL=""
QA_ENV_URL=""
GIT_BRANCH="main"
RUN_PRESET="STANDARD"
LINK_LIMIT="500"
CRAWL_DEPTH="3"
FANOUT_SEED_LIMIT="50"
FANOUT_LINK_LIMIT="50"
PLAYWRIGHT_WORKERS="2"
ROOT="$ROOT_DEFAULT"
BOOTSTRAP_NODE_VERSION="${BOOTSTRAP_NODE_VERSION:-20.18.0}"

usage() {
  cat <<'EOF'
Usage:
  bash scripts/jenkins-generate-and-run.sh \
    --project-id <id> \
    --prod-env-url <url> \
    --qa-env-url <url> \
    [--git-branch <branch>] \
    [--preset <FAST_SMOKE|STANDARD|BROAD_NIGHTLY|NIGHTLY_FULL|CUSTOM>] \
    [--link-limit <n>] \
    [--crawl-depth <n>] \
    [--fanout-seed-limit <n>] \
    [--fanout-link-limit <n>] \
    [--playwright-workers <n>] \
    [--root <repo-root>]

Purpose:
  1) Generate tests and artifacts from QA using crawl-count flow
  2) Run generated Playwright tests against UAT
  3) Write deterministic Playwright reports for Jenkins publishing
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project-id)
      PROJECT_ID="${2:-}"
      shift 2
      ;;
    --prod-env-url)
      PROD_ENV_URL="${2:-}"
      shift 2
      ;;
    --qa-env-url)
      QA_ENV_URL="${2:-}"
      shift 2
      ;;
    --git-branch)
      GIT_BRANCH="${2:-}"
      shift 2
      ;;
    --preset)
      RUN_PRESET="${2:-}"
      shift 2
      ;;
    --link-limit)
      LINK_LIMIT="${2:-}"
      shift 2
      ;;
    --crawl-depth)
      CRAWL_DEPTH="${2:-}"
      shift 2
      ;;
    --fanout-seed-limit)
      FANOUT_SEED_LIMIT="${2:-}"
      shift 2
      ;;
    --fanout-link-limit)
      FANOUT_LINK_LIMIT="${2:-}"
      shift 2
      ;;
    --playwright-workers)
      PLAYWRIGHT_WORKERS="${2:-}"
      shift 2
      ;;
    --root)
      ROOT="${2:-}"
      shift 2
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1"
      usage
      exit 1
      ;;
  esac
done

if [[ -z "$PROJECT_ID" || -z "$PROD_ENV_URL" || -z "$QA_ENV_URL" ]]; then
  echo "Error: --project-id, --prod-env-url, and --qa-env-url are required."
  usage
  exit 1
fi

# Jenkins choice parameters can arrive with accidental surrounding whitespace.
RUN_PRESET="$(printf '%s' "$RUN_PRESET" | xargs)"

apply_preset() {
  case "$RUN_PRESET" in
    FAST_SMOKE)
      LINK_LIMIT="40"
      CRAWL_DEPTH="1"
      FANOUT_SEED_LIMIT="12"
      FANOUT_LINK_LIMIT="15"
      PLAYWRIGHT_WORKERS="2"
      ;;
    STANDARD)
      LINK_LIMIT="60"
      CRAWL_DEPTH="2"
      FANOUT_SEED_LIMIT="20"
      FANOUT_LINK_LIMIT="20"
      PLAYWRIGHT_WORKERS="2"
      ;;
    BROAD_NIGHTLY)
      LINK_LIMIT="100"
      CRAWL_DEPTH="2"
      FANOUT_SEED_LIMIT="30"
      FANOUT_LINK_LIMIT="30"
      PLAYWRIGHT_WORKERS="3"
      ;;
    NIGHTLY_FULL)
      LINK_LIMIT="150"
      CRAWL_DEPTH="3"
      FANOUT_SEED_LIMIT="50"
      FANOUT_LINK_LIMIT="50"
      PLAYWRIGHT_WORKERS="4"
      ;;
    CUSTOM)
      ;;
    *)
      echo "Unknown preset: $RUN_PRESET"
      exit 1
      ;;
  esac
}

version_ge() {
  [[ "$(printf '%s\n' "$2" "$1" | sort -V | tail -n1)" == "$1" ]]
}

ensure_node_runtime() {
  local current_version raw_version os arch node_dir archive_name download_url
  raw_version="$(node --version | sed 's/^v//')"
  if version_ge "$raw_version" "18.19.0"; then
    echo "Node runtime satisfies Playwright requirement: v$raw_version"
    return 0
  fi

  os="linux"
  case "$(uname -m)" in
    x86_64|amd64)
      arch="x64"
      ;;
    aarch64|arm64)
      arch="arm64"
      ;;
    *)
      echo "Unsupported architecture for Node bootstrap: $(uname -m)"
      return 1
      ;;
  esac

  node_dir="$ROOT/.jenkins-tools/node-v$BOOTSTRAP_NODE_VERSION-$os-$arch"
  if [[ ! -x "$node_dir/bin/node" ]]; then
    mkdir -p "$ROOT/.jenkins-tools"
    archive_name="node-v$BOOTSTRAP_NODE_VERSION-$os-$arch.tar.xz"
    download_url="https://nodejs.org/dist/v$BOOTSTRAP_NODE_VERSION/$archive_name"
    echo "Bootstrapping Node.js v$BOOTSTRAP_NODE_VERSION from $download_url"
    curl -fsSL "$download_url" -o "$ROOT/.jenkins-tools/$archive_name"
    tar -xJf "$ROOT/.jenkins-tools/$archive_name" -C "$ROOT/.jenkins-tools"
  fi

  export PATH="$node_dir/bin:$PATH"
  echo "Using bootstrapped Node runtime: $(node --version)"
  echo "Using bootstrapped npm runtime: $(npm --version)"
}

BUILD_KEY="${BUILD_NUMBER:-local}"
JOB_KEY="${JOB_BASE_NAME:-manual}"
ARTIFACT_ROOT="$ROOT/artifacts/jenkins/$PROJECT_ID/build-$BUILD_KEY"
PLAYWRIGHT_REPORT_DIR="$ARTIFACT_ROOT/playwright-report"
PLAYWRIGHT_RESULTS_DIR="$ARTIFACT_ROOT/test-results"
CRAWL_ARTIFACT_DIR="$ARTIFACT_ROOT/crawl"
PLAYWRIGHT_JSON_FILE="$PLAYWRIGHT_RESULTS_DIR/results.json"
PLAYWRIGHT_JUNIT_FILE="$PLAYWRIGHT_RESULTS_DIR/junit.xml"

mkdir -p "$PLAYWRIGHT_REPORT_DIR" "$PLAYWRIGHT_RESULTS_DIR" "$CRAWL_ARTIFACT_DIR"

apply_preset

export CI="${CI:-1}"
export PW_SKIP_WEB_SERVER=1
export BASE_URL="$QA_ENV_URL"
export PLAYWRIGHT_WORKERS
export PLAYWRIGHT_HTML_REPORT="$PLAYWRIGHT_REPORT_DIR"
export PLAYWRIGHT_JSON_REPORT="$PLAYWRIGHT_JSON_FILE"
export PLAYWRIGHT_JUNIT_REPORT="$PLAYWRIGHT_JUNIT_FILE"

echo "Jenkins wrapper starting"
echo "  Job:            $JOB_KEY"
echo "  Build:          $BUILD_KEY"
echo "  Branch:         $GIT_BRANCH"
echo "  Project:        $PROJECT_ID"
echo "  Preset:         $RUN_PRESET"
echo "  Prod URL:       $PROD_ENV_URL"
echo "  QA URL:         $QA_ENV_URL"
echo "  Link limit:     $LINK_LIMIT"
echo "  Crawl depth:    $CRAWL_DEPTH"
echo "  Fanout seeds:   $FANOUT_SEED_LIMIT"
echo "  Fanout links:   $FANOUT_LINK_LIMIT"
echo "  PW workers:     $PLAYWRIGHT_WORKERS"
echo "  Artifact root:  $ARTIFACT_ROOT"

cd "$ROOT"

ensure_node_runtime

echo "1) Install dependencies"
npm ci
npx playwright install chromium

echo "2) Generate tests from QA"
node lib/mcp/run-generation-tools-with-crowl-count.js \
  --project "$PROJECT_ID" \
  --base-url "$PROD_ENV_URL" \
  --link-limit "$LINK_LIMIT" \
  --crawl-depth "$CRAWL_DEPTH" \
  --fanout-seed-limit "$FANOUT_SEED_LIMIT" \
  --fanout-link-limit "$FANOUT_LINK_LIMIT" \
  --html-only 1

echo "2.1) Collect crawl summary artifacts"
for source_file in \
  "$ROOT/artifacts/$PROJECT_ID/crawl/crawl-suite-report.md" \
  "$ROOT/artifacts/$PROJECT_ID/crawl/per-link-generation-summary.json" \
  "$ROOT/artifacts/$PROJECT_ID/analysis-results.json" \
  "$ROOT/artifacts/$PROJECT_ID/generation-tools-results.json"
do
  if [[ -f "$source_file" ]]; then
    cp "$source_file" "$CRAWL_ARTIFACT_DIR/"
  fi
done

echo "3) Run generated tests on UAT"
npx playwright test "tests/$PROJECT_ID" --project=chromium

echo "4) Package Playwright report"
if [[ -d "$PLAYWRIGHT_REPORT_DIR" ]]; then
  RAW_PLAYWRIGHT_REPORT_DIR="$ARTIFACT_ROOT/playwright-report-app"
  rm -rf "$RAW_PLAYWRIGHT_REPORT_DIR"
  mv "$PLAYWRIGHT_REPORT_DIR" "$RAW_PLAYWRIGHT_REPORT_DIR"
  tar -czf "$ARTIFACT_ROOT/playwright-report.tar.gz" -C "$ARTIFACT_ROOT" "$(basename "$RAW_PLAYWRIGHT_REPORT_DIR")"
  mkdir -p "$PLAYWRIGHT_REPORT_DIR"
  cat > "$PLAYWRIGHT_REPORT_DIR/index.html" <<EOF
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Playwright Report | Jenkins</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; margin: 2rem; line-height: 1.5; color: #1f2937; }
    h1 { margin-bottom: 0.5rem; }
    code { background: #f3f4f6; padding: 0.15rem 0.35rem; border-radius: 4px; }
    .card { border: 1px solid #d1d5db; border-radius: 8px; padding: 1rem 1.25rem; margin: 1rem 0; background: #fff; }
    ul { padding-left: 1.2rem; }
    a { color: #0f62fe; }
  </style>
</head>
<body>
  <h1>Playwright Report</h1>
  <p>Jenkins artifact browsing does not reliably render the interactive Playwright HTML app. This page is a static landing page for the archived report assets.</p>

  <div class="card">
    <strong>Build:</strong> ${BUILD_KEY}<br>
    <strong>Project:</strong> ${PROJECT_ID}<br>
    <strong>Preset:</strong> ${RUN_PRESET}<br>
    <strong>Execution URL:</strong> <code>${QA_ENV_URL}</code>
  </div>

  <div class="card">
    <strong>Available artifacts</strong>
    <ul>
      <li><a href="../playwright-report.tar.gz">Download packaged Playwright HTML report</a></li>
      <li><a href="../test-results/results.json">Open JSON results</a></li>
      <li><a href="../test-results/junit.xml">Open JUnit XML</a></li>
      <li><a href="../crawl/crawl-suite-report.md">Open crawl suite report</a></li>
      <li><a href="../crawl/per-link-generation-summary.json">Open per-link generation summary</a></li>
    </ul>
  </div>

  <div class="card">
    <strong>Raw report bundle location</strong><br>
    <code>${ARTIFACT_ROOT#$ROOT/}/playwright-report-app</code>
  </div>
</body>
</html>
EOF
fi

echo "5) Write Jenkins metadata"
cat > "$ARTIFACT_ROOT/build-metadata.json" <<EOF
{
  "projectId": "$PROJECT_ID",
  "gitBranch": "$GIT_BRANCH",
  "preset": "$RUN_PRESET",
  "prodEnvUrl": "$PROD_ENV_URL",
  "qaEnvUrl": "$QA_ENV_URL",
  "linkLimit": "$LINK_LIMIT",
  "crawlDepth": "$CRAWL_DEPTH",
  "fanoutSeedLimit": "$FANOUT_SEED_LIMIT",
  "fanoutLinkLimit": "$FANOUT_LINK_LIMIT",
  "playwrightWorkers": "$PLAYWRIGHT_WORKERS",
  "buildNumber": "$BUILD_KEY",
  "jobName": "$JOB_KEY",
  "crawlArtifactDir": "${CRAWL_ARTIFACT_DIR#$ROOT/}",
  "playwrightReportDir": "${PLAYWRIGHT_REPORT_DIR#$ROOT/}",
  "playwrightRawReportDir": "${ARTIFACT_ROOT#$ROOT/}/playwright-report-app",
  "playwrightResultsDir": "${PLAYWRIGHT_RESULTS_DIR#$ROOT/}",
  "playwrightReportArchive": "${ARTIFACT_ROOT#$ROOT/}/playwright-report.tar.gz"
}
EOF

echo "Completed successfully"
echo "  HTML report:    ${PLAYWRIGHT_REPORT_DIR#$ROOT/}"
echo "  Raw HTML app:   ${ARTIFACT_ROOT#$ROOT/}/playwright-report-app"
echo "  HTML archive:   ${ARTIFACT_ROOT#$ROOT/}/playwright-report.tar.gz"
echo "  JSON results:   ${PLAYWRIGHT_JSON_FILE#$ROOT/}"
echo "  JUnit results:  ${PLAYWRIGHT_JUNIT_FILE#$ROOT/}"
