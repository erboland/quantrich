import { SITE } from '@/lib/site';
import { getLeaderboard } from '@/lib/leaderboard';
export default function sitemap() {
  const base = ['', '/company', '/leaderboard', '/riemann', '/methodology', '/privacy'].map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: 'daily' }));
  const scans = getLeaderboard().rows.filter((r) => r.ok).map((r) => ({ url: `${SITE.url}/scan/${r.host}`, changeFrequency: 'weekly' }));
  return [...base, ...scans];
}
