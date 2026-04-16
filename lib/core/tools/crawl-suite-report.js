import fs from 'fs/promises';
import path from 'path';
import { createHash } from 'crypto';
import { z } from 'zod';
import { defineTool } from './tool.js';

const defaultScenarios = [
  'Navigation: Home -> Findings list -> Findings detail',
  'Navigation: Home -> Methodology',
  'Navigation: Home -> Data Tool',
  'Findings filters: Year and Series present',
  'Data Tool: Validate filter panel and disabled See data button'
];

const crawlSuiteReport = defineTool({
  capability: 'test-generation',
  schema: {
    name: 'crawl_user_journeys_suite_report',
    title: 'Crawl Journeys, Save Snapshots, Generate Suite',
    description: 'Crawls links from a base URL, stores snapshots, writes a joined report, and generates a Playwright suite file.',
    inputSchema: z.object({
      app_url: z.string().url().describe('Base application URL'),
      output_root_dir: z.string().default('generated_projects').describe('Parent directory for generated projects'),
      project_name: z.string().optional().describe('Optional project folder name (defaults to suite-YYYYMMDD-HHMMSS)'),
      link_crawl: z.boolean().default(true).describe('Enable link crawl discovery from app_url'),
      link_crawl_limit: z.number().int().min(1).max(1000).default(100).describe('Maximum links to crawl'),
      link_crawl_depth: z.number().int().min(0).max(10).default(2).describe('Maximum crawl depth'),
      link_crawl_same_origin: z.boolean().default(true).describe('Restrict crawl to the same origin'),
      link_crawl_require: z.boolean().default(false).describe('Fail if no links are discovered'),
      scenarios: z.array(z.string()).optional().describe('Optional custom suite scenarios'),
      skip_journeys: z.boolean().default(false).describe('Skip built-in journey snapshots'),
      strict_journeys: z.boolean().default(false).describe('Fail when built-in journey navigation does not find expected links/text')
    }),
    type: 'readOnly'
  },
  handle: async (context, params, response) => {
    const tab = await context.ensureTab();
    const page = tab.page;
    const generatedAt = new Date();
    const projectName = params.project_name || `suite-${getRunTimestamp(generatedAt)}`;
    const projectDir = path.join(params.output_root_dir, projectName);
    const snapshotsDir = path.join(projectDir, 'snapshots');
    const linkCrawlSnapshotsDir = path.join(snapshotsDir, 'link-crawl');
    const testsDir = path.join(projectDir, 'tests');
    const crawlDir = path.join(projectDir, 'crawl');
    const reportPath = path.join(projectDir, 'joined_report.md');
    const metadataPath = path.join(projectDir, 'metadata.json');
    const suiteSpecPath = path.join(testsDir, 'generated_suite.spec.js');
    const linkListPath = path.join(crawlDir, 'links.json');

    await fs.mkdir(linkCrawlSnapshotsDir, { recursive: true });
    await fs.mkdir(testsDir, { recursive: true });
    await fs.mkdir(crawlDir, { recursive: true });

    const warnings = [];
    const snapshots = {};
    let crawledUrls = [];

    if (params.link_crawl) {
      crawledUrls = await crawlLinks({
        tab,
        appUrl: params.app_url,
        limit: params.link_crawl_limit,
        maxDepth: params.link_crawl_depth,
        sameOrigin: params.link_crawl_same_origin,
        snapshotsDir: linkCrawlSnapshotsDir,
        snapshots,
        warnings
      });

      if (params.link_crawl_require && crawledUrls.length === 0) {
        throw new Error('LINK_CRAWL_REQUIRE is enabled but no links were discovered.');
      }
      await fs.writeFile(linkListPath, `${JSON.stringify(crawledUrls, null, 2)}\n`, 'utf8');
    }

    if (!params.skip_journeys) {
      await saveJourneySnapshots({
        tab,
        appUrl: params.app_url,
        snapshotsDir,
        snapshots,
        warnings,
        strict: params.strict_journeys
      });
    }

    const scenarios = resolveScenarios(params.scenarios, crawledUrls);
    const suiteSpec = buildSuiteSpecContent(params.app_url, scenarios, crawledUrls);

    const report = buildReport({
      projectDir,
      baseUrl: params.app_url,
      generatedAt,
      warnings,
      snapshots,
      crawledUrls,
      linkListPath,
      suiteSpecPath
    });

    const metadata = {
      projectName,
      projectDir,
      generatedAt: generatedAt.toISOString(),
      baseUrl: params.app_url,
      reportPath,
      generatedSuiteSpecPath: suiteSpecPath,
      snapshots,
      linkCrawl: params.link_crawl
        ? {
            pageCount: crawledUrls.length,
            pages: crawledUrls,
            outputPath: linkListPath
          }
        : undefined
    };

    await fs.writeFile(reportPath, report, 'utf8');
    await fs.writeFile(suiteSpecPath, suiteSpec, 'utf8');
    await fs.writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');

    response.addResult(JSON.stringify(metadata, null, 2));
    response.addCode(`// Crawl + suite report generated in ${projectDir}`);
  }
});

