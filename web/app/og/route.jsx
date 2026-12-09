import { ImageResponse } from 'next/og';
import { getLeaderboard } from '@/lib/leaderboard';
import { SITE } from '@/lib/site';
import { OG, OgBrand, OgLattice, ogCanvas, gradeFill } from '@/lib/og-parts';

export const runtime = 'nodejs';
export const dynamic = 'force-static';
const size = { width: 1200, height: 630 };

// The home share image. It lives at /og (not the opengraph-image file convention) so the layout can put the scan date
// in its address: link previews on LinkedIn and X then refresh whenever the leaderboard is re-scanned.
export function GET() {
  const lb = getLeaderboard();
  const s = lb.stats;
  const scanned = new Date(lb.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  // The same well-known names as the site hero, with whatever the latest scan found.
  const rows = ['chase.com', 'hsbc.com', 'citi.com', 'goldmansachs.com', 'stripe.com']
    .map((d) => lb.rows.find((r) => r.domain === d)).filter((r) => r && r.ok);
  const h = { fontSize: 56, lineHeight: 1.08, letterSpacing: -2, display: 'flex' };
  return new ImageResponse(
    (
      <div style={ogCanvas}>
        <OgLattice />
        <div style={{ display: 'flex', width: '100%', height: '100%', padding: '56px 60px', position: 'relative' }}>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 640 }}>
            <OgBrand name={SITE.name} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={h}>We graded {s.finance} of the</div>
              <div style={h}>biggest names in finance.</div>
              <div style={{ ...h, color: OG.red, marginTop: 10 }}>{s.notYet} have not switched to</div>
              <div style={{ ...h, color: OG.red }}>post-quantum encryption.</div>
            </div>
            <div style={{ display: 'flex', fontSize: 26, color: OG.ink2 }}>Check any site in 5 seconds</div>
          </div>
          <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 400, background: '#fff', border: `1px solid ${OG.rule}`, borderRadius: 18, boxShadow: '0 24px 60px -24px rgba(11,13,18,0.30)', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 24px', borderBottom: `1px solid ${OG.rule}`, fontSize: 21, color: OG.ink }}>
                <div style={{ display: 'flex' }}>Finance leaderboard</div>
                <div style={{ display: 'flex', fontSize: 18, color: OG.ink3 }}>{scanned}</div>
              </div>
              {rows.map((r, i) => (
                <div key={r.domain} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px 24px', borderTop: i ? '1px solid #eef0f3' : 'none', fontSize: 27 }}>
                  <div style={{ display: 'flex' }}>{r.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, borderRadius: 8, background: gradeFill(r.grade), color: '#fff', fontSize: 27 }}>{r.grade}</div>
                </div>
              ))}
              <div style={{ display: 'flex', padding: '16px 24px', borderTop: `1px solid ${OG.rule}`, background: OG.paper2, fontSize: 20, color: OG.ink2 }}>{s.pq} of {s.finance} switched. {s.notYet} not yet.</div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
