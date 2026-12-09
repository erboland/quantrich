// Export waitlist sign-ups from the private Vercel Blob store.
//   node scripts/waitlist-export.mjs            -> prints a table
//   node scripts/waitlist-export.mjs --csv      -> CSV on stdout (redirect to a file)
//   node scripts/waitlist-export.mjs --delete someone@example.com   -> remove one person (erasure request)
// Reads BLOB_READ_WRITE_TOKEN from the environment or from .env.admin next to package.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { list, get, del } from '@vercel/blob';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env.admin');
if (!process.env.BLOB_READ_WRITE_TOKEN && fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) { const m = /^([A-Z_]+)=(.*)$/.exec(line); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, ''); }
}
if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error('BLOB_READ_WRITE_TOKEN is not set (expected in web/.env.admin).'); process.exit(2); }

const args = process.argv.slice(2);
const di = args.indexOf('--delete');
if (di >= 0) {
  const email = String(args[di + 1] || '').trim().toLowerCase();
  if (!email.includes('@')) { console.error('Usage: --delete someone@example.com'); process.exit(2); }
  const id = crypto.createHash('sha256').update(email).digest('hex').slice(0, 24);
  // every object of this person: early access, call, company check, weekly list and each site alert
  const mine = []; let c;
  do { const page = await list({ prefix: 'waitlist/', cursor: c, limit: 1000 }); mine.push(...page.blobs.map((b) => b.pathname).filter((n) => n.includes(id))); c = page.hasMore ? page.cursor : undefined; } while (c);
  if (mine.length) await del(mine);
  console.log(`Deleted the sign-up for ${email} (if it existed).`);
  process.exit(0);
}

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

if (args.includes('--csv')) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  console.log('email,domain,interest,at,name,company,note,domains');
  for (const e of entries) console.log([e.email, e.domain, e.interest, e.at, e.name, e.company, e.note, (e.domains || []).join(' ')].map(q).join(','));
} else {
  console.log(`${entries.length} sign-up${entries.length === 1 ? '' : 's'}`);
  for (const e of entries) {
    console.log(`  ${String(e.at).slice(0, 16).replace('T', ' ')}  ${String(e.email).padEnd(36)} ${String(e.domain || '-').padEnd(28)} ${e.interest}${e.grade ? ` (was ${e.grade})` : ''}`);
    if (e.name || e.company) console.log(`      ${[e.name, e.company].filter(Boolean).join(', ')}`);
    if (e.note) console.log(`      "${e.note}"`);
    if (e.domains?.length) console.log(`      sites: ${e.domains.join(', ')}`);
  }
  const calls = entries.filter((e) => e.interest === 'call').length;
  if (calls) console.log(`\n${calls} call request${calls === 1 ? '' : 's'} above. Reply to each by email to set a time.`);
}
