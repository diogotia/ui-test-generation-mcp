#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import {
  DEFAULT_BASE_URL,
  DEFAULT_YEARS,
  DEFAULT_TICKET,
  DEFAULT_SCOPE_IDS,
  SCOPE_IDS_QUERY_PARAM,
} from '../lib/constants/defaults.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');

export {
  DEFAULT_BASE_URL,
  DEFAULT_YEARS,
  DEFAULT_TICKET,
  DEFAULT_SCOPE_IDS,
  SCOPE_IDS_QUERY_PARAM,
};

export function parseArgs(args = process.argv.slice(2)) {
  const help = args.includes('--help') || args.includes('-h');
  const baseUrl = readArgValue(args, '--base-url') || DEFAULT_BASE_URL;
  const ticketArg = readArgValue(args, '--ticket') || DEFAULT_TICKET;
  const yearsArg = readArgValue(args, '--years');
  const tickets = ticketArg
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);
  const years = yearsArg
    ? yearsArg
        .split(',')
        .map(value => Number(value.trim()))
        .filter(value => Number.isInteger(value))
    : DEFAULT_YEARS;

  return { baseUrl, help, tickets, years };
}

export function readArgValue(args, flag) {
  const index = args.indexOf(flag);
  if (index === -1) {
    return null;
  }
  return args[index + 1] || null;
}

export function showHelp() {
  console.log(`
Usage: node scripts/record-scenario-header-video.js [options]

Options:
  --ticket <keys>     One or more ticket keys, comma-separated (default: ${DEFAULT_TICKET})
  --base-url <url>    Data tool URL (default: ${DEFAULT_BASE_URL})
  --years <list>      Comma-separated years to validate (default: ${DEFAULT_YEARS.join(',')})
  --help, -h          Show this help message

Examples:
  node scripts/record-scenario-header-video.js --ticket PROJ-123
  node scripts/record-scenario-header-video.js --ticket PROJ-123,PROJ-124
  node scripts/record-scenario-header-video.js --ticket PROJ-123 --years 2022,2023,2024
  `);
}

export function buildScenarioUrl(baseUrl, year) {
  const url = new URL(baseUrl);
  url.searchParams.set('povertyIndicator', '5');
  url.searchParams.set('population', '4');
  url.searchParams.set('startYear', String(year));
  url.searchParams.set('endYear', String(year));
  url.searchParams.set(SCOPE_IDS_QUERY_PARAM, DEFAULT_SCOPE_IDS);
  return url.toString();
}

async function analyzePage(page, outDir, label) {
  const analysis = await page.evaluate(() => {
    const collectText = (elements, limit = 12) =>
      Array.from(elements)
        .map(element => ({
          tag: element.tagName.toLowerCase(),
          text: element.textContent?.trim()?.replace(/\s+/g, ' ') || '',
          id: element.id || null,
          role: element.getAttribute('role') || null,
          name: element.getAttribute('name') || null,
          href: element.getAttribute('href') || null,
          ariaLabel: element.getAttribute('aria-label') || null,
        }))
        .filter(item => item.text || item.id || item.role || item.name || item.href || item.ariaLabel)
        .slice(0, limit);

    return {
      pageInfo: {
        url: window.location.href,
        title: document.title,
        timestamp: new Date().toISOString(),
      },
      counts: {
        buttons: document.querySelectorAll('button, [role="button"]').length,
        links: document.querySelectorAll('a[href]').length,
        inputs: document.querySelectorAll('input, select, textarea').length,
        tables: document.querySelectorAll('table').length,
        dialogs: document.querySelectorAll('[role="dialog"], dialog').length,
      },
      headings: collectText(document.querySelectorAll('h1, h2, h3, [role="heading"]')),
      buttons: collectText(document.querySelectorAll('button, [role="button"]')),
      links: collectText(document.querySelectorAll('a[href]')),
      forms: collectText(document.querySelectorAll('form, input, select, textarea')),
      landmarks: collectText(
        document.querySelectorAll('main, nav, header, footer, aside, section, [role="main"], [role="navigation"]')
      ),
    };
  });

  const analysisPath = path.join(outDir, `page-analysis-${label}.json`);
  fs.writeFileSync(analysisPath, JSON.stringify(analysis, null, 2));
  return { analysis, analysisPath };
}

function isFindingsPage(pageAnalysis) {
  return (
    pageAnalysis.pageInfo.url.includes('/findings') ||
    pageAnalysis.headings.some(item => item.text === 'Findings')
  );
}

