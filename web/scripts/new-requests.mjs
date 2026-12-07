// Which sign-ups and call requests have arrived since the owner was last told?
//   node scripts/new-requests.mjs          -> prints "NONE", or the new entries as plain text ready to paste into an email
//   node scripts/new-requests.mjs --mark   -> records the entries the last plain run printed as "told"
// State lives in web/.data/notified.json (not deployed, not committed). Reads BLOB_READ_WRITE_TOKEN from web/.env.admin.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { list, get } from '@vercel/blob';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env.admin');
if (!process.env.BLOB_READ_WRITE_TOKEN && fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) { const m = /^([A-Z_]+)=(.*)$/.exec(line); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, ''); }
}
if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error('ERROR: BLOB_READ_WRITE_TOKEN is not set (expected in web/.env.admin).'); process.exit(2); }

const stateFile = path.join(root, '.data', 'notified.json');
let seen = [];
try { seen = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch {}
const told = new Set(seen);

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
entries.sort((a, b) => String(a.at).localeCompare(String(b.at)));
const key = (e) => `${e.interest}|${e.email}|${e.at}`;

const pendingFile = path.join(root, '.data', 'pending.json');
if (process.argv.includes('--mark')) {
  // Mark only what the last plain run printed, so a request that arrives in between is not skipped.
  let pending = [];
  try { pending = JSON.parse(fs.readFileSync(pendingFile, 'utf8')); } catch {}
  const live = new Set(entries.map(key));
  const next = [...new Set([...seen, ...pending])].filter((k) => live.has(k));
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(next));
  try { fs.unlinkSync(pendingFile); } catch {}
  console.log(`MARKED ${pending.length}`);
  process.exit(0);
}

const fresh = entries.filter((e) => !told.has(key(e)));
if (!fresh.length) { console.log('NONE'); process.exit(0); }
fs.mkdirSync(path.dirname(pendingFile), { recursive: true });
fs.writeFileSync(pendingFile, JSON.stringify(fresh.map(key)));
const calls = fresh.filter((e) => e.interest === 'call');
const others = fresh.filter((e) => e.interest !== 'call');
const when = (e) => `${String(e.at).slice(0, 16).replace('T', ' ')} UTC`;
const out = [];
out.push(`SUBJECT: quant.rich: ${calls.length ? `${calls.length} new call request${calls.length === 1 ? '' : 's'}` : `${others.length} new sign-up${others.length === 1 ? '' : 's'}`}${calls.length && others.length ? ` and ${others.length} sign-up${others.length === 1 ? '' : 's'}` : ''}`);
out.push('');
if (calls.length) {
  out.push('CALL REQUESTS (reply to each by email to set a time)');
  for (const e of calls) {
    out.push('');
    out.push(`${[e.name, e.company].filter(Boolean).join(', ')}`);
    out.push(`${e.email}`);
    if (e.note) out.push(`"${e.note}"`);
    out.push(`received ${when(e)}`);
  }
  out.push('');
}
if (others.length) {
  out.push('SIGN-UPS');
  for (const e of others) {
    out.push('');
    out.push(`${e.email}  (${e.interest === 'company' ? 'wants monitoring' : e.interest})`);
    if (e.domain) out.push(`site: ${e.domain}`);
    if (e.domains?.length) out.push(`sites checked: ${e.domains.join(', ')}`);
    out.push(`received ${when(e)}`);
  }
}
console.log(out.join('\n'));
