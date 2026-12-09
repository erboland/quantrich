// What to send this week. Nothing is sent from here: it prints who to write to and a draft.
//   node scripts/alerts.mjs          -> grade changes for people who asked about a site, then the weekly switch list
//   node scripts/alerts.mjs --mark   -> also record the alerts as sent, so the same change is not listed again
// Reads BLOB_READ_WRITE_TOKEN from the environment or from .env.admin next to package.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { list, get } from '@vercel/blob';
import { scanDomain } from '../lib/probe.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env.admin');
if (!process.env.BLOB_READ_WRITE_TOKEN && fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) { const m = /^([A-Z_]+)=(.*)$/.exec(line); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, ''); }
}
if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error('BLOB_READ_WRITE_TOKEN is not set (expected in web/.env.admin).'); process.exit(2); }
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://quant.rich').replace(/\/$/, '');
const mark = process.argv.includes('--mark');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isPq = (g) => g === 'A' || g === 'A+';

const entries = [];
let cursor;
do {
  const page = await list({ prefix: 'waitlist/', cursor, limit: 1000 });
  for (const b of page.blobs) {
    const res = await get(b.pathname, { access: 'private', useCache: false });
    if (!res?.stream) continue;
    try { entries.push(JSON.parse(await new Response(res.stream).text())); } catch {}
  }
  cursor = page.hasMore ? page.cursor : undefined;
} while (cursor);

// ---- 1. Site alerts -------------------------------------------------------------------------------------------
// The grade each person last heard about: the one they saw when they signed up, or the one we last wrote to them about.
const stateFile = path.join(root, '.data', 'alerts-sent.json');
const sent = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
const alerts = entries.filter((e) => e.interest === 'alert' && e.domain);
const byDomain = new Map();
for (const e of alerts) { if (!byDomain.has(e.domain)) byDomain.set(e.domain, []); byDomain.get(e.domain).push(e); }

// From this network first; if the site does not answer here, ask the deployed site to scan from its own network.
async function once(domain) {
  let r = await scanDomain(domain).catch(() => null);
  if (!r?.ok) { try { r = await (await fetch(`${SITE}/api/scan?domain=${encodeURIComponent(domain)}`, { signal: AbortSignal.timeout(60000) })).json(); } catch { r = null; } }
  return r?.ok ? r : null;
}
// Same rule as the leaderboard: an A is a positive proof and wins; any other grade must repeat three times.
async function settled(domain) {
  const first = await once(domain);
  if (!first) return null;
  if (isPq(first.grade)) return first.grade;
  const grades = [first.grade];
  for (let n = 0; n < 2; n++) { await sleep(2000); const again = await once(domain); if (!again) continue; if (isPq(again.grade)) return again.grade; grades.push(again.grade); }
  return grades.length === 3 && grades.every((g) => g === grades[0]) ? grades[0] : null;
}

console.log(`Site alerts: ${alerts.length} request${alerts.length === 1 ? '' : 's'} for ${byDomain.size} site${byDomain.size === 1 ? '' : 's'}`);
const changes = []; let unsure = 0;
for (const [domain, people] of byDomain) {
  const now = await settled(domain);
  if (!now) { unsure += 1; console.log(`  ${domain.padEnd(34)} no settled result today, left alone`); continue; }
  const due = people.filter((e) => (sent[`${e.email}|${domain}`] || e.grade || '') !== now && (sent[`${e.email}|${domain}`] || e.grade));
  if (due.length) changes.push({ domain, now, due });
  console.log(`  ${domain.padEnd(34)} ${now.padEnd(3)} ${due.length ? `changed for ${due.length} of ${people.length}` : `no change (${people.length} waiting)`}`);
}
for (const c of changes) {
  const was = [...new Set(c.due.map((e) => sent[`${e.email}|${c.domain}`] || e.grade))].join(' or ');
  console.log(`\n--- ${c.domain}: ${was} -> ${c.now}`);
  console.log(`Write to (BCC): ${c.due.map((e) => e.email).join(', ')}`);
  console.log(`Subject: ${c.domain} ${isPq(c.now) ? 'has switched to post-quantum encryption' : `changed its grade to ${c.now}`}`);
  console.log(`Hello,\n\nYou asked Quant.rich to tell you when ${c.domain} changed. It was ${was}. Today it is ${c.now}.\n${isPq(c.now) ? 'It now picks post-quantum key exchange when your browser offers it.' : 'It has not switched to post-quantum key exchange.'}\n\nThe evidence, and the command to check it yourself: ${SITE}/scan/${c.domain}\n\nThis was the one email you asked for. Reply if you want us to delete your address.`);
  if (mark) for (const e of c.due) sent[`${e.email}|${c.domain}`] = c.now;
}
if (mark && changes.length) { fs.mkdirSync(path.dirname(stateFile), { recursive: true }); fs.writeFileSync(stateFile, JSON.stringify(sent, null, 1)); console.log(`\nRecorded ${changes.reduce((n, c) => n + c.due.length, 0)} alert(s) as sent.`); }
if (!changes.length) console.log(alerts.length ? `  Nothing to send.${unsure ? ` ${unsure} site(s) gave no settled result.` : ''}` : '  Nobody has asked yet.');
else if (!mark) console.log('\nAfter you have sent these, run again with --mark so they are not listed twice.');

