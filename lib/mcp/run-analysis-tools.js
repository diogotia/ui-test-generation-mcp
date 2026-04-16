#!/usr/bin/env node

/**
 * MCP Analysis Tools Runner
 * Runs analysis tools for a project configuration.
 *
 * Usage:
 *   node lib/mcp/run-analysis-tools.js --project p1
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  executeAllGenerationToolsWithConfig,
  createAnalysisToolsForProject,
} from './generation-tools-spec.js';
import { loadProjectConfig } from '../../projects/index.js';
import { handlers } from './test-automation-handler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    project: args.includes('--project') ? args[args.indexOf('--project') + 1] : null,
    baseUrl: args.includes('--base-url') ? args[args.indexOf('--base-url') + 1] : null,
    tool: args.includes('--tool') ? args[args.indexOf('--tool') + 1] : null,
    includeCrawler: args.includes('--include-crawler'),
    generateTestsFromCrawl: args.includes('--generate-tests-from-crawl'),
    crawlTestsOutput: args.includes('--crawl-tests-output') ? args[args.indexOf('--crawl-tests-output') + 1] : null,
    help: args.includes('--help') || args.includes('-h'),
  };
}

function showHelp() {
  console.log(`
Usage: node lib/mcp/run-analysis-tools.js --project <id> [--base-url <url>] [--tool <name>]

Options:
  --project <id>     Use a project config from ./projects/<id>/config.js
  --base-url <url>   Override base URL from project config
  --tool <name>      Run a specific analysis tool
  --include-crawler  Include crawler tools (extract_content, scan_linked_content, create_index)
  --generate-tests-from-crawl  Generate per-URL tests from crawl results
  --crawl-tests-output <dir>   Output directory for per-URL tests
  --help, -h         Show this help message

Examples:
  node lib/mcp/run-analysis-tools.js --project p1
  node lib/mcp/run-analysis-tools.js --project p1 --base-url https://example.com
  node lib/mcp/run-analysis-tools.js --project p1 --tool analyze_test_scenarios
  node lib/mcp/run-analysis-tools.js --project p1 --tool detect_page_elements
  node lib/mcp/run-analysis-tools.js --project p1 --include-crawler
  node lib/mcp/run-analysis-tools.js --project p1 --include-crawler --generate-tests-from-crawl
`.trim());
}

function sanitizeFilename(value) {
  return value
    .replace(/[^a-z0-9\-._]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .toLowerCase() || 'page';
}

function extractPagesFromContentMap(contentMap) {
  if (!contentMap) {
    return [];
  }
  if (Array.isArray(contentMap.pages)) {
    return contentMap.pages;
  }
  if (Array.isArray(contentMap.results)) {
    return contentMap.results;
  }
  if (Array.isArray(contentMap.roots)) {
    const pages = [];
    for (const root of contentMap.roots) {
      if (root.root) {
        pages.push(root.root);
      }
      if (Array.isArray(root.linked)) {
        pages.push(...root.linked);
      }
    }
    return pages;
  }
  return [];
}

function parseIndexMarkdown(markdown) {
  if (!markdown) {
    return [];
  }
  const matches = [];
  const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(markdown)) !== null) {
    matches.push({
      title: match[1],
      url: match[2],
    });
  }
  return matches;
}

function createScenarioForPage(page, index) {
  const title = page.title || page.url || `Page ${index + 1}`;
  return {
    id: `CRAWL-${index + 1}`,
    name: `Smoke: ${title}`,
    steps: [
      `Navigate to ${page.url}`,
      'Wait for primary content to load',
      'Verify primary content is visible',
    ],
    expectedResults: [
      'Page loads successfully',
      title ? `Title contains "${title}"` : 'Primary content is visible',
    ],
    viewports: ['desktop'],
    tags: ['crawl', 'smoke'],
  };
}

async function generateTestsFromCrawlResults({ results, projectConfig, outputRoot, outputDir }) {
  const scanTool = results.tools.find(tool => tool.name === 'scan_linked_content');
  let contentMap = null;
  if (scanTool?.result) {
    try {
      contentMap = JSON.parse(scanTool.result);
    } catch (error) {
      contentMap = null;
    }
  }

  const contentMapPath = path.join(outputRoot, 'linked-content.json');
  if (!contentMap && fs.existsSync(contentMapPath)) {
    try {
      contentMap = JSON.parse(fs.readFileSync(contentMapPath, 'utf8'));
    } catch (error) {
      contentMap = null;
    }
  }

  let pages = extractPagesFromContentMap(contentMap);
  if (pages.length === 0) {
    const indexPath = path.join(outputRoot, 'crawl-index.md');
    if (fs.existsSync(indexPath)) {
      const markdown = fs.readFileSync(indexPath, 'utf8');
      pages = parseIndexMarkdown(markdown).map(entry => ({
        url: entry.url,
        title: entry.title,
      }));
    }
  }

  if (pages.length === 0) {
    throw new Error('No crawl pages found to generate tests');
  }

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const usedNames = new Set();
  const outputs = [];
  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i];
    if (!page?.url) {
      continue;
    }
    const scenario = createScenarioForPage(page, i);
    const slugBase = sanitizeFilename(page.title || page.url);
    let slug = slugBase;
    let suffix = 1;
    while (usedNames.has(slug)) {
      slug = `${slugBase}-${suffix}`;
      suffix += 1;
    }
    usedNames.add(slug);
    const outputPath = path.join(outputDir, `${slug}.test.js`);
    const result = await handlers['generate_test_automation']({
      scenarios: [scenario],
      framework: projectConfig.framework || 'playwright',
      language: projectConfig.language || 'javascript',
      baseUrl: page.url,
      outputFormat: 'file',
      outputPath,
    });
    outputs.push({ url: page.url, outputPath, status: result.isError ? 'failed' : 'succeeded' });
  }

  return outputs;
}

async function main() {
  const args = parseArgs();
  if (args.help) {
    showHelp();
    process.exit(0);
  }

  if (!args.project) {
    console.error('Error: --project <id> is required');
    showHelp();
    process.exit(1);
  }

  let projectConfig = await loadProjectConfig(args.project);
  if (args.baseUrl) {
    projectConfig = { ...projectConfig, baseUrl: args.baseUrl };
  }

  const crawlerToolNames = new Set(['extract_content', 'scan_linked_content', 'create_index']);
  const includeCrawler = args.includeCrawler || (args.tool && crawlerToolNames.has(args.tool));
  const analysisTools = createAnalysisToolsForProject(projectConfig, { includeCrawler });
  const toolsToRun = args.tool
    ? analysisTools.filter(tool => tool.name === args.tool)
    : analysisTools;
  if (args.tool && toolsToRun.length === 0) {
    console.error(`Error: Tool not found: ${args.tool}`);
    console.error(`Available: ${analysisTools.map(tool => tool.name).join(', ')}`);
    process.exit(1);
  }
  const baseUrl = projectConfig.baseUrl;

  console.log(`Running analysis tools for project: ${projectConfig.id}`);
  console.log(`Target URL: ${baseUrl}`);
  console.log(`Tools: ${toolsToRun.map(tool => tool.name).join(', ')}`);

  const results = await executeAllGenerationToolsWithConfig(toolsToRun, baseUrl, {
    truncateResult: false,
  });

  const outputRoot = projectConfig.outputRoot || path.join('.', 'artifacts', projectConfig.id);
  const outputPath = path.join(outputRoot, 'analysis-results.json');
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  console.log(`Analysis results saved to: ${outputPath}`);

  if (args.generateTestsFromCrawl) {
    const crawlTestsOutput = args.crawlTestsOutput
      || projectConfig.crawlTestsOutputDir
      || path.join('.', 'tests', projectConfig.id || 'default', 'crawl');
    const generated = await generateTestsFromCrawlResults({
      results,
      projectConfig,
      outputRoot,
      outputDir: crawlTestsOutput,
    });
    console.log(`Generated ${generated.length} crawl tests in: ${crawlTestsOutput}`);
  }
}

main().catch((error) => {
  console.error(`Fatal error: ${error.message}`);
  console.error(error);
  process.exit(1);
});
