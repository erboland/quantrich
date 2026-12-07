import { ImageResponse } from 'next/og';
import { getScan, normalizeHost } from '@/lib/scan-cache';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Quant.rich result';

const COLORS = { 'A+': ['#0b7a4b', '#dff1e6'], A: ['#0b7a4b', '#dff1e6'], B: ['#5a8a12', '#e9f1d4'], C: ['#a86200', '#f8e9c8'], D: ['#c2410c', '#fbe0d0'], F: ['#d92d20', '#fbd9d5'] };

export default async function Image({ params }) {
  const { domain } = await params;
  const host = normalizeHost(decodeURIComponent(domain)) || 'unknown';
  const r = await getScan(host);
  const grade = r.ok ? r.grade : '?';
  const [fg, bg] = COLORS[grade] || ['#5f6773', '#e8e2d4'];
  const line = !r.ok ? 'Could not be graded' : r.harvestable ? 'Traffic recorded today can be decrypted later.' : 'Post-quantum key exchange is on.';
  const sub = !r.ok ? '' : r.harvestable ? `Key exchange: ${r.keyExchange.selected || 'classical'} · TLS ${r.tlsVersion}` : `Key exchange: ${r.keyExchange.pqGroup} · TLS ${r.tlsVersion}`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#f4f5f7', color: '#0e1116', padding: 64, fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, paddingRight: 48 }}>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 34 }}>
            <div style={{ display: 'flex', width: 46, height: 46, borderRadius: 6, marginRight: 14, background: '#1d3fe0' }} />
            {SITE.name}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: host.length > 26 ? 40 : 54, fontFamily: 'monospace', color: '#3c434d', marginBottom: 18 }}>{r.host || host}</div>
            <div style={{ fontSize: 62, lineHeight: 1.08, letterSpacing: -1.5, display: 'flex' }}>{line}</div>
            <div style={{ fontSize: 28, color: '#5f6773', marginTop: 22, display: 'flex' }}>{sub}</div>
          </div>
          <div style={{ fontSize: 26, color: '#3c434d', display: 'flex' }}>What does your site get? → {new URL(SITE.url).host}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ width: 330, height: 330, borderRadius: 26, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: grade.length > 1 ? 190 : 250, fontWeight: 700, }}>{grade}</div>
        </div>
      </div>
    ),
    size,
  );
}
