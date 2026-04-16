Create a custom project configuration using `createGenerationToolsForProject()` from `generation-tools-spec.js` to generate automated tests for navigation bar functionality, page redirection, and footer elements on the site at `http://localhost:3000/`. Include running analysis tools for site exploration to detect elements and content. Follow these steps and be specific about locators to avoid strict mode violation errors:

Define a project config with scenarios for:

- Navigate to: `http://localhost:3000/`
- Click on the "Navigation" or "Menu" link/button in the site bar (top navigation), using locators like `[data-testid="nav-menu"]` or `nav a:has-text("Menu")`
- Verify that the page redirects to a new section or page (e.g., check URL change or content update with `page.url()` or element visibility)
- Scroll to the footer and verify that footer links (e.g., "About", "Contact") are visible and clickable, using locators like `footer a:has-text("About")`
- Click on a footer link and verify redirection

Use `createAnalysisToolsForProject()` to include element detection and content extraction for the site exploration.
Execute the generation tools and analysis tools, then run the generated tests.
Log success or provide a failure message with details.