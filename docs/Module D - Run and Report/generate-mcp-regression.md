# generate-mcp-regration

This document describes the steps used by `lib/mcp/generate_mcp_regression.js` to generate MCP-based regression artifacts for a target URL.

## Prerequisites

- Node.js 18+
- Dependencies installed (`npm install`)
- MCP server available via stdio (default) or streamable HTTP (`--url`)

## Run

Stdio (spawns `cli.js`):
```
npm run generate-mcp-regression -- --base-url https://example.com/
```

HTTP MCP server:
```
node cli.js --port 3000
npm run generate-mcp-regression -- --url http://localhost:3000/mcp --base-url https://example.com/
```

## Steps Performed

1. Connect to MCP server (stdio spawn or `--url`).
2. List tools to discover which are available.
3. Navigate to the target URL.
4. Wait for text "Main navigation" (optional).
5. Capture an accessibility snapshot (`browser_snapshot`).
6. Fetch console messages (`browser_console_messages`).
7. Fetch network requests (`browser_network_requests`).
8. Take a screenshot (`browser_take_screenshot`).
9. Resize to mobile, then back to desktop (`browser_resize` twice).
10. Hover the first link/button from the snapshot (`browser_hover`, optional).
11. Click the same element, then navigate back/forward (`browser_click`, `browser_navigate_back`, `browser_navigate_forward`, optional).
12. Type "regression" into the first searchbox/textbox (`browser_type`, optional).
13. Press Escape (`browser_press_key`, optional).
14. Detect page elements (`detect_page_elements`, optional).
15. Analyze scenarios (`analyze_test_scenarios`, optional).
16. Generate a test file (`generate_test_automation`, optional).
17. Generate a test suite (`create_test_suite`, optional).
18. Generate visual tests (`generate_visual_tests`, optional).
19. Generate performance tests (`generate_performance_tests`, optional).
20. Generate accessibility tests (`generate_accessibility_tests`, optional).
21. Generate from manual steps if `test-generation` capability is enabled (`generate_test_from_manual_steps`, optional).
22. Analyze a sample failure if `test-generation` capability is enabled (`analyze_test_failure`, optional).
23. Execute tests if `--run-tests` is set and a test file was generated (`execute_tests`, optional).
24. Generate a report if `--results-path` is provided (`generate_test_report`, optional).
25. Close the browser (`browser_close`, optional).

## Outputs

- Generated tests in the `--output-dir` (default `./tests`)
- Visual tests in `./tests/visual/regression`
- Performance tests in `./tests/performance`
- Accessibility tests in `./tests/accessibility`
- Optional report in `./artifacts/test-report.html` when `--results-path` is provided
