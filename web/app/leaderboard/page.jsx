import Link from 'next/link';
import LeaderboardTable from '@/components/LeaderboardTable';
import GradeBar from '@/components/GradeBar';
import ScanForm from '@/components/ScanForm';
import Waitlist from '@/components/Waitlist';
import { getLeaderboard } from '@/lib/leaderboard';
import { SITE, WAITLIST_ENABLED } from '@/lib/site';

export const metadata = {
  title: 'Post-quantum leaderboard: banks, exchanges, fintechs',
  description: 'Which of the biggest names in finance already protect their traffic against harvest-now-decrypt-later, and which do not. Evidence for every row.',
};

export default function Leaderboard() {
  const lb = getLeaderboard();
  const s = lb.stats;
  const date = new Date(lb.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <>
      <div className="wrap" style={{ paddingTop: 54 }}>
        <div className="eyebrow">Leaderboard · scanned {date}</div>
        <h1 style={{ maxWidth: '22ch', margin: '12px 0 16px' }}>
          {s.pct}% of finance is post-quantum at the front door. {s.notYet} are not.
        </h1>
        <p className="lede" style={{ marginTop: 20 }}>
          We connected to {s.finance} banks, crypto platforms, fintechs, brokerages and market operators the way a current browser does, and
          recorded the key exchange each one picked. If it is not post-quantum, traffic to that site can be stored today and decrypted later.
        </p>
        <div style={{ maxWidth: 560 }}><GradeBar grades={s.grades} /></div>
        <p className="small muted" style={{ marginTop: 10 }}>
          A {s.grades.A} · B {s.grades.B} · C {s.grades.C} · D {s.grades.D} · F {s.grades.F} · A+ 0. Big Tech benchmark rows are shown in the table but not counted here.
        </p>
        <div className="catbars">
          {lb.byCategory.filter((c) => c.total).map((c) => (
            <div className="catbar" key={c.key}>
              <div className="n">{c.pq}<span className="muted" style={{ fontSize: '.5em' }}> / {c.total}</span></div>
              <div className="l">{c.label}</div>
              <div className="bar" style={{ height: 8 }}><i className="a" style={{ width: `${(c.pq / c.total) * 100}%` }} /><i className="c" style={{ width: `${100 - (c.pq / c.total) * 100}%` }} /></div>
            </div>
          ))}
        </div>
        <div className="alert-band" id="weekly">
          <div>
            <strong>Get the switch list by email.</strong>
            <span>Who switched and who has not, after each scan. One short email a week at most.</span>
          </div>
          <div><Waitlist interest="weekly" cta="Send it to me" placeholder="you@example.com" enabled={WAITLIST_ENABLED}
            note="We use your email for this list and nothing else. Reply to any issue to stop."
            done="Done. The next switch list goes to {email}." /></div>
        </div>
        <LeaderboardTable rows={lb.rows} categories={lb.categories} siteUrl={SITE.url} />
      </div>

      <section>
        <div className="wrap grid-2">
          <div className="card">
            <h3>How to read this</h3>
            <p className="muted">The grade covers the public website a visitor lands on, nothing more. An A does not mean the bank is quantum-safe inside. A C or D is not a vulnerability today; it means recorded traffic is exposed to a future quantum computer.</p>
            <p className="muted">Results come from two network locations on the date above. CDNs can answer differently by region. Every row links to its evidence and to a live re-scan.</p>
            <p><Link href="/methodology">Methodology</Link> · <Link href="/methodology#corrections">Request a correction</Link></p>
          </div>
          <div className="card">
            <h3>Not on the list?</h3>
            <p className="muted">Grade any domain. The result page gives you a shareable card and a badge for your README or status page.</p>
            <ScanForm examples={[]} />
          </div>
        </div>
      </section>
    </>
  );
}
