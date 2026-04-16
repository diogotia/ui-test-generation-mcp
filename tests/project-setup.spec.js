/**
 * Validates repository layout and that core MCP CLIs can start (--help).
 * Run: npm run test:setup
 * Or full matrix: PW_SKIP_WEB_SERVER=1 npx playwright test tests/project-setup.spec.js
 */
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');

function runNode(scriptRelative, argv) {
  const scriptPath = path.join(repoRoot, scriptRelative);
  return spawnSync(process.execPath, [scriptPath, ...argv], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, NODE_NO_WARNINGS: '1' },
  });
}

test.describe('project layout', () => {
  test('package.json defines core scripts', () => {
    const raw = fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8');
    const pkg = JSON.parse(raw);
    expect(pkg.scripts['generate-tools']).toMatch(/run-generation-tools\.js/);
    expect(pkg.scripts['analyze']).toMatch(/run-analysis-tools\.js/);
    expect(pkg.scripts['test:setup']).toBeTruthy();
    expect(pkg.scripts['test-p1']).toMatch(/tests\/p1/);
  });

  test('expected entry files exist', () => {
    const required = [
      'lib/mcp/run-generation-tools.js',
      'lib/mcp/run-analysis-tools.js',
      'lib/constants/defaults.js',
      'projects/index.js',
      'playwright.config.js',
      'scripts/record-scenario-header-video.js',
    ];
    for (const rel of required) {
      expect(fs.existsSync(path.join(repoRoot, rel)), rel).toBe(true);
    }
  });
});

test.describe('ESM imports', () => {
  test('defaults module resolves', async () => {
    const url = pathToFileURL(path.join(repoRoot, 'lib/constants/defaults.js')).href;
    const mod = await import(url);
    expect(mod.DEFAULT_BASE_URL).toMatch(/^https?:\/\//);
    expect(Array.isArray(mod.DEFAULT_YEARS)).toBe(true);
  });

  test('projects loader module resolves', async () => {
    const url = pathToFileURL(path.join(repoRoot, 'projects/index.js')).href;
    const mod = await import(url);
    expect(typeof mod.loadProjectConfig).toBe('function');
  });
});

test.describe('CLI base flow', () => {
  test('run-generation-tools --help exits 0', () => {
    const r = runNode('lib/mcp/run-generation-tools.js', ['--help']);
    expect(r.status, r.stderr || r.stdout).toBe(0);
    expect(r.stdout).toMatch(/MCP GENERATION TOOLS|Usage:/i);
  });

  test('run-analysis-tools --help exits 0', () => {
    const r = runNode('lib/mcp/run-analysis-tools.js', ['--help']);
    expect(r.status, r.stderr || r.stdout).toBe(0);
    expect(r.stdout).toMatch(/Usage:|--project/i);
  });

  test('record-scenario-header-video --help exits 0', () => {
    const r = runNode('scripts/record-scenario-header-video.js', ['--help']);
    expect(r.status, r.stderr || r.stdout).toBe(0);
    expect(r.stdout).toMatch(/Usage:|--ticket/i);
  });
});

test.describe('optional app URL', () => {
  test('BASE_URL responds when dev server is in use', async ({ request }) => {
    if (process.env.PW_SKIP_WEB_SERVER === '1') {
      test.skip();
      return;
    }
    const base = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
    const res = await request.get(`${base}/`, { timeout: 15_000 });
    expect(res.ok(), `GET ${base}/ → ${res.status()}`).toBeTruthy();
  });
});
