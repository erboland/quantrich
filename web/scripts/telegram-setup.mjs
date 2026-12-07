// Helper for the Telegram notifications on the live site.
//   node scripts/telegram-setup.mjs          -> is the bot token set, and which chats have written to the bot
//   node scripts/telegram-setup.mjs --test   -> send a test notification
// Reads SCAN_ADMIN_TOKEN from web/.env.admin. Never prints a token.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env.admin');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) { const m = /^([A-Z_]+)=(.*)$/.exec(line); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, ''); }
}
const admin = process.env.SCAN_ADMIN_TOKEN;
if (!admin) { console.error('SCAN_ADMIN_TOKEN is not set (expected in web/.env.admin).'); process.exit(2); }
const base = (process.env.SITE || 'https://quant.rich').replace(/\/$/, '');
const test = process.argv.includes('--test');

const open = await fetch(`${base}/api/admin/telegram`);
console.log(`without the admin token: HTTP ${open.status} (should be 404)`);
const res = await fetch(`${base}/api/admin/telegram`, { method: test ? 'POST' : 'GET', headers: { 'x-quantrich-token': admin } });
console.log(`with the admin token: HTTP ${res.status}`);
console.log(JSON.stringify(await res.json().catch(() => ({})), null, 2));
