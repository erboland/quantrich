import fs from 'node:fs';
import path from 'node:path';
import { RULES, LIBRARIES, RISK_META } from './rules.mjs';

const SKIP_DIRS = new Set(['node_modules', '.git', 'vendor', 'dist', 'build', 'out', 'target', '.next', '.nuxt', '.venv', 'venv', '__pycache__', '.tox', 'coverage', '.terraform', 'Pods', '.gradle', '.idea', '.vscode', 'bower_components', 'third_party', '.cache']);
const SKIP_FILES = /(\.min\.(js|css)|\.map|\.lock|-lock\.json|\.sum|\.svg|\.png|\.jpe?g|\.gif|\.ico|\.pdf|\.zip|\.gz|\.woff2?|\.ttf|\.mp4|\.wasm|\.jar|\.class|\.so|\.dylib|\.dll|\.exe|\.bin)$/i;
const OUR_OUTPUT = new Set(['cbom.json', 'quantrich.sarif', 'QUANTRICH.md']);
const NAMED_NO_EXT = { dockerfile: 'dockerfile', makefile: 'sh', sshd_config: 'conf', ssh_config: 'conf', 'nginx.conf': 'conf', gemfile: 'rb' };
const MAX_BYTES = 1024 * 1024;

function* walk(dir, root, excludes) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const rel = path.relative(root, full).split(path.sep).join('/');
    if (excludes.some((x) => rel === x || rel.startsWith(`${x}/`) || rel.includes(`/${x}/`))) continue;
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* walk(full, root, excludes); }
    else if (e.isFile() && !SKIP_FILES.test(e.name) && !OUR_OUTPUT.has(e.name)) yield { full, rel, name: e.name };
  }
}

const extOf = (name) => NAMED_NO_EXT[name.toLowerCase()] || (name.includes('.') ? name.split('.').pop().toLowerCase() : '');
const global = (re) => new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);

export function scanText(text, rel, name = path.basename(rel)) {
  const ext = extOf(name);
  const findings = [];
  if (text.includes('\u0000')) return findings;
  const lines = text.split('\n');
  const lineStarts = []; let off = 0;
  for (const l of lines) { lineStarts.push(off); off += l.length + 1; }
  const lineOf = (idx) => { let lo = 0, hi = lineStarts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lineStarts[m] <= idx) lo = m; else hi = m - 1; } return lo; };
  for (const rule of RULES) {
    if (rule.exts && !rule.exts.includes(ext)) continue;
    const seen = new Set();
    for (const m of text.matchAll(global(rule.re))) {
      const ln = lineOf(m.index);
      if (seen.has(ln)) continue;
      const line = lines[ln] || '';
      if (/quantrich:ignore/.test(line) || (ln > 0 && /quantrich:ignore-next-line/.test(lines[ln - 1]))) continue;
      if (rule.unless && rule.unless.test(line)) continue;
      seen.add(ln);
      findings.push({ rule: rule.id, risk: rule.risk, algorithm: rule.algorithm, primitive: rule.primitive, title: rule.title, fix: rule.fix, file: rel, line: ln + 1, column: m.index - lineStarts[ln] + 1, match: m[0].trim().slice(0, 80), snippet: line.trim().slice(0, 160) });
    }
  }
  return findings;
}

function scanManifest(text, rel, name) {
  const wanted = LIBRARIES[name];
  if (!wanted) return [];
  const lower = text.toLowerCase();
  return wanted.filter((lib) => new RegExp(`(^|[^a-z0-9_@/.-])${lib.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}([^a-z0-9_-]|$)`, 'm').test(lower)).map((lib) => ({ library: lib, file: rel }));
}

export function scanRepo(root, { excludes = [] } = {}) {
  const abs = path.resolve(root);
  const findings = []; const libraries = []; let files = 0; let bytes = 0;
  for (const f of walk(abs, abs, excludes)) {
    let stat; try { stat = fs.statSync(f.full); } catch { continue; }
    if (stat.size > MAX_BYTES || stat.size === 0) continue;
    let text; try { text = fs.readFileSync(f.full, 'utf8'); } catch { continue; }
    files += 1; bytes += stat.size;
    findings.push(...scanText(text, f.rel, f.name));
    libraries.push(...scanManifest(text, f.rel, f.name));
  }
  findings.sort((a, b) => RISK_META[a.risk].order - RISK_META[b.risk].order || a.file.localeCompare(b.file) || a.line - b.line);
  return summarize({ root: abs, files, bytes, findings, libraries });
}

export function summarize(res) {
  const count = (risk) => res.findings.filter((f) => f.risk === risk).length;
  const counts = { secret: count('secret'), harvest: count('harvest'), weak: count('weak'), forge: count('forge'), pq: count('pq') };
  const vulnerable = counts.harvest + counts.forge;
  // Grade mirrors the website scale: what is exposed, not how many lines.
  let grade, headline;
  if (counts.secret) { grade = 'F'; headline = 'Private keys are committed to this repository.'; }
  else if (counts.harvest && counts.weak) { grade = 'D'; headline = 'Harvestable key exchange plus algorithms that are broken today.'; }
  else if (counts.harvest) { grade = 'C'; headline = 'Classical key exchange or encryption: data is harvestable today.'; }
  else if (counts.weak) { grade = 'C'; headline = 'Algorithms that are broken today.'; }
  else if (counts.forge) { grade = 'B'; headline = 'Only signatures and keys to migrate. Nothing harvestable found.'; }
  else { grade = 'A'; headline = counts.pq ? 'No quantum-vulnerable cryptography found; post-quantum in use.' : 'No quantum-vulnerable cryptography found in source.'; }
  const algorithms = {};
  for (const f of res.findings) { const a = (algorithms[f.algorithm] ||= { algorithm: f.algorithm, risk: f.risk, primitive: f.primitive, fix: f.fix, count: 0, files: new Set() }); a.count += 1; a.files.add(f.file); }
  const inventory = Object.values(algorithms).map((a) => ({ ...a, files: a.files.size })).sort((a, b) => RISK_META[a.risk].order - RISK_META[b.risk].order || b.count - a.count);
  return { ...res, counts, vulnerable, grade, headline, inventory, filesWithFindings: new Set(res.findings.filter((f) => f.risk !== 'pq').map((f) => f.file)).size };
}
