# Crawler Run Project

This guide documents the current `generate-tools-with-crowl-count` project workflow and the latest improvements.

## Correct `prod71` Project Command

Use this exact command (no trailing spaces after `\`):

```bash
npm run generate-tools-with-crowl-count -- \
  --project prod71 \
  --base-url "https://example.com/" \
  --fanout-concurrency 7 \
  --scan-concurrency 7 \
  --reuse-fanout-cache 1 \
  --fanout-seed-limit 75 \
  --fanout-link-limit 75 \
  --fanout-log-every 10 \
  --run-limit 100
```

## Important Shell Note

In multiline zsh/bash commands:
- `\` must be the last character on the line.
- `--project prod71 \ ` (backslash + space) can break the command.

## What Changed

Runner: `lib/mcp/run-generation-tools-with-crowl-count.js`

1. Added internal scan parallelism:
- `--scan-concurrency <n>`
- Passed to `scan_linked_content` in root crawl and fanout seed crawls.

2. Added fanout progress visibility:
- Initial seed count
- Seed limit and per-seed link limit
- Concurrency values
- Per-seed progress with cumulative totals
- Batch progress summaries

3. Simplified CLI argument parsing:
- Centralized readers (`readString`, `readNumber`, `readBool`)
- Safer defaults and minimums
- Strict boolean parsing

4. Added log throttling:
- `--fanout-log-every <n>` (default: `1`)
- Use `10` or `20` to reduce console overhead for large runs.

## Parameter Guidance

- `--fanout-concurrency`: how many fanout seeds run in parallel.
- `--scan-concurrency`: crawl parallelism inside each seed scan.
- `--fanout-seed-limit`: max seeds to fanout from merged URLs.
- `--fanout-link-limit`: max links found per seed scan.
- `--run-limit`: max links to run full generation cycle on.
- `--reuse-fanout-cache`: `1` use previous seed scan cache; `0` force fresh fanout scan.

## Fast and Stable Presets

### Balanced

```bash
--fanout-concurrency 8 --scan-concurrency 8 --fanout-log-every 10
```

### Faster (watch for throttling/timeouts)

```bash
--fanout-concurrency 12 --scan-concurrency 12 --fanout-log-every 20
```

## Typical Output Interpretation

- `fanout seeds (initial): X`: seeds from initial crawl before fanout expansion.
- `fanout new URLs total: Y`: new URLs discovered by fanout.
- `merged total: Z`: total unique URLs after merge.
- `run-limit enabled: processing first N of Z`: full generation will run for only `N` links.