async function captureFindingsPage(page, screenshotPath) {
  const summary = {
    mode: 'findings',
    filterButtons: [],
    articleHeadings: [],
  };

  summary.filterButtons = await page.locator('button').evaluateAll((buttons) =>
    buttons
      .map(button => ({
        text: button.textContent?.trim()?.replace(/\s+/g, ' ') || '',
        ariaLabel: button.getAttribute('aria-label') || null,
      }))
      .filter(item => item.text || item.ariaLabel)
      .slice(0, 8)
  );

  summary.articleHeadings = await page.locator('main h2, main h3').evaluateAll((headings) =>
    headings
      .map(heading => heading.textContent?.trim()?.replace(/\s+/g, ' ') || '')
      .filter(Boolean)
      .slice(0, 8)
  );

  await page.screenshot({ path: screenshotPath, fullPage: true });

  return {
    header: summary.articleHeadings[0] || 'Findings page loaded',
    summary,
  };
}

async function captureDataToolPage(page, screenshotPath) {
  const tableButton = page.getByRole('button', { name: 'Table', exact: true });
  const tableButtonCount = await tableButton.count();
  if (!tableButtonCount) {
    const availableButtons = await page.locator('button').evaluateAll((buttons) =>
      buttons
        .map(button => ({
          text: button.textContent?.trim()?.replace(/\s+/g, ' ') || '',
          ariaLabel: button.getAttribute('aria-label') || null,
        }))
        .filter(item => item.text || item.ariaLabel)
        .slice(0, 12)
    );
    await page.screenshot({ path: screenshotPath, fullPage: true });
    throw new Error(
      `Table button not found on data-tool page. Available buttons: ${JSON.stringify(availableButtons)}`
    );
  }

  await tableButton.click();
  await page.waitForTimeout(2000);

  const header = await page.locator('table tr').first().locator('th,td').first().innerText();
  await page.screenshot({ path: screenshotPath, fullPage: true });

  return {
    header,
    summary: {
      mode: 'data-tool',
    },
  };
}

function createStep(name, details = {}) {
  return {
    name,
    status: 'pending',
    timestamp: new Date().toISOString(),
    ...details,
  };
}

function completeStep(step, details = {}) {
  step.status = 'passed';
  step.completedAt = new Date().toISOString();
  Object.assign(step, details);
  return step;
}

function failStep(step, error) {
  step.status = 'failed';
  step.completedAt = new Date().toISOString();
  step.error = error instanceof Error ? error.message : String(error);
  return step;
}

function buildGherkinSummary(ticket, baseUrl, results) {
  const lines = [
    `Feature: Jira ticket reproduction for ${ticket}`,
    '',
    `Scenario: Validate ${ticket} against ${baseUrl}`,
    `  Given the target application is available at ${baseUrl}`,
  ];

  for (const result of results) {
    lines.push(`  When I open the year-specific scenario for ${result.year}`);
    lines.push(`  And I load ${result.url}`);
    lines.push(
      `  And the detected flow is ${result.pageContext?.capture?.mode || 'unknown'}`
    );
    lines.push(`  Then the observed result is "${result.header}"`);
  }

  return lines.join('\n');
}

