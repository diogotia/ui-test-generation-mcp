#!/usr/bin/env node
/**
 * @deprecated Use `record-scenario-header-video.js`. This entry re-exports the same API.
 */
import { fileURLToPath } from 'url';
import { runCli } from './record-scenario-header-video.js';

export * from './record-scenario-header-video.js';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.warn('record-neighborhood-header-video.js is deprecated; use record-scenario-header-video.js');
  runCli().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
