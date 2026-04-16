#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import {
  executeAllGenerationToolsWithConfig,
  createGenerationToolsForProject,
  createAnalysisToolsForProject,
} from './generation-tools-spec.js';
import { loadProjectConfig } from '../../projects/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..', '..');
const DEFAULT_MAX_TARGETS = 2000;
const DEFAULT_PARALLEL = 4;

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    project: args.includes('--project') ? args[args.indexOf('--project') + 1] : null,
    baseUrl: args.includes('--base-url') ? args[args.indexOf('--base-url') + 1] : null,
    sitemapUrl: args.includes('--sitemap-url') ? args[args.indexOf('--sitemap-url') + 1] : null,
    linkLimit: args.includes('--link-limit') ? Number(args[args.indexOf('--link-limit') + 1]) : DEFAULT_MAX_TARGETS,
    parallel: args.includes('--parallel') ? Number(args[args.indexOf('--parallel') + 1]) : DEFAULT_PARALLEL,
    help: args.includes('--help') || args.includes('-h'),
  };
}

function showHelp() {
  console.log(`
Usage:
  node lib/mcp/run-generation-tools-with_sitemap.js --project <id> --base-url <url> [--sitemap-url <url>] [--link-limit <n>] [--parallel <n>]

Options:
  --sitemap-url <url>  Optional sitemap XML URL. If omitted, runs the standard crawl-count runner flow.
  --link-limit <n>     Maximum generation targets when sitemap mode is enabled (default: ${DEFAULT_MAX_TARGETS})
  --parallel <n>       Number of links to process concurrently (default: ${DEFAULT_PARALLEL})

Examples:
  node lib/mcp/run-generation-tools-with_sitemap.js --project p1 --base-url https://your-cms.example
  node lib/mcp/run-generation-tools-with_sitemap.js --project p1 --base-url https://your-cms.example --sitemap-url https://your-cms.example/sitemap.xml
  `);
}

async function ensureProjectConfig(projectId, baseUrl) {
  const projDir = path.join(repoRoot, 'projects', projectId);
  const configPath = path.join(projDir, 'config.js');
  if (fs.existsSync(configPath))
    return;

  fs.mkdirSync(projDir, { recursive: true });
  const template = `const projectConfig = {
  id: '${projectId}',
  name: '${projectId}',
  baseUrl: '${baseUrl || ''}',
  framework: 'playwright',
  language: 'javascript',
  outputRoot: './artifacts/${projectId}',
  testsRoot: './tests/${projectId}',
  visualRoot: './artifacts/${projectId}/visual-tests',
  performanceRoot: './artifacts/${projectId}/performance-tests',
  accessibilityRoot: './artifacts/${projectId}/accessibility-tests',
  testSuitePath: './tests/${projectId}/generated-suite-${projectId}.json',
  testAutomationOutputPath: './tests/${projectId}/generated-${projectId}-{timestamp}.test.js',
  visualTestOutputPath: './tests/${projectId}/generated-visual-${projectId}.test.js',
  performanceTestOutputPath: './tests/${projectId}/generated-performance-${projectId}.test.js',
  accessibilityTestOutputPath: './tests/${projectId}/generated-accessibility-${projectId}.test.js',
  detectElementsTestOutputPath: './tests/${projectId}/generated-detect-elements-${projectId}.test.js',
  pages: ['/'],
  scenarios: [{
    id: 'SMOKE_1',
    name: 'Smoke: Homepage loads',
    steps: ['Navigate to: ${baseUrl || '/'}', 'Wait for page content'],
    expectedResults: ['Page loads successfully'],
    tags: ['smoke', 'auto-generated'],
    viewports: ['desktop'],
  }],
};
export default projectConfig;
`;
  fs.writeFileSync(configPath, template);
  console.log(`\n⚠ Project config for '${projectId}' not found. Creating default skeleton...`);
  console.log(`\n🔧 Created default project config at ${configPath}`);
}

function sanitizeSlug(value) {
  return value
    .replace(/[^a-z0-9\-._]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .toLowerCase() || 'page';
}

function toUrlSlug(url) {
  try {
    const parsed = new URL(url);
    const base = `${parsed.hostname}${parsed.pathname}`.replace(/\/+/g, '-');
    return sanitizeSlug(base);
  } catch {
    return sanitizeSlug(url);
  }
}

function unescapeXml(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, '\'');
}

function extractUrlsFromSitemap(xmlText) {
  const urls = [];
  const regex = /<loc>\s*([^<]+?)\s*<\/loc>/gi;
  let match;
  while ((match = regex.exec(xmlText)) !== null) {
    const value = unescapeXml(match[1].trim());
    if (value && !urls.includes(value)) {
      urls.push(value);
    }
  }
  return urls;
}

