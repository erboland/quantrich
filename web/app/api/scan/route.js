import { getScan, rateLimit } from '@/lib/scan-cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const domain = searchParams.get('domain') || '';
  // Cache-bypassing scans are for the leaderboard job only: they need the admin token.
  const token = process.env.SCAN_ADMIN_TOKEN;
  const fresh = searchParams.get('fresh') === '1' && !!token && req.headers.get('x-quantrich-token') === token;
  const rl = rateLimit(req, fresh ? { max: 400, windowMs: 600000, bucket: 'fresh' } : undefined);
  if (!rl.ok) return Response.json({ ok: false, error: 'rate_limited', message: 'Too many scans from your network. Try again in a few minutes.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  const result = await getScan(domain, { fresh });
  const status = result.ok ? 200 : result.error === 'invalid_host' || result.error === 'private_address' ? 400 : 200;
  return Response.json(result, { status, headers: { 'Cache-Control': result.ok && !searchParams.has('fresh') ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'no-store', 'Access-Control-Allow-Origin': '*' } });
}
