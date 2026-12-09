import './globals.css';
import Link from 'next/link';
import { Sofia_Sans_Extra_Condensed, IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google';
import { SITE } from '@/lib/site';
import LogoMark from '@/components/LogoMark';
import { Analytics } from '@vercel/analytics/next';
import { getLeaderboard } from '@/lib/leaderboard';

// Type roles: Plex Sans for reading, Plex Mono for evidence, the condensed face only for the logo, grade letters and big counts.
const display = Sofia_Sans_Extra_Condensed({ subsets: ['latin', 'cyrillic'], weight: ['800', '900'], variable: '--font-display', display: 'swap' });
const sans = IBM_Plex_Sans({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' });
const mono = IBM_Plex_Mono({ subsets: ['latin', 'cyrillic'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' });

// The share image's address carries the scan date and the two headline numbers, so a re-scan gives it a new address.
const lb = getLeaderboard();
const OG = `/og?v=d2-${String(lb.generatedAt).slice(0, 10)}-${lb.stats.finance}-${lb.stats.notYet}`;

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: has your bank switched to post-quantum encryption?`, template: `%s · ${SITE.name}` },
  description: 'Free 5-second check: has a site switched to post-quantum encryption, or can its traffic be recorded today and decrypted later? With a public leaderboard of the biggest banks, exchanges and payment companies.',
  openGraph: { siteName: SITE.name, type: 'website', images: [{ url: OG, width: 1200, height: 630, alt: `${SITE.name}: has your bank switched to post-quantum encryption?` }] },
  twitter: { card: 'summary_large_image', site: SITE.xHandle || undefined, images: [OG] },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <header className="site-head">
          <div className="wrap">
            <Link href="/" className="logo"><LogoMark className="logo-mark" />{SITE.name}</Link>
            <nav className="nav" aria-label="Main">
              <Link href="/leaderboard" className="keep">Leaderboard</Link>
              <Link href="/company" className="keep">Your company</Link>
              <Link href="/riemann">Riemann FAQ</Link>
              <Link href="/methodology">Methodology</Link>
              <Link href="/#code">Scan your code</Link>
              <Link href="/company#call" className="cta"><span className="pre">Get a </span>consultation</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-foot">
          <div className="wrap">
            <div>{SITE.name} measures one thing: whether a site has moved its key exchange to the post-quantum standard. It is not a full security audit.</div>
            <nav aria-label="Footer">
              <Link href="/methodology">Methodology</Link>
              <Link href="/methodology#corrections">Corrections</Link>
              <Link href="/leaderboard">Leaderboard</Link>
              <Link href="/privacy">Privacy</Link>
              {SITE.repo ? <a href={SITE.repo}>Source</a> : null}
            </nav>
          </div>
        </footer>
        {/* Page-view counts only: no cookies, nothing that identifies a visitor. */}
        <Analytics />
      </body>
    </html>
  );
}