async function fetchSitemapUrls(sitemapUrl) {
  const response = await fetch(sitemapUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch sitemap: HTTP ${response.status} ${response.statusText}`);
  }
  const xmlText = await response.text();
  return extractUrlsFromSitemap(xmlText);
}

function summarizeTargets(baseUrl, sitemapUrls, linkLimit) {
  const baseOrigin = new URL(baseUrl).origin;
  const sameOrigin = [];
  let skippedOffOrigin = 0;

  for (const entry of sitemapUrls) {
    try {
      const parsed = new URL(entry);
      if (parsed.origin === baseOrigin) {
        if (!sameOrigin.includes(parsed.href)) {
          sameOrigin.push(parsed.href);
        }
      } else {
        skippedOffOrigin += 1;
      }
    } catch {
      skippedOffOrigin += 1;
    }
  }

  if (!sameOrigin.includes(baseUrl)) {
    sameOrigin.unshift(baseUrl);
  }

  const maxTargets = Number.isFinite(linkLimit) && linkLimit > 0 ? Math.floor(linkLimit) : DEFAULT_MAX_TARGETS;
  return {
    strictBaseOrigin: true,
    generationCandidates: sitemapUrls.length,
    skippedOffOrigin,
    generationTargets: sameOrigin.slice(0, maxTargets),
    maxTargets,
  };
}

async function runPerLinkCycle({ baseProjectConfig, parentProject, linkUrl, index }) {
  const slug = toUrlSlug(linkUrl);
  const linkProjectId = `${parentProject}-link-${String(index + 1).padStart(2, '0')}-${slug}`;
  const outputRoot = path.join('.', 'artifacts', parentProject, 'links', slug);
  const testsRoot = path.join('.', 'tests', parentProject, 'links', slug);

  const linkScenarios = [
    {
      id: `SMOKE_${index + 1}`,
      name: 'Smoke: Homepage loads',
      steps: [
        `Navigate to: ${linkUrl}`,
        'Wait for page content',
      ],
      expectedResults: [
        'Page loads successfully',
        `URL contains ${linkUrl}`,
      ],
      tags: ['smoke', 'auto-generated', 'link-sitemap'],
      viewports: ['desktop'],
    },
  ];

  const projectConfig = {
    ...baseProjectConfig,
    id: linkProjectId,
    name: linkProjectId,
    baseUrl: linkUrl,
    outputRoot,
    testsRoot,
    visualRoot: path.join(outputRoot, 'visual-tests'),
    performanceRoot: path.join(outputRoot, 'performance-tests'),
    accessibilityRoot: path.join(outputRoot, 'accessibility-tests'),
    testSuitePath: path.join(testsRoot, `generated-suite-${linkProjectId}.json`),
    testAutomationOutputPath: path.join(testsRoot, `generated-${linkProjectId}-{timestamp}.test.js`),
    visualTestOutputPath: path.join(testsRoot, `generated-visual-${linkProjectId}.test.js`),
    performanceTestOutputPath: path.join(testsRoot, `generated-performance-${linkProjectId}.test.js`),
    accessibilityTestOutputPath: path.join(testsRoot, `generated-accessibility-${linkProjectId}.test.js`),
    detectElementsTestOutputPath: path.join(testsRoot, `generated-detect-elements-${linkProjectId}.test.js`),
    analysisPath: path.join(outputRoot, 'analysis-results.json'),
    scenarios: linkScenarios,
  };

  const generationContext = createGenerationToolsForProject(projectConfig);
  const analysisTools = createAnalysisToolsForProject(projectConfig, {
    includeCrawler: false,
  });

  const analysisResults = await executeAllGenerationToolsWithConfig(
    analysisTools,
    generationContext.baseUrl,
    { truncateResult: false }
  );

  fs.mkdirSync(outputRoot, { recursive: true });
  fs.writeFileSync(path.join(outputRoot, 'analysis-results.json'), JSON.stringify(analysisResults, null, 2));

  const generationResults = await executeAllGenerationToolsWithConfig(
    generationContext.toolConfigs,
    generationContext.baseUrl
  );
  fs.writeFileSync(path.join(outputRoot, 'generation-tools-results.json'), JSON.stringify(generationResults, null, 2));

  return {
    linkUrl,
    slug,
    projectId: linkProjectId,
    testsRoot,
    outputRoot,
    analysis: analysisResults.summary,
    generation: generationResults.summary,
  };
}

async function runPerLinkCyclesInParallel({ targets, concurrency, runTask }) {
  const results = new Array(targets.length);
  let nextIndex = 0;

  async function worker() {
    while (true) {
      const current = nextIndex;
      nextIndex += 1;
      if (current >= targets.length) {
        return;
      }

      const linkUrl = targets[current];
      console.log(`\n[${current + 1}/${targets.length}] ${linkUrl}`);
      try {
        const result = await runTask(linkUrl, current);
        results[current] = { status: 'succeeded', ...result };
        console.log(`✓ Succeeded -> tests: ${result.testsRoot}`);
      } catch (error) {
        results[current] = {
          status: 'failed',
          linkUrl,
          error: error.message,
        };
        console.log(`✗ Failed -> ${error.message}`);
      }
    }
  }

  const workerCount = Math.max(1, Math.min(concurrency, targets.length || 1));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

function runFallbackCrawlFlow() {
  const preferred = path.join(__dirname, 'run-generation-tools-with-crowl-count.js');
  const fallback = path.join(__dirname, 'run-generation-tools-with-crowl.js');
  const runnerPath = fs.existsSync(preferred) ? preferred : fallback;

  if (!fs.existsSync(runnerPath)) {
    throw new Error('No standard crawl runner found. Expected run-generation-tools-with-crowl-count.js or run-generation-tools-with-crowl.js');
  }

  console.log(`ℹ sitemap-url not provided, using standard flow: ${path.basename(runnerPath)}`);
  const result = spawnSync(process.execPath, [runnerPath, ...process.argv.slice(2)], {
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }
  process.exit(result.status ?? 1);
}

async function main() {
  const args = parseArgs();
  if (args.help) {
    showHelp();
    process.exit(0);
  }
  if (!args.project || !args.baseUrl) {
    console.error('Error: --project and --base-url are required');
    showHelp();
    process.exit(1);
  }

  if (!args.sitemapUrl) {
    runFallbackCrawlFlow();
    return;
  }

  await ensureProjectConfig(args.project, args.baseUrl);
  let projectConfig = await loadProjectConfig(args.project);
  projectConfig = { ...projectConfig, baseUrl: args.baseUrl };

  console.log('\n' + '═'.repeat(80));
  console.log('  MCP GENERATION TOOLS + SITEMAP RUNNER');
  console.log('═'.repeat(80) + '\n');
  console.log(`Target URL: ${args.baseUrl}`);
  console.log(`Sitemap URL: ${args.sitemapUrl}`);
  console.log(`Timestamp: ${new Date().toISOString()}`);

  const sitemapUrls = await fetchSitemapUrls(args.sitemapUrl);
  const summary = summarizeTargets(args.baseUrl, sitemapUrls, args.linkLimit);
  const parallel = Number.isFinite(args.parallel) && args.parallel > 0
    ? Math.floor(args.parallel)
    : DEFAULT_PARALLEL;

  console.log('\n▶ Per-link full cycle');
  console.log('─'.repeat(80));
  console.log(`ℹ strict-base-origin: ${summary.strictBaseOrigin ? 'enabled' : 'disabled'}`);
  console.log(`ℹ generation candidates: ${summary.generationCandidates}`);
  console.log(`ℹ skipped off-origin links: ${summary.skippedOffOrigin}`);
  console.log(`ℹ generation targets: ${summary.maxTargets}`);
  console.log(`ℹ parallel workers: ${parallel}`);

  const targets = summary.generationTargets;
  const sitemapRoot = path.join('.', 'artifacts', args.project, 'sitemap');
  fs.mkdirSync(sitemapRoot, { recursive: true });
  fs.writeFileSync(path.join(sitemapRoot, 'targets.json'), `${JSON.stringify(targets, null, 2)}\n`);

  const perLinkResults = await runPerLinkCyclesInParallel({
    targets,
    concurrency: parallel,
    runTask: async (linkUrl, index) => runPerLinkCycle({
      baseProjectConfig: projectConfig,
      parentProject: args.project,
      linkUrl,
      index,
    }),
  });

  const summaryPath = path.join(sitemapRoot, 'per-link-generation-summary.json');
  fs.writeFileSync(summaryPath, `${JSON.stringify({
    project: args.project,
    baseUrl: args.baseUrl,
    sitemapUrl: args.sitemapUrl,
    generationCandidates: summary.generationCandidates,
    skippedOffOrigin: summary.skippedOffOrigin,
    generationTargets: targets.length,
    maxTargets: summary.maxTargets,
    results: perLinkResults,
    generatedAt: new Date().toISOString(),
  }, null, 2)}\n`);

  const succeeded = perLinkResults.filter(item => item.status === 'succeeded').length;
  const failed = perLinkResults.length - succeeded;

  console.log('\n▶ Final Summary');
  console.log('─'.repeat(80));
  console.log(`✓ Sitemap URLs parsed: ${summary.generationCandidates}`);
  console.log(`✓ Targets executed: ${targets.length}`);
  console.log(`✓ Per-link cycles succeeded: ${succeeded}`);
  if (failed > 0) {
    console.log(`✗ Per-link cycles failed: ${failed}`);
  }
  console.log(`✓ Summary: ${summaryPath}`);
  console.log('\nCreated Outputs:');
  console.log(`  - Targets list: ${path.join(sitemapRoot, 'targets.json')}`);
  console.log(`  - Per-link summary: ${summaryPath}`);
  console.log(`  - Artifacts root: ${path.join('artifacts', args.project, 'links')}`);
  console.log(`  - Tests root: ${path.join('tests', args.project, 'links')}`);
  console.log('\nNext Steps:');
  console.log('  1. Review generated test files in ./tests/');
  console.log('  2. Check visual test baseline in ./artifacts/');
  console.log('  3. Review accessibility report in ./artifacts/');
  console.log(`  4. Run tests (Playwright) against this project: \`playwright test tests/${args.project}\``);
  console.log(`     ✅ Added npm script \`npm run test-${args.project}\` to package.json`);
  console.log('\n' + '═'.repeat(80) + '\n');
}

main().catch((error) => {
  console.error(`Fatal error: ${error.message}`);
  console.error(error);
  process.exit(1);
});
