#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

function parseArgs(argv) {
  const args = argv.slice(2);
  const get = (name, fallback = null) => {
    const idx = args.indexOf(name);
    return idx >= 0 ? args[idx + 1] : fallback;
  };
  return {
    baseUrl: get('--base-url'),
    loginUrl: get('--login-url'),
    username: get('--username'),
    password: get('--password'),
    output: get('--output'),
    usernameSelector: get('--username-selector'),
    passwordSelector: get('--password-selector'),
    submitSelector: get('--submit-selector'),
  };
}

async function firstVisible(page, selectors) {
  const frames = page.frames();
  for (const frame of frames) {
    for (const selector of selectors) {
      const locator = frame.locator(selector).first();
      if (await locator.isVisible().catch(() => false)) {
        return { locator, selector, frameUrl: frame.url() };
      }
    }
  }
  return null;
}

async function clickContinueIfPresent(page) {
  const candidates = [
    'button:has-text("Continue")',
    'a:has-text("Continue")',
    '[role="button"]:has-text("Continue")',
    'button:has-text("I agree")',
    'button:has-text("Accept")',
    '#onetrust-accept-btn-handler',
  ];
  for (const selector of candidates) {
    const locator = page.locator(selector).first();
    if (await locator.isVisible().catch(() => false)) {
      await locator.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
      return true;
    }
  }
  return false;
}

async function openLikelyLoginPage(page, baseUrl, loginUrl) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const candidates = [
    loginUrl,
    `${normalizedBase}/user/login`,
    `${normalizedBase}/login`,
    `${normalizedBase}/admin`,
  ];

  for (const url of candidates) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await clickContinueIfPresent(page);

    const maybeUser = await firstVisible(page, [
      '#edit-name',
      'input[name="name"]',
      'input[name="username"]',
      'input[type="email"]',
      'input[type="text"]',
    ]);
    const maybePass = await firstVisible(page, [
      '#edit-pass',
      'input[name="pass"]',
      'input[name="password"]',
      'input[type="password"]',
    ]);
    if (maybeUser && maybePass) {
      return true;
    }
  }
  return false;
}

async function run() {
  const input = parseArgs(process.argv);
  if (!input.baseUrl || !input.username || !input.password || !input.output) {
    console.error('Usage: node scripts/login-save-storage-state.js --base-url <url> --username <user> --password <pass> --output <file> [--login-url <url>] [--username-selector <css>] [--password-selector <css>] [--submit-selector <css>]');
    process.exit(1);
  }

  const baseUrl = input.baseUrl;
  const loginUrl = input.loginUrl || baseUrl;
  const outputPath = path.isAbsolute(input.output) ? input.output : path.resolve(process.cwd(), input.output);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const usernameCandidates = input.usernameSelector
    ? [input.usernameSelector]
    : ['#edit-name', 'input[name="name"]', 'input[name="username"]', 'input[type="email"]', 'input[type="text"]'];
  const passwordCandidates = input.passwordSelector
    ? [input.passwordSelector]
    : ['#edit-pass', 'input[name="pass"]', 'input[name="password"]', 'input[type="password"]'];
  const submitCandidates = input.submitSelector
    ? [input.submitSelector]
    : ['#edit-submit', 'button[type="submit"]', 'input[type="submit"]', 'button:has-text("Log in")', 'button:has-text("Sign in")'];

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await clickContinueIfPresent(page);
    await openLikelyLoginPage(page, baseUrl, loginUrl);
    console.log(`Detected URL before login form search: ${page.url()}`);
    console.log(`Detected title before login form search: ${await page.title().catch(() => '')}`);

    const usernameTarget = await firstVisible(page, usernameCandidates);
    const passwordTarget = await firstVisible(page, passwordCandidates);
    if (!usernameTarget || !passwordTarget) {
      const debugDir = path.join(path.dirname(outputPath), 'login-debug');
      fs.mkdirSync(debugDir, { recursive: true });
      const htmlPath = path.join(debugDir, 'page.html');
      const shotPath = path.join(debugDir, 'page.png');
      fs.writeFileSync(htmlPath, await page.content());
      await page.screenshot({ path: shotPath, fullPage: true }).catch(() => {});
      throw new Error(`Could not find login username/password fields. Debug saved: ${htmlPath}, ${shotPath}`);
    }
    console.log(`Username field selector: ${usernameTarget.selector} (frame: ${usernameTarget.frameUrl})`);
    console.log(`Password field selector: ${passwordTarget.selector} (frame: ${passwordTarget.frameUrl})`);

    await usernameTarget.locator.fill(input.username);
    await passwordTarget.locator.fill(input.password);

    const submitTarget = await firstVisible(page, submitCandidates);
    if (!submitTarget) {
      throw new Error('Could not find login submit button.');
    }

    await Promise.all([
      page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}),
      submitTarget.locator.click(),
    ]);

    await context.storageState({ path: outputPath });
    console.log(`Saved storage state: ${outputPath}`);
    console.log(`Login URL: ${loginUrl}`);
    console.log(`Current URL after login: ${page.url()}`);
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

run().catch(error => {
  console.error(`Login failed: ${error.message}`);
  process.exit(1);
});
