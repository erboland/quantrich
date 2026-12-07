import { getRelated, rateLimit } from '@/lib/scan-cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req) {
  const rl = rateLimit(req, { bucket: 'related' });
  if (!rl.ok) return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  const domain = new URL(req.url).searchParams.get('domain') || '';
  const hosts = await getRelated(domain);
  return Response.json({ ok: true, hosts }, { headers: { 'Cache-Control': 'public, s-maxage=3600' } });
}
