import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { put } from '@vercel/blob';
import { rateLimit } from '@/lib/scan-cache';
import { WAITLIST_ENABLED } from '@/lib/site';
import { notifyTelegram, describeEntry } from '@/lib/notify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Where sign-ups go, in order:
//   1. Vercel Blob (private store) when BLOB_READ_WRITE_TOKEN is set: one small JSON object per sign-up.
//      Read them back with:  node scripts/waitlist-export.mjs
//   2. WAITLIST_WEBHOOK_URL (Slack/Zapier/Make/CRM) when set: also notified.
//   3. Neither, running locally: appended to .data/waitlist.jsonl.
export async function POST(req) {
  if (!WAITLIST_ENABLED) return Response.json({ ok: false, message: 'Sign-up opens shortly.' }, { status: 503 });
  const rl = rateLimit(req, { max: 8, windowMs: 600000, bucket: 'waitlist' });
  if (!rl.ok) return Response.json({ ok: false, message: 'Too many attempts. Try again later.' }, { status: 429 });
  let body = {};
  try { body = await req.json(); } catch {}
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  const domain = String(body.domain || '').trim().toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 253);
  const interest = String(body.interest || 'report').replace(/[^a-z0-9_-]/gi, '').slice(0, 40);
  // Extra fields from "Check my company" (domains) and "Book a call" (name, company, note). All optional elsewhere.
  const clip = (v, n) => String(v || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
  // The grade a visitor saw when they asked to be told about a change ("alert").
  const grade = /^(A\+|[A-DF])$/.test(String(body.grade || '')) ? String(body.grade) : '';
  const name = clip(body.name, 120);
  const company = clip(body.company, 160);
  const note = clip(body.note, 1000);
  const domains = Array.isArray(body.domains) ? [...new Set(body.domains.map((d) => String(d || '').toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 253)).filter(Boolean))].slice(0, 50) : [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return Response.json({ ok: false, message: 'That email address does not look right.' }, { status: 400 });
  if (interest === 'alert' && !domain) return Response.json({ ok: false, message: 'Which site should we watch?' }, { status: 400 });
  if (interest === 'call' && (!name || !company)) return Response.json({ ok: false, message: 'Please add your name and company.' }, { status: 400 });
  const entry = { email, domain, interest, at: new Date().toISOString(), ...(name && { name }), ...(company && { company }), ...(note && { note }), ...(domains.length && { domains }), ...(interest === 'alert' && grade && { grade }) };
  try {
    let stored = false;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      // keyed by a hash of the address, so signing up twice overwrites instead of duplicating
      const id = crypto.createHash('sha256').update(email).digest('hex').slice(0, 24);
      // call requests and company checks get their own object, so they never overwrite an early-access sign-up
      // alerts are one object per person and site; the weekly list has its own object too
      const site = crypto.createHash('sha256').update(domain).digest('hex').slice(0, 12);
      const key = interest === 'alert' ? `waitlist/alert-${id}-${site}.json`
        : interest === 'call' || interest === 'company' || interest === 'weekly' ? `waitlist/${interest}-${id}.json` : `waitlist/${id}.json`;
      await put(key, JSON.stringify(entry), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
      stored = true;
    }
    if (process.env.WAITLIST_WEBHOOK_URL) {
      const r = await fetch(process.env.WAITLIST_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `Quant.rich ${interest === 'call' ? 'CALL REQUEST' : 'sign-up'}: ${name ? name + ', ' : ''}${email}${company ? ', ' + company : ''} (${domain || (domains.length ? domains.length + ' sites' : 'no domain')}) [${interest}]${note ? ': ' + note : ''}`, ...entry }) });
      if (!r.ok && !stored) throw new Error(`webhook ${r.status}`);
      stored = true;
    }
    if (!stored) {
      const dir = path.join(process.cwd(), '.data');
      await fs.mkdir(dir, { recursive: true });
      await fs.appendFile(path.join(dir, 'waitlist.jsonl'), JSON.stringify(entry) + '\n');
    }
  } catch (e) {
    console.error('waitlist store failed', e?.message || e);
    return Response.json({ ok: false, message: 'Could not save that right now. Please try again.' }, { status: 500 });
  }
  // Saved. Now tell the owner. A failed notification never fails the sign-up.
  await notifyTelegram(describeEntry(entry));
  return Response.json({ ok: true });
}