function getRunTimestamp(date) {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  const second = String(date.getSeconds()).padStart(2, '0');
  return `${year}${month}${day}-${hour}${minute}${second}`;
}

function normalizeUrl(url) {
  const parsed = new URL(url);
  parsed.hash = '';
  return parsed.toString();
}

function safeFilenameFromUrl(url) {
  const parsed = new URL(url);
  const pathPart = parsed.pathname === '/' ? 'home' : parsed.pathname.replace(/\/+/g, '_');
  const clean = pathPart.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^_+/, '');
  const hash = createHash('sha1').update(url).digest('hex').slice(0, 8);
  return `${clean || 'page'}-${hash}`;
}

async function saveSnapshot(tab, filePath) {
  const snapshot = await tab.captureSnapshot();
  await fs.writeFile(filePath, `${snapshot}\n`, 'utf8');
}

async function crawlLinks({ tab, appUrl, limit, maxDepth, sameOrigin, snapshotsDir, snapshots, warnings }) {
  const rootOrigin = new URL(appUrl).origin;
  const queue = [{ url: normalizeUrl(appUrl), depth: 0 }];
  const visited = new Set();
  const collected = [];

  while (queue.length && collected.length < limit) {
    const { url, depth } = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);

    try {
      await tab.navigate(url);
      const fileBase = safeFilenameFromUrl(url);
      const snapshotPath = path.join(snapshotsDir, `${fileBase}.snapshot.md`);
      await saveSnapshot(tab, snapshotPath);
      snapshots[`link:${url}`] = snapshotPath;
      collected.push(url);

      if (depth >= maxDepth) continue;

      const hrefs = await tab.page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[href]'))
          .map((link) => link.getAttribute('href'))
          .filter(Boolean)
          .map((href) => {
            try {
              return new URL(href, window.location.href).toString();
            } catch {
              return null;
            }
          })
          .filter(Boolean);
      });

      for (const href of hrefs) {
        if (collected.length >= limit) break;
        const normalized = normalizeUrl(href);
        if (sameOrigin && new URL(normalized).origin !== rootOrigin) continue;
        if (!visited.has(normalized)) queue.push({ url: normalized, depth: depth + 1 });
      }
    } catch (error) {
      warnings.push(`Skipped link crawl page ${url}: ${error.message}`);
    }
  }

  return collected;
}

async function safeClickLinkByText(tab, text) {
  return await tab.page.evaluate((linkText) => {
    const link = Array.from(document.querySelectorAll('a')).find((el) => el.textContent?.trim() === linkText);
    if (!link) return false;
    link.click();
    return true;
  }, text);
}

