#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');

function parseArgs() {
  const args = process.argv.slice(2);
  const project = args.includes('--project') ? args[args.indexOf('--project') + 1] : null;
  const baseUrl = args.includes('--base-url') ? args[args.indexOf('--base-url') + 1] : null;
  const help = args.includes('--help') || args.includes('-h');
  return { project, baseUrl, help };
}

function showHelp() {
  console.log(`
Usage: node scripts/create-and-run-project.js --project <id> --base-url <url>

This helper performs the common setup steps for a new project:
  1. Creates projects/<id>/config.js with sensible defaults.
  2. Runs analysis tools to discover page elements.
  3. Executes all generation tools to produce test suites,
     visual/performance/accessibility artifacts.
  4. (Optionally) runs the generated tests.

Options:
  --project <id>     Name of the project (directory under projects/)
  --base-url <url>   Base URL to target
  --help, -h         Show this message
`);
  process.exit(0);
}

async function main() {
  const { project, baseUrl, help } = parseArgs();
  if (help || !project || !baseUrl) {
    showHelp();
  }

  const projDir = path.join(repoRoot, 'projects', project);
  if (!fs.existsSync(projDir)) {
    fs.mkdirSync(projDir, { recursive: true });
  }

  const configPath = path.join(projDir, 'config.js');
  if (!fs.existsSync(configPath)) {
    const template = `const projectConfig = {
  id: '${project}',
  name: '${project}',
  baseUrl: '${baseUrl}',
  framework: 'playwright',
  language: 'javascript',
  outputRoot: './artifacts/${project}',
  testsRoot: './tests/${project}',
  visualRoot: './artifacts/${project}/visual-tests',
  performanceRoot: './artifacts/${project}/performance-tests',
  accessibilityRoot: './artifacts/${project}/accessibility-tests',
  testSuitePath: './tests/${project}/generated-suite-${project}.json',
  testAutomationOutputPath: './tests/${project}/generated-${project}-{timestamp}.test.js',
  visualTestOutputPath: './tests/${project}/generated-visual-${project}.test.js',
  performanceTestOutputPath: './tests/${project}/generated-performance-${project}.test.js',
  accessibilityTestOutputPath: './tests/${project}/generated-accessibility-${project}.test.js',
  detectElementsTestOutputPath: './tests/${project}/generated-detect-elements-${project}.test.js',
  pages: ['/'],
  viewports: [
    { name: 'desktop', width: 1280, height: 720 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 667 },
  ],
  performance: {
    metrics: ['fcp', 'lcp', 'cls', 'ttfb', 'loadTime'],
    thresholds: { fcp: 1800, lcp: 2500, cls: 0.1, ttfb: 600, loadTime: 3000 },
    iterations: 3,
  },
  accessibility: {
    wcagLevel: 'AA',
    checkContrast: true,
    checkKeyboard: true,
    checkAriaLabels: true,
  },
  scenarios: [
    {
      id: 'SMOKE_1',
      name: 'Smoke: Homepage loads',
      steps: [
        'Navigate to: ${baseUrl}',
        'Wait for page content',
      ],
      expectedResults: [
        'Page loads successfully',
        'URL contains ${baseUrl}',
      ],
      tags: ['smoke', 'auto-generated'],
      viewports: ['desktop'],
    },
  ],
};

export default projectConfig;
`;
    fs.writeFileSync(configPath, template);
    console.log(`Created config for project '${project}' at ${configPath}`);
  } else {
    console.log(`Config already exists at ${configPath}`);
  }

  console.log('\n🔍 Running analysis tools...');
  try {
    execSync(`npm run analyze -- --project ${project}`, { cwd: repoRoot, stdio: 'inherit' });
  } catch (e) {
    console.error('Analysis failed:', e.message);
  }

  // add npm script for this project
  try {
    const pkgPath = path.join(repoRoot, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const scriptName = `test-${project}`;
    if (!pkg.scripts) pkg.scripts = {};
    if (!pkg.scripts[scriptName]) {
      // avoid attempting to start dev server for remote site
      pkg.scripts[scriptName] = `PW_SKIP_WEB_SERVER=1 playwright test tests/${project}`;
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
      console.log(`\n✅ Added npm script \"${scriptName}\" to package.json`);
    }
  } catch (e) {
    console.error('Could not add npm script:', e.message);
  }
  console.log('\n🛠 Generating test suites...');
  try {
    execSync(`npm run generate-tools -- --project ${project} --base-url ${baseUrl}`, { cwd: repoRoot, stdio: 'inherit' });
  } catch (e) {
    console.error('Generation failed:', e.message);
  }

  console.log('\n✅ Setup complete. Review tests in tests/' + project);
}

main().catch(err => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
