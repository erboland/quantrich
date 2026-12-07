import { scanDomain, scanRelated, normalizeHost } from './probe.mjs';

const TTL = 60 * 60 * 1000;
const g = globalThis;
g.__qrCache ||= new Map();
g.__qrInflight ||= new Map();
g.__qrRate ||= new Map();

export { normalizeHost };

export async function getScan(input, { fresh = false } = {}) {
  const host = normalizeHost(input);
  if (!host) return { ok: false, host: String(input || ''), error: 'invalid_host', message: 'Enter a domain like example.com' };
  const hit = g.__qrCache.get(host);
  if (!fresh && hit && Date.now() - hit.at < TTL) return hit.value;
  if (g.__qrInflight.has(host)) return g.__qrInflight.get(host);
  const p = Promise.race([
    scanDomain(host),
    new Promise((res) => setTimeout(() => res({ ok: false, host, error: 'scan_timeout', message: `${host} took too long to answer.` }), 40000)),
  ]).then((value) => {
    // cache successes for an hour, failures for two minutes
    g.__qrCache.set(host, { at: value.ok ? Date.now() : Date.now() - TTL + 120000, value });
    if (g.__qrCache.size > 5000) g.__qrCache.delete(g.__qrCache.keys().next().value);
    return value;
  }).finally(() => g.__qrInflight.delete(host));
  g.__qrInflight.set(host, p);
  return p;
}

export async function getRelated(input) {
  const host = normalizeHost(input);
  if (!host) return [];
  const key = `rel:${host}`;
  const hit = g.__qrCache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = await scanRelated(host);
  g.__qrCache.set(key, { at: Date.now(), value });
  return value;
}

/** Fixed-window limiter: `max` requests per `windowMs` per client address, counted separately per bucket. */
export function rateLimit(req, { max = 30, windowMs = 10 * 60 * 1000, bucket = 'scan' } = {}) {
  const ip = `${bucket}:${(req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local'}`;
  const now = Date.now();
  const e = g.__qrRate.get(ip);
  if (!e || now - e.start > windowMs) { g.__qrRate.set(ip, { start: now, n: 1 }); return { ok: true }; }
  e.n += 1;
  if (g.__qrRate.size > 20000) g.__qrRate.clear();
  return { ok: e.n <= max, retryAfter: Math.ceil((e.start + windowMs - now) / 1000) };
}
