# MCP Analysis + Crawler

This document describes the crawler features integrated into the MCP analysis tool `analyze_test_scenarios`.

## Overview

The analysis tool can optionally:
- Extract website content and save it as Markdown
- Map website structure and links
- Process multiple URLs in a batch
- Write output to a configurable directory

Crawler output is returned under `analysis.crawl` and files are written to disk.

## Inputs (added to analyze_test_scenarios)

- `urls` (optional): Array of URLs to crawl in batch. If omitted, uses `url`.
- `enableCrawl` (default: false): Enables crawler execution.
- `extractContent` (default: true): Save page content to Markdown files.
- `mapLinks` (default: true): Build link maps (internal/external).
- `outputDir` (optional): Output directory for Markdown files.
- `maxConcurrentRequests` (default: 5): Maximum parallel crawl requests.
- `requestTimeout` (default: 30000): Timeout per page in milliseconds.

## Environment Variables

- `OUTPUT_PATH`: Default output directory when `outputDir` is not provided.

## Output

Crawled content is saved as Markdown files, one per URL. The analysis result includes a summary:

```json
{
  "crawl": {
    "outputDir": "./artifacts/webcrawl",
    "total": 2,
    "results": [
      {
        "url": "https://example.com",
        "title": "Example Domain",
        "savedPath": ".../example-com.md",
        "linkCount": 1,
        "links": {
          "internal": [],
          "external": [
            { "text": "More information...", "href": "https://www.iana.org/domains/example" }
          ]
        }
      }
    ]
  }
}
```

## Example

```bash
mcp call analyze_test_scenarios \
  --url "https://example.com" \
  --urls '["https://example.com","https://example.com/about"]' \
  --scenarios '["Smoke test"]' \
  --enableCrawl true \
  --outputDir "./artifacts/webcrawl"
```

## Run Command (repo root)

```bashnode lib/mcp/run-analysis-tools.js --project <project-id> --tool analyze_test_scenarios --base-url <url>

```

## Notes

- Crawler runs in headless Playwright.
- If `enableCrawl` is false, crawler output is omitted.