// ---- 2. Weekly switch list ------------------------------------------------------------------------------------
const weekly = [...new Set(entries.filter((e) => e.interest === 'weekly').map((e) => e.email))];
const cur = JSON.parse(fs.readFileSync(path.join(root, 'data', 'leaderboard.json'), 'utf8'));
const histDir = path.join(root, 'data', 'history');
const curDay = String(cur.generatedAt).slice(0, 10);
const older = fs.readdirSync(histDir).filter((f) => /^leaderboard-\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(12, 22) < curDay).sort();
// Compare with the scan from about a week earlier: the newest history file that is at least 5 days older, else the oldest we have.
const weekAgo = new Date(new Date(cur.generatedAt).getTime() - 5 * 864e5).toISOString().slice(0, 10);
const baseName = older.filter((f) => f.slice(12, 22) <= weekAgo).pop() || older[0];
const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
console.log(`\nWeekly switch list: ${weekly.length} reader${weekly.length === 1 ? '' : 's'}`);
if (!baseName) console.log('  No earlier scan in data/history to compare with.');
else {
  const base = JSON.parse(fs.readFileSync(path.join(histDir, baseName), 'utf8'));
  const prev = new Map(base.results.map((r) => [r.domain, r]));
  const fin = cur.results.filter((r) => r.ok && r.category !== 'bench');
  const pq = fin.filter((r) => r.keyExchange.pqPreferred);
  const moved = fin.filter((r) => { const p = prev.get(r.domain); return p?.ok && !p.keyExchange.pqPreferred && r.keyExchange.pqPreferred; });
  const back = fin.filter((r) => { const p = prev.get(r.domain); return p?.ok && p.keyExchange.pqPreferred && !r.keyExchange.pqPreferred; });
  const notYet = fin.filter((r) => !r.keyExchange.pqPreferred);
  console.log(`  Comparing ${day(base.generatedAt)} with ${day(cur.generatedAt)}: ${moved.length} switched, ${back.length} went back.`);
  if (weekly.length) console.log(`  Write to (BCC): ${weekly.join(', ')}`);
  console.log(`\nSubject: The switch list, ${day(cur.generatedAt)}: ${moved.length ? `${moved.map((r) => r.name).join(', ')} switched` : `${notYet.length} still have not switched`}`);
  console.log(`Hello,\n\nScan of ${day(cur.generatedAt)}: ${pq.length} of ${fin.length} big finance sites have switched to post-quantum key exchange. ${notYet.length} have not.\n`);
  console.log(moved.length ? `Switched since ${day(base.generatedAt)}:\n${moved.map((r) => `- ${r.name} (${prev.get(r.domain).grade} to ${r.grade}) ${SITE}/scan/${r.host}`).join('\n')}\n` : `Nobody switched since ${day(base.generatedAt)}.\n`);
  if (back.length) console.log(`Went back:\n${back.map((r) => `- ${r.name} (${prev.get(r.domain).grade} to ${r.grade}) ${SITE}/scan/${r.host}`).join('\n')}\n`);
  console.log(`Still not switched:\n${notYet.map((r) => `- ${r.name} (${r.grade})`).join('\n')}\n\nEvery row, with the command to check it: ${SITE}/leaderboard\n\nReply to this email to stop getting the list.`);
}
process.exit(0);
