#!/usr/bin/env node
// quantrich — find quantum-vulnerable cryptography in a codebase and write the inventory.
import fs from 'node:fs';
import path from 'node:path';
import { scanRepo } from '../lib/scan.mjs';
import { toConsole, toMarkdown, toCbom, toSarif } from '../lib/report.mjs';

const HELP = `quantrich [path] [options]

  Finds RSA, elliptic-curve and other quantum-vulnerable cryptography in source code and
  configuration, and writes a cryptographic inventory.

Options
  --out <dir>        where to write cbom.json, quantrich.sarif and QUANTRICH.md (default: the scanned path)
  --no-write         print only, write no files
  --json             print the full result as JSON instead of the summary
  --fail-on <level>  exit 1 if findings at or above: critical | high | medium   (default: never)
  --exclude <path>   skip a path (repeatable), e.g. --exclude test --exclude docs
  -h, --help         show this help

Suppress one line with a comment containing  quantrich:ignore
`;

const argv = process.argv.slice(2);
if (argv.includes('-h') || argv.includes('--help')) { process.stdout.write(HELP); process.exit(0); }
const opt = { out: null, write: true, json: false, failOn: null, excludes: [], target: '.' };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--out') opt.out = argv[++i];
  else if (a === '--no-write') opt.write = false;
  else if (a === '--json') opt.json = true;
  else if (a === '--fail-on') opt.failOn = argv[++i];
  else if (a === '--exclude') opt.excludes.push(String(argv[++i] || '').replace(/^\.?\//, '').replace(/\/$/, ''));
  else if (a.startsWith('-')) { process.stderr.write(`Unknown option ${a}\n\n${HELP}`); process.exit(2); }
  else opt.target = a;
}
if (opt.failOn && !['critical', 'high', 'medium'].includes(opt.failOn)) { process.stderr.write('--fail-on must be critical, high or medium\n'); process.exit(2); }
if (!fs.existsSync(opt.target) || !fs.statSync(opt.target).isDirectory()) { process.stderr.write(`Not a directory: ${opt.target}\n`); process.exit(2); }

const res = scanRepo(opt.target, { excludes: opt.excludes });
const name = path.basename(path.resolve(opt.target));

if (opt.json) process.stdout.write(JSON.stringify({ ...res, root: undefined }, null, 2) + '\n');
else process.stdout.write(toConsole(res));

if (opt.write) {
  const dir = path.resolve(opt.out || opt.target);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'cbom.json'), JSON.stringify(toCbom(res, { name }), null, 2));
  fs.writeFileSync(path.join(dir, 'quantrich.sarif'), JSON.stringify(toSarif(res), null, 2));
  fs.writeFileSync(path.join(dir, 'QUANTRICH.md'), toMarkdown(res, { repo: name }));
  if (!opt.json) process.stdout.write(`  wrote cbom.json, quantrich.sarif, QUANTRICH.md → ${path.relative(process.cwd(), dir) || '.'}\n\n`);
}
if (process.env.GITHUB_STEP_SUMMARY) { try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, toMarkdown(res, { repo: name })); } catch {} }
if (process.env.GITHUB_OUTPUT) { try { fs.appendFileSync(process.env.GITHUB_OUTPUT, `grade=${res.grade}\nvulnerable=${res.vulnerable}\nharvestable=${res.counts.harvest}\n`); } catch {} }

const c = res.counts;
const fail = opt.failOn === 'critical' ? c.secret : opt.failOn === 'high' ? c.secret + c.harvest + c.weak : opt.failOn === 'medium' ? c.secret + c.harvest + c.weak + c.forge : 0;
process.exit(fail ? 1 : 0);
