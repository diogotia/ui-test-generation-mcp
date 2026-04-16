#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import {
  executeAllGenerationToolsWithConfig,
  createGenerationToolsForProject,
  createAnalysisToolsForProject,
} from './generation-tools-spec.js';
import { handlers } from './test-automation-handler.js';
import { loadProjectConfig } from '../../projects/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..', '..');

function parseArgs() {
  const args = process.argv.slice(2);
  const readRaw = (name, fallback = null) => {
    const idx = args.indexOf(name);
    return idx >= 0 ? args[idx + 1] : fallback;
  };
  const readString = (name, fallback = null) => readRaw(name, fallback);
  const readNumber = (name, fallback, { min = null } = {}) => {
    const raw = readRaw(name, null);
    if (raw == null) return fallback;
    const num = Number(raw);
    if (!Number.isFinite(num)) return fallback;
    if (min != null) return Math.max(min, num);
    return num;
  };
  const readBool = (name, fallback) => {
    const raw = readRaw(name, null);
    if (raw == null) return fallback;
    const v = String(raw).trim().toLowerCase();
    if (['1', 'true', 'yes', 'y', 'on'].includes(v)) return true;
    if (['0', 'false', 'no', 'n', 'off'].includes(v)) return false;
    // Invalid boolean argument: keep fallback to avoid accidental behavior.
    return fallback;
  };

  return {
    project: readString('--project', null),
    baseUrl: readString('--base-url', null),
    linkLimit: readNumber('--link-limit', 5000, { min: 1 }),
    crawlDepth: readNumber('--crawl-depth', 5, { min: 1 }),
    htmlOnly: readBool('--html-only', false),
    sitemap: readBool('--sitemap', false),
    sitemapUrl: readString('--sitemap-url', null),
    sitemapLimit: readNumber('--sitemap-limit', null, { min: 1 }),
    runLimit: readNumber('--run-limit', 2000, { min: 1 }),
    interactiveDiscovery: readBool('--interactive-discovery', true),
    maxInteractiveClicks: readNumber('--max-interactive-clicks', 120, { min: 1 }),
    sameOrigin: readBool('--same-origin', false),
    fanoutCrawl: readBool('--fanout-crawl', true),
    fanoutSeedLimit: readNumber('--fanout-seed-limit', 500, { min: 1 }),
    fanoutLinkLimit: readNumber('--fanout-link-limit', 500, { min: 1 }),
    fanoutDepth: readNumber('--fanout-depth', 3, { min: 1 }),
    antiBotRetries: readNumber('--anti-bot-retries', 6, { min: 0 }),
    fanoutConcurrency: readNumber('--fanout-concurrency', 6, { min: 1 }),
    scanConcurrency: readNumber('--scan-concurrency', 12, { min: 1 }),
    fanoutLogEvery: readNumber('--fanout-log-every', 1, { min: 1 }),
    strictBaseOrigin: readBool('--strict-base-origin', true),
    reuseFanoutCache: readBool('--reuse-fanout-cache', true),
    help: args.includes('--help') || args.includes('-h'),
  };
}

