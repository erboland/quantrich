import { getScan } from '@/lib/scan-cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COLORS = { 'A+': '#0b7a4b', A: '#0b7a4b', B: '#5a8a12', C: '#b26a00', D: '#c2410c', F: '#d92d20' };

export async function GET(_req, { params }) {
  const { domain } = await params;
  const r = await getScan(decodeURIComponent(domain).replace(/\.svg$/, ''));
  const grade = r.ok ? r.grade : '?';
  const color = COLORS[grade] || '#6b6558';
  const right = r.ok ? (r.harvestable ? 'not yet' : 'post-quantum') : 'unknown';
  const lw = 74, gw = 26, rw = right.length * 6.4 + 16, w = lw + gw + rw;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" role="img" aria-label="Quant.rich ${grade}: ${right}">
<title>Quant.rich ${grade}: ${right}</title>
<rect width="${w}" height="22" rx="4" fill="#0e1116"/>
<rect x="${lw}" width="${gw}" height="22" fill="${color}"/>
<rect x="${lw + gw}" width="${rw}" height="22" fill="#f4f5f7"/><rect x="${w - 4}" width="4" height="22" rx="0" fill="#f4f5f7"/>
<rect x=".5" y=".5" width="${w - 1}" height="21" rx="3.5" fill="none" stroke="#0e1116"/>
<g font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">
<text x="9" y="15" fill="#f4f5f7">quant.rich</text>
<text x="${lw + gw / 2}" y="15" fill="#fff" font-weight="700" text-anchor="middle">${grade}</text>
<text x="${lw + gw + 8}" y="15" fill="#0e1116">${right}</text>
</g></svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=3600' } });
}
