# 🧪 How to Run Your Generated Tests

## Quick Start (Copy & Paste)

### Option 1: Run All Tests (Recommended)
```bash
cd /path/to/ui-test-generation-mcp
npm run test-homepage
```

### Option 2: Run with Visible Browser
```bash
npm run test-homepage:headed
```

### Option 3: Debug Mode (Step-by-step)
```bash
npm run test-homepage:debug
```

### Option 4: View Test Results
```bash
npm run test:report
```

---

## What to Expect

### Test Output
```
✓ AC1 - hero and core sections display (desktop)
✓ AC1 - hero and core sections display (mobile)
✓ AC2 - findings carousel display and layout (desktop)
✓ AC2 - findings carousel display and layout (mobile)
✓ AC3 - carousel navigation (desktop)
✓ AC3 - carousel navigation (mobile)
✓ AC4 - finding card interaction (desktop)
✓ AC4 - finding card interaction (mobile)
✓ AC5 - responsive layout basics (desktop)
✓ AC5 - responsive layout basics (mobile)
✓ Methodology section renders on desktop

11 passed (30s)
```

### Generated Reports
After running tests, view results at:
```
artifacts/test-results/index.html  ← Open in browser for HTML report
artifacts/test-results/results.json ← Programmatic access
artifacts/test-results/junit.xml ← CI/CD integration
```

---

## Important: Prerequisites

### 1. Web App Must Be Running
Your homepage must be accessible at http://localhost:3000

If not running:
```bash
# In a NEW terminal, start your web app:
npm run dev
# or your app's specific command
```

### 2. Playwright Must Be Installed
```bash
npm install -D @playwright/test
```

### 3. Dependencies Installed
```bash
npm install
```

---

## Step-by-Step Guide

### Step 1: Start Web App (Terminal 1)
```bash
# Terminal 1 - Start your web app
cd /path/to/your/web/app
npm run dev
# Wait until "listening on http://localhost:3000"
```

### Step 2: Run Tests (Terminal 2)
```bash
# Terminal 2 - Run tests
cd /path/to/ui-test-generation-mcp
npm run test-homepage
```

### Step 3: View Results
```bash
# View HTML report
npm run test:report
```

---

## Different Test Execution Options

### Run Specific Acceptance Criteria
```bash
# AC1 only
npx playwright test --grep "AC1"

# AC2 only
npx playwright test --grep "AC2"

# Desktop tests only
npx playwright test --grep "desktop"

# Mobile tests only
npx playwright test --grep "mobile"
```

### Run on Specific Browser
```bash
# Chrome only
npx playwright test --project=chromium

# Firefox only
npx playwright test --project=firefox

# Safari only
npx playwright test --project=webkit

# Mobile
npx playwright test --project="Mobile Chrome"
```

### Run with Options
```bash
# Show browser during test
npx playwright test --headed

# Run single file
npx playwright test tests/homepage.acceptance.test.js

# Run with debug UI
npx playwright test --debug

# Verbose output
npx playwright test --reporter=verbose

# Parallel (4 workers)
npx playwright test --workers=4

# Serial (1 worker)
npx playwright test --workers=1
```

---

## Full Example Workflow

```bash
# Terminal 1: Start your web app
cd ~/projects/my-app
npm start
# Wait for "Server running on http://localhost:3000"

# Terminal 2: Run tests
cd /path/to/ui-test-generation-mcp

# Option A: Quick run
npm run test-homepage

# Option B: With visual feedback
npm run test-homepage:headed

# Option C: Full debugging
npm run test-homepage:debug

# Option D: Specific scenario
npx playwright test --grep "AC1"

# View results
npm run test:report
```

---

## Files Generated

### Test Files (Ready to Run)
- ✅ `tests/homepage.acceptance.test.js` - Main test suite (11 tests)
- ✅ `tests/generated/generated-homepage.test.js` - Auto-generated
- ✅ `playwright.config.js` - Framework configuration

### Analysis Files (Reference)
- 📊 `artifacts/test-analysis/analysis-report.json` - Test analysis
- 📊 `artifacts/test-analysis/test-suite.json` - Suite configuration

### Documentation
- 📖 `docs/Module F - Scenario and Prompt Inputs/ATF_TEST_IMPLEMENTATION.md` - Complete guide
- 📖 `docs/Module F - Scenario and Prompt Inputs/ATF_IMPLEMENTATION_REPORT.md` - Implementation details
- 📖 `RUN_TESTS.md` - This file

---

## Troubleshooting

### Error: "ECONNREFUSED 127.0.0.1:3000"
**Problem**: Web app not running  
**Solution**: Start your app on port 3000 in another terminal
```bash
npm run dev
```

### Error: "Element not found"
**Problem**: Selectors don't match your HTML  
**Solution**: Run in headed mode to see what's happening
```bash
npm run test-homepage:headed
```

### Error: "Tests timeout"
**Problem**: Page takes too long to load  
**Solution**: Increase timeout or check network
```bash
# In test file, increase timeout:
await expect(element).toBeVisible({ timeout: 10000 });
```

### Error: "Playwright not found"
**Problem**: @playwright/test not installed  
**Solution**: Install it
```bash
npm install -D @playwright/test@latest
```

---

## CI/CD Integration

### GitHub Actions Example
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - run: npm install -D @playwright/test
      - run: npm run test-homepage
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: artifacts/playwright-report
          path: artifacts/test-results/
```

---

## Performance Tips

### Speed Up Tests
```bash
# Use fewer workers (faster startup)
npx playwright test --workers=2

# Run specific file only
npx playwright test tests/homepage.acceptance.test.js

# Skip non-critical tests
npx playwright test --grep "AC1"
```

### Optimize Wait Times
- Tests already have 5-second waits built in
- Adjust in test file if needed
- Use `--headed` to debug slow pages

---

## Next Steps After Tests Pass

1. **Review Results**
   ```bash
   npm run test:report
   ```

2. **Commit Test Files**
   ```bash
   git add tests/
   git add playwright.config.js
   git commit -m "Add automated tests"
   ```

3. **Add to CI/CD**
   - Copy GitHub Actions example
   - Set up automatic test runs

4. **Extend Tests**
   - Add more scenarios
   - Test additional features
   - Integrate with your pipeline

---

## Useful Commands Reference

```bash
# Generate new tests
npm run generate-tests

# Run acceptance tests
npm run test-homepage

# Run with browser visible
npm run test-homepage:headed

# Debug with inspector
npm run test-homepage:debug

# View results
npm run test:report

# Run full ATF suite
npm run run-atf-tests

# Run specific test
npx playwright test --grep "AC1"

# Run specific browser
npx playwright test --project=chromium

# Update snapshots
npx playwright test --update-snapshots

# Show trace
npx playwright show-trace artifacts/test-results/trace.zip
```

---

## Still Have Questions?

### Check Documentation
- `docs/Module F - Scenario and Prompt Inputs/ATF_TEST_IMPLEMENTATION.md` - Technical details
- `docs/Module F - Scenario and Prompt Inputs/ATF_IMPLEMENTATION_REPORT.md` - Implementation overview
- `artifacts/test-analysis/analysis-report.json` - Test analysis

### Common Issues
- Port 3000 not available → Change in playwright.config.js
- Elements not found → Run with --headed to see HTML
- Tests timeout → Increase timeout in playwright.config.js

### External Resources
- [Playwright Docs](https://playwright.dev)
- [Playwright Debug Guide](https://playwright.dev/docs/debug)
- [Playwright Config](https://playwright.dev/docs/test-configuration)

---

**Ready to test? Run:** `npm run test-homepage`