function showHelp() {
  console.log(`
Usage: node lib/mcp/run-generation-tools-with-crowl.js --project <id> --base-url <url> [--link-limit <n>]

Options:
  --link-limit <n>   Maximum linked pages to crawl per root (default: 5000)
  --crawl-depth <n>  Link traversal depth from root (default: 5)
  --html-only <0|1>  Skip non-HTML assets such as PDFs/images (default: 0)
  --sitemap <0|1>    Merge URLs discovered from sitemap.xml (default: 0)
  --sitemap-url <u>  Override sitemap URL (default: <base-url>/sitemap.xml)
  --sitemap-limit <n> Maximum sitemap URLs to include (default: --link-limit)
  --run-limit <n>    Limit number of links for per-link generation (default: 2000)
  --interactive-discovery <0|1> Try menu/accordion/button expansion before collecting links (default: 1)
  --max-interactive-clicks <n> Max expansion clicks per page during crawl (default: 120)
  --same-origin <0|1> Keep only same-origin links (default: 0)
  --fanout-crawl <0|1> Run additional crawl per discovered link seed (default: 1)
  --fanout-seed-limit <n> Max number of discovered URLs used as fanout seeds (default: 500)
  --fanout-link-limit <n> Max links per fanout seed crawl (default: 500)
  --fanout-depth <n> Depth for each fanout seed crawl (default: 3)
  --fanout-concurrency <n> Number of fanout seeds processed in parallel (default: 6)
  --scan-concurrency <n> URL crawl concurrency inside scan_linked_content (default: 12)
  --fanout-log-every <n> Print detailed fanout line every N seeds (default: 1)
  --strict-base-origin <0|1> Skip generation for links outside base URL origin (default: 1)
  --reuse-fanout-cache <0|1> Reuse per-seed cached fanout scan results if present (default: 1)
  --anti-bot-retries <n> Reload retries when anti-bot/challenge page is detected (default: 6)

Flow:
  1) Crawl links (scan_linked_content) + save crawl snapshots/report
  2) Run full generation cycle for each discovered link
  3) Save per-link analysis and generation outputs in dedicated directories
  `);
}

async function ensureProjectConfig(projectId, baseUrl) {
  const projDir = path.join(repoRoot, 'projects', projectId);
  const configPath = path.join(projDir, 'config.js');
  if (fs.existsSync(configPath)) return;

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
    const digest = createHash('sha1').update(url).digest('hex').slice(0, 8);
    return `${sanitizeSlug(base)}-${digest}`;
  } catch {
    const digest = createHash('sha1').update(String(url)).digest('hex').slice(0, 8);
    return `${sanitizeSlug(url)}-${digest}`;
  }
}

function extractCrawledUrls(contentMap) {
  const urls = [];
  const add = (url) => {
    if (url && !urls.includes(url)) urls.push(url);
  };
  if (Array.isArray(contentMap?.pages)) {
    contentMap.pages.forEach(page => add(page?.url));
  } else if (Array.isArray(contentMap?.roots)) {
    for (const root of contentMap.roots) {
      add(root?.root?.url);
      if (Array.isArray(root?.linked)) {
        root.linked.forEach(page => add(page?.url));
      }
    }
  }
  return urls;
}

function countBlockedPages(contentMap) {
  const pages = Array.isArray(contentMap?.pages) ? contentMap.pages : [];
  return pages.filter(page => page?.blocked === true).length;
}

async function scanOneSeed(url, options) {
  if (options.cachePath && options.reuseCache && fs.existsSync(options.cachePath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(options.cachePath, 'utf8'));
      const urls = Array.isArray(cached.urls) ? cached.urls : [];
      return { urls, error: null, cached: true };
    } catch (error) {
      // ignore and proceed with fresh scan
    }
  }

  const response = await handlers.scan_linked_content({
    url,
    outputDir: options.outputDir,
    extractContent: true,
    mapLinks: true,
    maxLinkedPages: options.maxLinkedPages,
    sameOriginOnly: options.sameOriginOnly,
    maxDepth: options.maxDepth,
    htmlOnly: options.htmlOnly,
    interactiveDiscovery: options.interactiveDiscovery,
    maxInteractiveClicks: options.maxInteractiveClicks,
    antiBotRetries: options.antiBotRetries,
    maxConcurrentRequests: options.scanConcurrency,
  });
  if (response.isError) {
    return { urls: [], error: response.content?.[0]?.text || 'scan_linked_content error' };
  }
  try {
    const contentMap = JSON.parse(response.content?.[0]?.text || '{}');
    const urls = extractCrawledUrls(contentMap);
    if (options.cachePath) {
      fs.writeFileSync(options.cachePath, `${JSON.stringify({ url, urls, generatedAt: new Date().toISOString() }, null, 2)}\n`);
    }
    return { urls, error: null, cached: false };
  } catch (error) {
    return { urls: [], error: error.message };
  }
}