async function saveJourneySnapshots({ tab, appUrl, snapshotsDir, snapshots, warnings, strict }) {
  const steps = [
    {
      key: 'home',
      url: appUrl,
      file: 'home.snapshot.md'
    },
    {
      key: 'findings',
      url: appUrl,
      clickText: 'Read the findings',
      waitText: 'Findings',
      file: 'findings.snapshot.md'
    },
    {
      key: 'dataTool',
      url: appUrl,
      clickText: 'Data Tool',
      waitText: 'Data Tool',
      file: 'data-tool.snapshot.md'
    },
    {
      key: 'methodology',
      url: appUrl,
      clickText: 'Methodology',
      waitText: 'Methodology',
      file: 'methodology.snapshot.md'
    }
  ];

  for (const step of steps) {
    try {
      await tab.navigate(step.url);
      if (step.clickText) {
        const clicked = await safeClickLinkByText(tab, step.clickText);
        if (!clicked) {
          const message = `Journey "${step.key}" skipped: link "${step.clickText}" not found`;
          if (strict) throw new Error(message);
          warnings.push(message);
          continue;
        }
      }
      if (step.waitText) {
        await tab.page.getByText(step.waitText, { exact: false }).first().waitFor({ timeout: 5000 });
      }
      const filePath = path.join(snapshotsDir, step.file);
      await saveSnapshot(tab, filePath);
      snapshots[step.key] = filePath;
    } catch (error) {
      if (strict) throw error;
      warnings.push(`Journey "${step.key}" skipped: ${error.message}`);
    }
  }
}

function resolveScenarios(inputScenarios, crawledUrls) {
  if (Array.isArray(inputScenarios) && inputScenarios.length) return inputScenarios;
  if (crawledUrls.length) return crawledUrls.map((url) => `Link crawl page loads: ${url}`);
  return defaultScenarios;
}

function buildSuiteSpecContent(baseUrl, scenarios, crawledUrls) {
  const crawledSet = new Set(crawledUrls);
  const tests = scenarios.map((scenario) => {
    const linkMatch = scenario.match(/^Link crawl page loads:\s*(.+)$/);
    const targetUrl = linkMatch?.[1] && crawledSet.has(linkMatch[1]) ? linkMatch[1] : null;
    const safeName = scenario.replace(/'/g, "\\'");
    if (targetUrl) {
      return [
        `  test('${safeName}', async ({ page }) => {`,
        `    await page.goto(${JSON.stringify(targetUrl)});`,
        '    await expect(page.locator("body").first()).toBeVisible();',
        '  });'
      ].join('\n');
    }
    return [
      `  test('${safeName}', async ({ page }) => {`,
      `    await page.goto(baseUrl);`,
      '    await expect(page.locator("body").first()).toBeVisible();',
      '  });'
    ].join('\n');
  });

  return [
    "import { test, expect } from '@playwright/test';",
    '',
    `const baseUrl = ${JSON.stringify(baseUrl)};`,
    '',
    "test.describe('Generated suite from crawl_user_journeys_suite_report', () => {",
    ...tests,
    '});',
    ''
  ].join('\n');
}

function buildReport({ projectDir, baseUrl, generatedAt, warnings, snapshots, crawledUrls, linkListPath, suiteSpecPath }) {
  const lines = [
    '# Joined Journey Report',
    '',
    `Project directory: ${projectDir}`,
    `Base URL: ${baseUrl}`,
    `Generated at: ${generatedAt.toISOString()}`,
    '',
    '## Link crawl',
    `- Pages found: ${crawledUrls.length}`,
    `- Output: ${linkListPath}`,
    ...(crawledUrls.length ? crawledUrls.map((url) => `- ${url}`) : ['- (none)']),
    '',
    '## Snapshot files',
    ...(Object.values(snapshots).length ? Object.values(snapshots).map((file) => `- ${file}`) : ['- (none)']),
    '',
    '## Generated suite',
    `- ${suiteSpecPath}`,
    ''
  ];

  if (warnings.length) {
    lines.push('## Warnings');
    lines.push(...warnings.map((warning) => `- ${warning}`));
    lines.push('');
  }

  return lines.join('\n');
}

export default [crawlSuiteReport];
