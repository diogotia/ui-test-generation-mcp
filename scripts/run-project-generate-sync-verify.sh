#!/usr/bin/env bash
set -euo pipefail

ROOT_DEFAULT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

PROJECT=""
BASE_URL=""
ROOT="$ROOT_DEFAULT"
VERIFY_DIR=""
SKIP_LOCAL_TEST=0
SKIP_VERIFY_TEST=0

usage() {
  cat <<'EOF'
Usage:
  bash scripts/run-project-generate-sync-verify.sh \
    --project <id> \
    --base-url <url> \
    [--root <repo-root>] \
    [--verify-dir <path>] \
    [--skip-local-test] \
    [--skip-verify-test]

Purpose:
  1) Run generation + analysis (+ optional local tests) in ui-test-generation-mcp
  2) Sync tests/<project> into playwright-mcp-verify/tests/<project>
  3) Run verify suite there (optional)
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project)
      PROJECT="${2:-}"
      shift 2
      ;;
    --base-url)
      BASE_URL="${2:-}"
      shift 2
      ;;
    --root)
      ROOT="${2:-}"
      shift 2
      ;;
    --verify-dir)
      VERIFY_DIR="${2:-}"
      shift 2
      ;;
    --skip-local-test)
      SKIP_LOCAL_TEST=1
      shift
      ;;
    --skip-verify-test)
      SKIP_VERIFY_TEST=1
      shift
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

if [[ -z "$PROJECT" || -z "$BASE_URL" ]]; then
  echo "Error: --project and --base-url are required."
  usage
  exit 1
fi

if [[ -z "$VERIFY_DIR" ]]; then
  VERIFY_DIR="$ROOT/playwright-mcp-verify"
fi

echo "1) Generate + analyze + run in ui-test-generation-mcp"
echo "   Project:  $PROJECT"
echo "   Base URL: $BASE_URL"
cd "$ROOT"
npm run generate-tools -- --project "$PROJECT" --base-url "$BASE_URL"
npm run analyze -- --project "$PROJECT" --base-url "$BASE_URL"

if [[ "$SKIP_LOCAL_TEST" -eq 0 ]]; then
  if npm run | grep -q "test-$PROJECT"; then
    npm run "test-$PROJECT" || true
  else
    echo "   (npm script test-$PROJECT not found, skipping local test run)"
  fi
else
  echo "   (skip local test requested)"
fi

echo "2) Sync tests into playwright-mcp-verify"
mkdir -p "$VERIFY_DIR/tests/$PROJECT"
rm -rf "$VERIFY_DIR/tests/$PROJECT"/*
cp -R "$ROOT/tests/$PROJECT/." "$VERIFY_DIR/tests/$PROJECT/"

if [[ "$SKIP_VERIFY_TEST" -eq 0 ]]; then
  echo "3) Run verify tests in playwright-mcp-verify"
  cd "$VERIFY_DIR"
  npx playwright test "tests/$PROJECT" || true
else
  echo "3) Skip verify test run (requested)"
fi

echo "4) Outputs"
echo "Generated tests:        $ROOT/tests/$PROJECT"
echo "Generation artifacts:   $ROOT/artifacts/$PROJECT"
echo "Verify tests folder:    $VERIFY_DIR/tests/$PROJECT"
echo "Verify run test output: $VERIFY_DIR/test-results"
