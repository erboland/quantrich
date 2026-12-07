import { ImageResponse } from 'next/og';
import { getLeaderboard } from '@/lib/leaderboard';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-static';
const size = { width: 1200, height: 630 };

// The home share image. It lives at /og (not the opengraph-image file convention) so the layout can put the scan date
// in its address: link previews on LinkedIn and X then refresh whenever the leaderboard is re-scanned.
export function GET() {
  const lb = getLeaderboard();
  const s = lb.stats;
  const scanned = new Date(lb.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f4f5f7', color: '#0e1116', padding: 64, fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 34 }}>
          <div style={{ display: 'flex', width: 46, height: 46, borderRadius: 6, marginRight: 14, background: '#1d3fe0' }} />
          {SITE.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 78, lineHeight: 1.04, letterSpacing: -2.5, display: 'flex' }}>We graded {s.finance} of the biggest names in finance.</div>
          <div style={{ fontSize: 78, lineHeight: 1.04, letterSpacing: -2.5, color: '#d92d20', display: 'flex' }}>{s.notYet} have not switched to</div>
          <div style={{ fontSize: 78, lineHeight: 1.04, letterSpacing: -2.5, color: '#d92d20', display: 'flex' }}>post-quantum encryption.</div>
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: '#3c434d', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex' }}>Scanned {scanned}</div>
          <div style={{ display: 'flex' }}>Check any site in 5 seconds</div>
        </div>
      </div>
    ),
    size,
  );
}
