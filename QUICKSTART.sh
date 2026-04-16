#!/usr/bin/env bash
set -euo pipefail

PROJECT="${1:-cp1}"
BASE_URL="${2:-http://localhost:3000/}"
SITEMAP_URL="${3:-${BASE_URL%/}/sitemap.xml}"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo "=================================================================="
echo " UI Test Generation MCP - Quick Start (Current Flow)"
echo "=================================================================="
echo ""
echo "Project:     $PROJECT"
echo "Base URL:    $BASE_URL"
echo "Sitemap URL: $SITEMAP_URL"
echo ""

echo -e "${BLUE}Checking prerequisites...${NC}"
if ! command -v node >/dev/null 2>&1; then
  echo -e "${RED}Missing Node.js${NC}"
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo -e "${RED}Missing npm${NC}"
  exit 1
fi
echo -e "${GREEN}Node: $(node --version)${NC}"
echo -e "${GREEN}npm:  $(npm --version)${NC}"

if ! npm list @playwright/test >/dev/null 2>&1; then
  echo -e "${YELLOW}@playwright/test not found, installing...${NC}"
  npm install -D @playwright/test
fi
echo -e "${GREEN}Playwright package: ok${NC}"

echo ""
echo -e "${BLUE}Recommended commands (copy/paste):${NC}"
echo ""
echo "1) Install dependencies (first time):"
echo "   npm install"
echo "   npx playwright install"
echo ""
echo "2) Start MCP server (HTTP):"
echo "   node cli.js --port 3001"
echo ""
echo "3) Generate tests from sitemap (preferred):"
echo "   npm run generate-tools-with-sitemap -- \\"
echo "     --project $PROJECT \\"
echo "     --base-url $BASE_URL \\"
echo "     --sitemap-url $SITEMAP_URL \\"
echo "     --parallel 10"
echo ""
echo "4) Generate tests via crawl (no sitemap):"
echo "   npm run generate-tools-with-crowl-count -- \\"
echo "     --project $PROJECT \\"
echo "     --base-url $BASE_URL \\"
echo "     --link-limit 2000 \\"
echo "     --crawl-depth 4 \\"
echo "     --discover-rounds 2 \\"
echo "     --html-only 1"
echo ""
echo "5) Run generated tests on QA:"
echo "   BASE_URL='https://qa.example.com' \\"
echo "   PW_SKIP_WEB_SERVER=1 \\"
echo "   npx playwright test tests/$PROJECT --project=chromium --workers=4"
echo ""
echo "6) Run same suite on Live after deploy:"
echo "   BASE_URL='$BASE_URL' \\"
echo "   PW_SKIP_WEB_SERVER=1 \\"
echo "   npx playwright test tests/$PROJECT --project=chromium --workers=4"
echo ""
echo "7) Show report:"
echo "   npm run test:report"
echo ""
echo -e "${BLUE}Global orchestration script:${NC}"
echo "   bash scripts/run-project-generate-sync-verify.sh --project $PROJECT --base-url $BASE_URL"
echo ""
echo -e "${BLUE}Output locations:${NC}"
echo "   tests/$PROJECT"
echo "   artifacts/$PROJECT"
echo "   artifacts/$PROJECT/sitemap (sitemap flow)"
echo "   artifacts/$PROJECT/crawl   (crawl flow)"
echo ""
echo -e "${GREEN}Quick start complete.${NC}"
