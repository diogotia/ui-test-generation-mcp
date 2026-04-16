#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT="${PROJECT:-as1}"
BASE_URL="${BASE_URL:-http://localhost:3000/}"
USERNAME="${AS1_USERNAME:-changeme}"
PASSWORD="${AS1_PASSWORD:-changeme}"
AS1_BASIC_USER="${AS1_BASIC_USER:-}"
AS1_BASIC_PASS="${AS1_BASIC_PASS:-}"
if [[ -n "$AS1_BASIC_USER" && -n "$AS1_BASIC_PASS" ]]; then
  AUTH_BASE_URL="$(echo "$BASE_URL" | sed -E "s#^https?://#http://${AS1_BASIC_USER}:${AS1_BASIC_PASS}@#")"
  LOGIN_URL="${LOGIN_URL:-${AUTH_BASE_URL%/}/user/login}"
else
  LOGIN_URL="${LOGIN_URL:-${BASE_URL%/}/user/login}"
fi
STATE_PATH="${STATE_PATH:-$ROOT/artifacts/$PROJECT/storage-state.json}"

echo "1) Login and save authenticated browser state"
node "$ROOT/scripts/login-save-storage-state.js" \
  --base-url "$BASE_URL" \
  --login-url "$LOGIN_URL" \
  --username "$USERNAME" \
  --password "$PASSWORD" \
  --output "$STATE_PATH"

echo "2) Generate + analyze + self-heal using authenticated state"
PLAYWRIGHT_STORAGE_STATE="$STATE_PATH" \
npm run generate-tools-selfe-healed -- --project "$PROJECT" --base-url "$BASE_URL"

echo "Done."
echo "Project: $PROJECT"
echo "Base URL: $BASE_URL"
echo "Storage state: $STATE_PATH"
