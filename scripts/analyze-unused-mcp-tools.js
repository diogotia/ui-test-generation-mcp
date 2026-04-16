#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const mcpDir = path.join(rootDir, 'lib', 'mcp');

console.log('🔍 Analyzing unused tools in lib/mcp');
console.log('=====================================');

// Get all files in lib/mcp
const files = fs.readdirSync(mcpDir).filter(file => file.endsWith('.js'));

const unused = [];

for (const file of files) {
  const fileName = path.basename(file, '.js');
  try {
    // Check if file is referenced in package.json scripts
    const packageJson = fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8');
    if (packageJson.includes(`lib/mcp/${file}`)) {
      continue;
    }

    // Check if imported in other JS files (excluding lib/mcp itself)
    const grepResult = execSync(`grep -r "from.*${fileName}" ${rootDir} --include="*.js" --exclude-dir=lib/mcp`, { encoding: 'utf8' });
    if (grepResult.trim()) {
      continue;
    }

    unused.push(file);
  } catch (error) {
    // If grep fails, assume used
  }
}

if (unused.length === 0) {
  console.log('✅ All tools in lib/mcp are used.');
} else {
  console.log('⚠️ Potentially unused tools:');
  unused.forEach(file => console.log(`  - ${file}`));
}
