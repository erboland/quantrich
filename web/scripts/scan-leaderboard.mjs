// Scan every leaderboard target, cross-check with OpenSSL when available, write data/leaderboard.json
//   node scripts/scan-leaderboard.mjs [--only bank] [--concurrency 8]
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scanDomain, scanHost, resolveLandingInfo, tlsAlive } from '../lib/probe.mjs';
import { TARGETS, CATEGORIES } from '../data/targets.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const only = arg('only', null);
const conc = Number(arg('concurrency', 8));
const OPENSSL = [process.env.OPENSSL_BIN, '/opt/homebrew/opt/openssl@3.5/bin/openssl', '/opt/homebrew/opt/openssl@3/bin/openssl', 'openssl'].filter(Boolean).find((p) => p === 'openssl' || fs.existsSync(p));

function opensslCheck(host, ip) {
  return new Promise((resolve) => {
    const child = execFile(OPENSSL, ['s_client', '-connect', `${ip}:443`, '-servername', host, '-groups', 'X25519MLKEM768:X25519:P-256:P-384', '-tls1_3'], { timeout: 9000 }, (err, stdout, stderr) => {
      const out = `${stdout}\n${stderr}`;
      const neg = /Negotiated TLS1\.3 group:\s*(\S+)/.exec(out)?.[1];
      const tmp = /(?:Peer|Server) Temp Key:\s*([^\n]+)/.exec(out)?.[1];
      if (neg && neg !== '<NULL>') return resolve({ tls13: true, group: neg, pq: /MLKEM/i.test(neg) });
      if (tmp && !/NULL/.test(tmp)) return resolve({ tls13: true, group: tmp.trim(), pq: false });
      if (neg === '<NULL>' || /NULL/.test(tmp || '')) return resolve({ tls13: false, group: null, pq: false });
      if (/alert protocol version|tlsv1 alert|handshake failure|no protocols available|wrong version/i.test(out)) return resolve({ tls13: false, group: null, pq: false });
      resolve(null);
    });
    child.stdin?.end();
  });
}
const ORDER = { 'A+': 0, A: 1, B: 2, C: 3, D: 4, F: 5 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Leaderboard-grade scan of one organisation. Stricter than a user scan:
 *  - grade the host visitors land on; if the redirect could not be confirmed, grade apex and www and keep the better one
 *  - any result that is not an A is scanned two more times; all three must agree, and a single A wins
 *    (an A is a positive proof: the server really did pick a post-quantum group)
 */
async function scanStrict(domain) {
  const apex = domain.replace(/^www\./, '');
  let [ra, rw] = await Promise.all([tlsAlive(apex), tlsAlive(`www.${apex}`)]);
  if (!ra && !rw) { await sleep(1000); [ra, rw] = await Promise.all([tlsAlive(apex), tlsAlive(`www.${apex}`)]); }
  if (!ra && !rw) return { ok: false, host: domain, error: 'unreachable', message: 'Did not answer a TLS hello from the scanner network.' };
  const info = (await resolveLandingInfo(domain, { family: true })) || { host: domain, confirmed: false };
  const candidates = [...new Set([info.host, ...(info.confirmed ? [] : [`www.${apex}`, apex])])];
  let best = null;
  for (const h of candidates) {
    const r = await scanHost(h);
    if (r.ok && (!best || !best.ok || ORDER[r.grade] < ORDER[best.grade])) best = r;
    else if (!best) best = r;
    if (r.ok && r.grade === 'A') break;
  }
  if (!best.ok && info.confirmed) { // landing host failed TLS: fall back to apex / www
    for (const h of [`www.${apex}`, apex].filter((x) => x !== info.host)) { const r = await scanHost(h); if (r.ok) { best = r; break; } }
  }
  if (!best.ok) return { ...best, requested: domain };
  const grades = [best.grade];
  if (best.grade !== 'A' && best.grade !== 'A+') {
    for (let n = 0; n < 2; n++) {
      await sleep(2500);
      const again = await scanHost(best.host);
      if (!again.ok) continue;
      grades.push(again.grade);
      if (ORDER[again.grade] < ORDER[best.grade]) best = again;
    }
    const final = grades.filter((g) => g === best.grade).length;
    if (grades.length < 2) return { ok: false, host: best.host, error: 'inconsistent', message: 'Could not repeat the measurement.', requested: domain };
    if (best.grade !== 'A' && final !== grades.length) return { ok: false, host: best.host, error: 'inconsistent', message: `Repeated scans disagreed (${grades.join(', ')}).`, requested: domain };
  }
  return { ...best, requested: domain, runs: grades.length, landingConfirmed: info.confirmed };
}

const file = path.join(root, 'data', only ? `leaderboard.${only}.json` : 'leaderboard.json');
// --failed : re-scan only the entries that failed last time and merge into the existing file
// --via URL: scan through a deployed Quant.rich API (so the scan originates from that server's network)
const failedOnly = args.includes('--failed');
const via = arg('via', null);
const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
const prevFailed = new Set((previous?.results || []).filter((r) => !r.ok).map((r) => r.domain));
const targets = TARGETS.filter((t) => (!only || t.category === only) && (!failedOnly || prevFailed.has(t.domain)));
const results = [];
async function viaOnce(domain) {
  try {
    const res = await fetch(`${via.replace(/\/$/, '')}/api/scan?domain=${encodeURIComponent(domain)}&fresh=1`, { headers: { 'x-quantrich-token': process.env.SCAN_ADMIN_TOKEN || '' }, signal: AbortSignal.timeout(60000) });
    return await res.json();
  } catch (e) { return { ok: false, host: domain, error: 'via_failed', message: String(e.message) }; }
}
// Same rule as local scans: a non-A result must repeat identically three times; a single A wins.
async function scanVia(domain) {
  let best = await viaOnce(domain);
  if (!best.ok) return best;
  const grades = [best.grade];
  if (best.grade !== 'A' && best.grade !== 'A+') {
    for (let n = 0; n < 2; n++) {
      await sleep(2500);
      const again = await viaOnce(best.host);
      if (!again.ok) continue;
      grades.push(again.grade);
      if (ORDER[again.grade] < ORDER[best.grade]) best = again;
    }
    if (grades.length < 2 || (best.grade !== 'A' && grades.some((g) => g !== best.grade))) return { ok: false, host: best.host, error: 'inconsistent', message: `Repeated scans disagreed (${grades.join(', ')}).`, requested: domain };
  }
  return { ...best, requested: domain, runs: grades.length, vantage: 'server' };
}
const scanOne = (d) => (via ? scanVia(d) : scanStrict(d));
let i = 0;
async function worker() {
  while (i < targets.length) {
    const t = targets[i++];
    const hard = (p, ms, fallback) => Promise.race([p, new Promise((res) => setTimeout(() => res(fallback), ms))]);
    const fail = { ok: false, host: t.domain, error: 'scan_timeout', message: 'Scan timed out.' };
    let r = await hard(scanOne(t.domain), 150000, fail);
    if (!r.ok && r.error !== 'unreachable' && r.error !== 'inconsistent') { await sleep(1500); r = await hard(scanOne(t.domain), 150000, fail); }
    let check = null;
    if (!via && r.ok) check = await hard(opensslCheck(r.host, r.ip), 12000, null);
    const agrees = check ? (check.pq === r.keyExchange.pqPreferred && check.tls13 === (r.tlsVersion === '1.3')) : null;
    results.push({ ...t, ...r, opensslCheck: check, crossChecked: agrees });
    const tag = r.ok ? `${r.grade.padEnd(2)} TLS${r.tlsVersion} ${String(r.keyExchange.selected).padEnd(24)} ${agrees === false ? '!! MISMATCH openssl=' + JSON.stringify(check) : agrees ? 'ok' : ''}` : `-- ${r.error} ${r.detail || ''}`;
    console.log(`${String(results.length).padStart(3)}/${targets.length} ${t.domain.padEnd(26)} -> ${(r.host || '').padEnd(30)} ${tag}`);
  }
}
await Promise.all(Array.from({ length: conc }, worker));

if (failedOnly && previous) {
  const fresh = new Map(results.map((r) => [r.domain, r]));
  const merged = previous.results.map((r) => (fresh.get(r.domain)?.ok ? fresh.get(r.domain) : r));
  results.length = 0; results.push(...merged);
}
const order = new Map(TARGETS.map((t, n) => [t.domain, n]));
results.sort((a, b) => order.get(a.domain) - order.get(b.domain));
const out = { generatedAt: new Date().toISOString(), scanner: 'quantrich-probe/1.0', vantage: process.env.QGRADE_VANTAGE || (results.some((r) => r.vantage === 'server') && results.some((r) => r.vantage !== 'server') ? 'two vantage points; rows marked "server" were scanned from the site host, the rest from a second network' : 'single vantage point'), categories: CATEGORIES, results };
fs.writeFileSync(file, JSON.stringify(out, null, 1));
const ok = results.filter((r) => r.ok);
const by = (g) => ok.filter((r) => r.grade === g).length;
console.log(`\nwrote ${file}\nscanned ${results.length}, graded ${ok.length}: A+ ${by('A+')}  A ${by('A')}  B ${by('B')}  C ${by('C')}  D ${by('D')}  F ${by('F')}  | unreachable ${results.length - ok.length} | openssl mismatches ${results.filter((r) => r.crossChecked === false).length}`);

process.exit(0);