export async function recordTicket(baseUrl, ticket, years, extraReportData = {}) {
  const timestamp = Date.now();
  const safeTicket = ticket.replace(/[^A-Za-z0-9_-]/g, '-');
  const outDir = path.join(repoRoot, 'artifacts', 'video-runs', `${safeTicket}-${timestamp}`);
  const reportPath = path.join(outDir, 'results.json');
  fs.mkdirSync(outDir, { recursive: true });

  const report = {
    ticket,
    baseUrl,
    years,
    results: [],
    status: 'running',
    error: null,
    video: null,
    conclusion: null,
    completed: false,
    ...extraReportData,
  };

  const writeReport = () => {
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  };

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 },
    recordVideo: {
      dir: outDir,
      size: { width: 1440, height: 1200 },
    },
  });

  const page = await context.newPage();
  writeReport();

  try {
    for (const year of years) {
      const yearResult = {
        year,
        status: 'running',
        steps: [],
      };
      report.results.push(yearResult);

      const buildUrlStep = createStep('build_scenario_url');
      console.log(`[${ticket}] ${year}: building scenario URL`);
      const scenarioUrl = buildScenarioUrl(baseUrl, year);
      yearResult.steps.push(completeStep(buildUrlStep, { url: scenarioUrl }));

      const openPageStep = createStep('open_page', { url: scenarioUrl });
      console.log(`[${ticket}] ${year}: opening ${scenarioUrl}`);
      await page.goto(scenarioUrl, { waitUntil: 'domcontentloaded' });
      yearResult.steps.push(completeStep(openPageStep));

      const settleStep = createStep('wait_for_page_settle');
      console.log(`[${ticket}] ${year}: waiting for page to settle`);
      await page.waitForTimeout(5000);
      yearResult.steps.push(completeStep(settleStep, { waitMs: 5000 }));

      const analysisStep = createStep('capture_page_analysis');
      console.log(`[${ticket}] ${year}: capturing page analysis`);
      const { analysis, analysisPath } = await analyzePage(page, outDir, String(year));
      yearResult.steps.push(
        completeStep(analysisStep, {
          analysis: analysisPath,
          pageTitle: analysis.pageInfo.title,
        })
      );

      const screenshotPath = path.join(outDir, `${year}.png`);
      const flow = isFindingsPage(analysis) ? 'findings' : 'data-tool';
      const flowStep = createStep('detect_flow', { flow });
      console.log(
        `[${ticket}] ${year}: detected ${flow} flow`
      );
      yearResult.steps.push(completeStep(flowStep));

      const captureStep = createStep('capture_result', { flow, screenshot: screenshotPath });
      let capture;
      try {
        capture = flow === 'findings'
          ? await captureFindingsPage(page, screenshotPath)
          : await captureDataToolPage(page, screenshotPath);
        yearResult.steps.push(
          completeStep(captureStep, {
            header: capture.header,
          })
        );
      } catch (error) {
        yearResult.status = 'failed';
        yearResult.failureReason = error instanceof Error ? error.message : String(error);
        yearResult.steps.push(failStep(captureStep, error));
        writeReport();
        throw error;
      }

      Object.assign(yearResult, {
        header: capture.header,
        screenshot: screenshotPath,
        url: scenarioUrl,
        analysis: analysisPath,
        status: 'passed',
        pageContext: {
          title: analysis.pageInfo.title,
          buttonCount: analysis.counts.buttons,
          tableCount: analysis.counts.tables,
          topButtons: analysis.buttons.slice(0, 5),
          topHeadings: analysis.headings.slice(0, 5),
          capture: capture.summary,
        },
      });
      writeReport();

      console.log(`${ticket} ${year}: ${capture.header}`);
      await page.waitForTimeout(1000);
    }

    const videoPath = await page.video().path();
    await context.close();
    await browser.close();
    report.video = videoPath;
    report.status = 'passed';
    report.completed = true;
    report.gherkin = buildGherkinSummary(ticket, baseUrl, report.results);
    report.conclusion = {
      outcome: 'passed',
      message: `Flow completed for ${report.results.length} year(s) with no automation errors.`,
      passedYears: report.results.filter(result => result.status === 'passed').map(result => result.year),
      failedYears: report.results.filter(result => result.status === 'failed').map(result => result.year),
    };
    writeReport();

    console.log(`Saved report: ${reportPath}`);
    console.log(`Saved video: ${videoPath}`);
    console.log(report.gherkin);
    console.log(
      `Conclusion: PASSED. Flow completed for ${report.results.length} year(s).`
    );
    return { outDir, reportPath, results: report.results, ticket, videoPath };
  } catch (error) {
    report.status = 'failed';
    report.error = error instanceof Error ? error.message : String(error);
    report.completed = false;
    const currentResult = report.results[report.results.length - 1];
    if (currentResult && currentResult.status === 'running') {
      currentResult.status = 'failed';
      const failedStep = createStep('execution_failure');
      currentResult.steps.push(failStep(failedStep, error));
    }
    report.gherkin = buildGherkinSummary(ticket, baseUrl, report.results);
    const failedReasons = report.results
      .filter(result => result.status === 'failed')
      .map(result => `${result.year}: ${result.failureReason || report.error}`);
    report.conclusion = {
      outcome: 'failed',
      message: failedReasons.length
        ? `Flow stopped before completion. ${failedReasons.join(' | ')}`
        : `Flow stopped before completion. ${report.error}`,
      passedYears: report.results.filter(result => result.status === 'passed').map(result => result.year),
      failedYears: report.results.filter(result => result.status === 'failed').map(result => result.year),
    };
    try {
      report.video = await page.video()?.path();
    } catch {}
    writeReport();
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
    console.error(report.gherkin);
    console.error(`Conclusion: FAILED. ${report.conclusion.message}`);
    throw error;
  }
}

export async function runCli(args = process.argv.slice(2)) {
  const { baseUrl, help, tickets, years } = parseArgs(args);

  if (help) {
    showHelp();
    return;
  }

  if (!tickets.length) {
    throw new Error('Missing --ticket value');
  }

  for (const year of years) {
    if (!Number.isInteger(year)) {
      throw new Error(`Invalid year: ${year}`);
    }
  }

  for (const ticket of tickets) {
    await recordTicket(baseUrl, ticket, years);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runCli().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
