import Link from 'next/link';
import CompanyCheck from '@/components/CompanyCheck';
import CallForm from '@/components/CallForm';
import { GRADE_META, WAITLIST_ENABLED } from '@/lib/site';

export const metadata = {
  title: 'Is your whole company ready for quantum?',
  description: 'Paste your sites and your vendors. We check every one and show you which have not switched to post-quantum encryption yet. Free.',
  alternates: { canonical: '/company' },
};

export default function Company() {
  return (
    <>
      <div className="wrap hero">
        <div className="eyebrow">Check my company</div>
        <h1 style={{ fontSize: 'clamp(46px, 6.6vw, 92px)', lineHeight: 0.92, maxWidth: '18ch', marginTop: 0 }}>Is your whole company ready for quantum?</h1>
        <p className="lede">Paste your sites and your vendors. We check every one and show you which still use the old locks. Free.</p>
        <CompanyCheck meta={GRADE_META} signup={WAITLIST_ENABLED} />
        <p className="small muted" style={{ marginTop: 22, maxWidth: '70ch' }}>
          We connect to each site the way a browser does, read which key exchange it picks, and stop. No login, no crawling.
          A site that has switched has made the move current guidance asks for. It is not a promise that nothing can ever break it. <Link href="/methodology">How we grade</Link>.
        </p>
      </div>

      <section className="rule-top" id="call">
        <div className="wrap grid-2">
          <div>
            <div className="eyebrow">Book a call</div>
            <h2 className="title">Want to talk it through?</h2>
            <p className="sub">A short call. We go through your results, what to fix first, and what sits behind the front door: the keys in your code, your apps and your servers.</p>
            <p className="sub">Leave your details and we will email you to set a time.</p>
          </div>
          <div className="callout">
            <CallForm enabled={WAITLIST_ENABLED} />
          </div>
        </div>
      </section>
    </>
  );
}