function buildCrawlReport({ project, baseUrl, crawlRoot, links, contentMapPath, listPath }) {
  const lines = [
    '# Crawl + Snapshot + Report',
    '',
    `Project: ${project}`,
    `Base URL: ${baseUrl}`,
    `Generated At: ${new Date().toISOString()}`,
    '',
    '## Outputs',
    `- Crawl root: ${crawlRoot}`,
    `- Content map: ${contentMapPath}`,
    `- URL list: ${listPath}`,
    '',
    `## Discovered links (${links.length})`,
    ...(links.length ? links.map(link => `- ${link}`) : ['- (none)']),
    ''
  ];
  return lines.join('\n');
}

async function runWithProgress(label, task) {
  const startedAt = Date.now();
  process.stdout.write(`⏳ ${label} started...\n`);
  const timer = setInterval(() => {
    const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
    process.stdout.write(`⏳ ${label} running... ${elapsedSec}s elapsed\n`);
  }, 10000);

  try {
    const result = await task();
    const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
    process.stdout.write(`✅ ${label} completed in ${elapsedSec}s\n`);
    return result;
  } finally {
    clearInterval(timer);
  }
}

function normalizeUrlForSet(value) {
  try {
    const parsed = new URL(value);
    parsed.hash = '';
    parsed.pathname = parsed.pathname.replace(/\/+/g, '/');
    if (parsed.pathname !== '/' && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    return parsed.toString();
  } catch (error) {
    return value;
  }
}

function parseUrlSafe(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function isSameOrigin(url, baseUrl) {
  const a = parseUrlSafe(url);
  const b = parseUrlSafe(baseUrl);
  if (!a || !b) return false;
  return a.origin === b.origin;
}

function withBaseCredentials(url, baseUrl) {
  const target = parseUrlSafe(url);
  const base = parseUrlSafe(baseUrl);
  if (!target || !base) return url;
  if (target.origin !== base.origin) return url;
  if ((target.username || target.password) || (!base.username && !base.password)) return url;
  target.username = base.username;
  target.password = base.password;
  return target.toString();
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }
  return await response.text();
}

async function discoverSitemapUrls({ sitemapUrl, sameOriginBaseUrl, limit, sameOriginOnly = true }) {
  const rootOrigin = new URL(sameOriginBaseUrl).origin;
  const visitedSitemaps = new Set();
  const urlSet = new Set();

  async function walk(currentSitemapUrl) {
    if (visitedSitemaps.has(currentSitemapUrl)) return;
    visitedSitemaps.add(currentSitemapUrl);
    if (urlSet.size >= limit) return;

    let xml = '';
    try {
      xml = await fetchText(currentSitemapUrl);
    } catch (error) {
      return;
    }

    const locMatches = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/gi)).map(match => match[1].trim());
    const isIndex = /<sitemapindex[\s>]/i.test(xml);

    if (isIndex) {
      for (const nested of locMatches) {
        if (urlSet.size >= limit) break;
        await walk(nested);
      }
      return;
    }

    for (const candidate of locMatches) {
      if (urlSet.size >= limit) break;
      try {
        const normalized = normalizeUrlForSet(candidate);
        if (sameOriginOnly && new URL(normalized).origin !== rootOrigin) continue;
        urlSet.add(normalized);
      } catch (error) {
        // ignore invalid URLs
      }
    }
  }

  await walk(sitemapUrl);
  return Array.from(urlSet);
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
      tags: ['smoke', 'auto-generated', 'link-crawl'],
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
    includeCrawler: projectConfig.includeCrawler === true,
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

  await ensureProjectConfig(args.project, args.baseUrl);
  let projectConfig = await loadProjectConfig(args.project);
  projectConfig = { ...projectConfig, baseUrl: args.baseUrl };

  console.log('\n' + '═'.repeat(80));
  console.log('  MCP GENERATION TOOLS + CROWL RUNNER');
  console.log('═'.repeat(80) + '\n');
  console.log(`Target URL: ${args.baseUrl}`);
  console.log(`Timestamp: ${new Date().toISOString()}`);

  const crawlRoot = path.join('.', 'artifacts', args.project, 'crawl');
  const crawlSnapshotsDir = path.join(crawlRoot, 'snapshots');
  const contentMapPath = path.join(crawlRoot, 'linked-content.json');
  const linkListPath = path.join(crawlRoot, 'links.json');
  const crawlReportPath = path.join(crawlRoot, 'crawl-suite-report.md');
  const sitemapListPath = path.join(crawlRoot, 'sitemap-links.json');
  fs.mkdirSync(crawlSnapshotsDir, { recursive: true });

  console.log('\n▶ Crawl: scan_linked_content');
  console.log('─'.repeat(80));
  const crawlResponse = await runWithProgress('scan_linked_content', async () => {
    return await handlers.scan_linked_content({
      url: args.baseUrl,
      outputDir: crawlSnapshotsDir,
      outputPath: contentMapPath,
      extractContent: true,
      mapLinks: true,
      maxLinkedPages: Number.isFinite(args.linkLimit) ? args.linkLimit : 100,
      sameOriginOnly: args.sameOrigin,
      maxDepth: args.crawlDepth,
      htmlOnly: args.htmlOnly,
      interactiveDiscovery: args.interactiveDiscovery,
      maxInteractiveClicks: args.maxInteractiveClicks,
      antiBotRetries: args.antiBotRetries,
      maxConcurrentRequests: args.scanConcurrency,
    });
  });

  if (crawlResponse.isError) {
    throw new Error(crawlResponse.content?.[0]?.text || 'Crawl failed');
  }

  const rawCrawlText = crawlResponse.content?.[0]?.text || '{}';
  const contentMap = JSON.parse(rawCrawlText);
  const crawledUrls = extractCrawledUrls(contentMap);
  const blockedPagesCount = countBlockedPages(contentMap);
  if (!crawledUrls.includes(args.baseUrl)) {
    crawledUrls.unshift(args.baseUrl);
  }

  let sitemapUrls = [];
  if (args.sitemap) {
    const fallbackSitemapUrl = new URL('/sitemap.xml', args.baseUrl).toString();
    const sitemapUrl = args.sitemapUrl || fallbackSitemapUrl;
    const sitemapLimit = args.sitemapLimit || (Number.isFinite(args.linkLimit) ? args.linkLimit : 100);
    console.log('\n▶ Crawl: sitemap discovery');
    console.log('─'.repeat(80));
    sitemapUrls = await discoverSitemapUrls({
      sitemapUrl,
      sameOriginBaseUrl: args.baseUrl,
      limit: sitemapLimit,
      sameOriginOnly: args.sameOrigin,
    });
    fs.writeFileSync(sitemapListPath, `${JSON.stringify(sitemapUrls, null, 2)}\n`);
    console.log(`✓ Sitemap URLs found: ${sitemapUrls.length}`);
    console.log(`✓ Sitemap list: ${sitemapListPath}`);
  }

  const merged = [];
  const seen = new Set();
  for (const url of [...crawledUrls, ...sitemapUrls]) {
    const normalized = normalizeUrlForSet(url);
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    merged.push(url);
  }

  let fanoutAdded = 0;
  if (args.fanoutCrawl) {
    console.log('\n▶ Crawl: fanout per discovered link');
    console.log('─'.repeat(80));
    const seeds = merged.slice(0, args.fanoutSeedLimit);
    const seedQueue = [...seeds];
    const queuedSeeds = new Set(seeds.map(url => normalizeUrlForSet(url)));
    let processedSeeds = 0;
    console.log(`ℹ fanout seeds (initial): ${seeds.length}`);
    console.log(`ℹ fanout seed limit: ${args.fanoutSeedLimit}`);
    console.log(`ℹ fanout link limit per seed: ${args.fanoutLinkLimit}`);
    console.log(`ℹ fanout concurrency: ${args.fanoutConcurrency}, scan concurrency: ${args.scanConcurrency}`);
    const fanoutOutputDir = path.join(crawlSnapshotsDir, 'fanout');
    fs.mkdirSync(fanoutOutputDir, { recursive: true });
    while (seedQueue.length && processedSeeds < args.fanoutSeedLimit) {
      const remaining = args.fanoutSeedLimit - processedSeeds;
      const batchSize = Math.min(args.fanoutConcurrency, remaining, seedQueue.length);
      const batch = [];
      for (let i = 0; i < batchSize; i += 1) {
        const seed = seedQueue.shift();
        batch.push(seed);
      }

      const startedFrom = processedSeeds + 1;
      processedSeeds += batch.length;
      const batchResults = await Promise.all(batch.map(async (seed) => {
        const seedSlug = toUrlSlug(seed);
        const seedDir = path.join(fanoutOutputDir, seedSlug);
        fs.mkdirSync(seedDir, { recursive: true });
        const cachePath = path.join(seedDir, 'linked-content.json');
        const result = await scanOneSeed(seed, {
          outputDir: seedDir,
          maxLinkedPages: args.fanoutLinkLimit,
          sameOriginOnly: args.sameOrigin,
          maxDepth: args.fanoutDepth,
          htmlOnly: args.htmlOnly,
          interactiveDiscovery: args.interactiveDiscovery,
          maxInteractiveClicks: args.maxInteractiveClicks,
          antiBotRetries: args.antiBotRetries,
          scanConcurrency: args.scanConcurrency,
          cachePath,
          reuseCache: args.reuseFanoutCache,
        });
        return { seed, result };
      }));

      for (let i = 0; i < batchResults.length; i += 1) {
        const absoluteIndex = startedFrom + i;
        const { seed, result } = batchResults[i];
        if (result.error) {
          const progressPct = Math.floor((absoluteIndex / args.fanoutSeedLimit) * 100);
          console.log(`⚠ fanout seed failed [${absoluteIndex}/${args.fanoutSeedLimit}] (${progressPct}%) ${seed}: ${result.error}`);
          continue;
        }
        let seedAdded = 0;
        for (const url of result.urls) {
          const normalized = normalizeUrlForSet(url);
          if (seen.has(normalized)) continue;
          seen.add(normalized);
          merged.push(url);
          seedAdded += 1;
          if (queuedSeeds.size < args.fanoutSeedLimit && !queuedSeeds.has(normalized)) {
            seedQueue.push(url);
            queuedSeeds.add(normalized);
          }
        }
        fanoutAdded += seedAdded;
        const cacheMarker = result.cached ? ' (cache)' : '';
        const progressPct = Math.floor((absoluteIndex / args.fanoutSeedLimit) * 100);
        if (args.fanoutLogEvery === 1 || absoluteIndex % args.fanoutLogEvery === 0 || absoluteIndex === args.fanoutSeedLimit) {
          console.log(
            `✓ fanout [${absoluteIndex}/${args.fanoutSeedLimit}] (${progressPct}%) +${seedAdded} new URLs${cacheMarker} | total new: ${fanoutAdded} | merged: ${merged.length} | queue: ${seedQueue.length}`
          );
        }
      }

      const batchProgressPct = Math.floor((processedSeeds / args.fanoutSeedLimit) * 100);
      console.log(
        `ℹ fanout batch done: processed ${processedSeeds}/${args.fanoutSeedLimit} (${batchProgressPct}%), discovered total new ${fanoutAdded}, merged total ${merged.length}`
      );
    }
    console.log(`ℹ fanout seeds processed: ${processedSeeds}`);
    console.log(`✓ fanout new URLs total: ${fanoutAdded}`);
  }

  fs.mkdirSync(crawlRoot, { recursive: true });
  fs.writeFileSync(linkListPath, `${JSON.stringify(merged, null, 2)}\n`);
  fs.writeFileSync(
    crawlReportPath,
    buildCrawlReport({
      project: args.project,
      baseUrl: args.baseUrl,
      crawlRoot,
      links: merged,
      contentMapPath,
      listPath: linkListPath,
    })
  );
  console.log(`✓ Crawl links found: ${crawledUrls.length}`);
  console.log(`ℹ Blocked pages detected: ${blockedPagesCount}`);
  console.log(`✓ Merged links total: ${merged.length}`);
  if (sitemapUrls.length) {
    console.log(`✓ Merged links after sitemap: ${merged.length}`);
  }
  console.log(`✓ Crawl snapshots dir: ${crawlSnapshotsDir}`);
  console.log(`✓ Crawl report: ${crawlReportPath}`);

  console.log('\n▶ Per-link full cycle');
  console.log('─'.repeat(80));
  const perLinkResults = [];
  const mergedWithAuth = merged.map(url => withBaseCredentials(url, args.baseUrl));
  const sameOriginTargets = mergedWithAuth.filter(url => isSameOrigin(url, args.baseUrl));
  const offOriginCount = Math.max(0, mergedWithAuth.length - sameOriginTargets.length);
  const candidateTargets = args.strictBaseOrigin ? sameOriginTargets : mergedWithAuth;
  const runTargets = args.runLimit ? candidateTargets.slice(0, args.runLimit) : candidateTargets;
  console.log(`ℹ strict-base-origin: ${args.strictBaseOrigin ? 'enabled' : 'disabled'}`);
  console.log(`ℹ generation candidates: ${candidateTargets.length}`);
  if (args.strictBaseOrigin) {
    console.log(`ℹ skipped off-origin links: ${offOriginCount}`);
  }
  console.log(`ℹ generation targets: ${runTargets.length}`);
  if (args.runLimit) {
    console.log(`ℹ run-limit enabled: processing first ${runTargets.length} of ${candidateTargets.length} generation candidates`);
  }
  for (let i = 0; i < runTargets.length; i += 1) {
    const linkUrl = runTargets[i];
    console.log(`\n[${i + 1}/${runTargets.length}] ${linkUrl}`);
    try {
      const result = await runPerLinkCycle({
        baseProjectConfig: projectConfig,
        parentProject: args.project,
        linkUrl,
        index: i,
      });
      perLinkResults.push({ status: 'succeeded', ...result });
      console.log(`✓ Succeeded -> tests: ${result.testsRoot}`);
    } catch (error) {
      perLinkResults.push({
        status: 'failed',
        linkUrl,
        error: error.message,
      });
      console.log(`✗ Failed -> ${error.message}`);
    }
  }

  const summaryPath = path.join(crawlRoot, 'per-link-generation-summary.json');
  fs.writeFileSync(summaryPath, `${JSON.stringify({
    project: args.project,
    baseUrl: args.baseUrl,
    crawledUrlsCount: crawledUrls.length,
    blockedPagesCount,
    sitemapUrlsCount: sitemapUrls.length,
    mergedUrlsCount: merged.length,
    fanoutAddedCount: fanoutAdded,
    generationCandidatesCount: candidateTargets.length,
    skippedOffOriginCount: args.strictBaseOrigin ? offOriginCount : 0,
    processedUrlsCount: runTargets.length,
    results: perLinkResults,
    generatedAt: new Date().toISOString(),
  }, null, 2)}\n`);

  const succeeded = perLinkResults.filter(item => item.status === 'succeeded').length;
  const failed = perLinkResults.length - succeeded;

  console.log('\n▶ Final Summary');
  console.log('─'.repeat(80));
  console.log(`✓ Crawled URLs: ${crawledUrls.length}`);
  if (sitemapUrls.length) {
    console.log(`✓ Sitemap URLs: ${sitemapUrls.length}`);
    console.log(`✓ Merged URLs: ${merged.length}`);
  }
  console.log(`✓ Processed URLs: ${runTargets.length}`);
  console.log(`✓ Per-link cycles succeeded: ${succeeded}`);
  if (failed > 0) {
    console.log(`✗ Per-link cycles failed: ${failed}`);
  }
  console.log(`✓ Summary: ${summaryPath}`);
  console.log('\nNext Steps:');
  console.log(`  1. Review crawl report: ${crawlReportPath}`);
  console.log(`  2. Review per-link results: ${summaryPath}`);
  console.log(`  3. Run tests for a link folder: playwright test tests/${args.project}/links/<link-slug>`);
  console.log('\n' + '═'.repeat(80) + '\n');
}

main().catch((error) => {
  console.error(`Fatal error: ${error.message}`);
  console.error(error);
  process.exit(1);
});
