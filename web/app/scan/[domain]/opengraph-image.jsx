import { ImageResponse } from 'next/og';
import { getScan, normalizeHost } from '@/lib/scan-cache';
import { SITE } from '@/lib/site';
import { OG, OgBrand, OgLattice, ogCanvas, gradeFill } from '@/lib/og-parts';

export const runtime = 'nodejs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Quant.rich result';

export default async function Image({ params }) {
  const { domain } = await params;
  const host = normalizeHost(decodeURIComponent(domain)) || 'unknown';
  const r = await getScan(host);
  const grade = r.ok ? r.grade : '?';
  const line = !r.ok ? 'Could not be graded' : r.harvestable ? 'Traffic recorded today can be decrypted later.' : 'Post-quantum key exchange is on.';
  const sub = !r.ok ? '' : r.harvestable ? `Key exchange: ${r.keyExchange.selected || 'classical'} · TLS ${r.tlsVersion}` : `Key exchange: ${r.keyExchange.pqGroup} · TLS ${r.tlsVersion}`;
  return new ImageResponse(
    (
      <div style={ogCanvas}>
        <OgLattice />
        <div style={{ display: 'flex', width: '100%', height: '100%', padding: '56px 60px', position: 'relative' }}>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, paddingRight: 48 }}>
            <OgBrand name={SITE.name} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', fontSize: host.length > 26 ? 34 : 44, fontFamily: 'monospace', color: OG.ink2, marginBottom: 18 }}>{r.host || host}</div>
              <div style={{ fontSize: 58, lineHeight: 1.08, letterSpacing: -2, display: 'flex' }}>{line}</div>
              <div style={{ fontSize: 26, color: OG.ink3, marginTop: 22, display: 'flex' }}>{sub}</div>
            </div>
            <div style={{ fontSize: 26, color: OG.ink2, display: 'flex' }}>What does your site get? {new URL(SITE.url).host}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ width: 320, height: 320, borderRadius: 40, background: gradeFill(grade), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: grade.length > 1 ? 180 : 230, boxShadow: '0 28px 60px -24px rgba(11,13,18,0.35)' }}>{grade}</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
