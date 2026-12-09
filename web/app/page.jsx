import Link from 'next/link';
import ScanForm from '@/components/ScanForm';
import Waitlist from '@/components/Waitlist';
import GradeBar from '@/components/GradeBar';
import HeroLattice from '@/components/HeroLattice';
import { getLeaderboard } from '@/lib/leaderboard';
import { GRADE_META, gradeTone, SITE, WAITLIST_ENABLED } from '@/lib/site';

export default function Home() {
  const lb = getLeaderboard();
  const s = lb.stats;
  const scanned = new Date(lb.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  // Six well-known names, shown with whatever the latest scan found for them.
  const preview = ['chase.com', 'hsbc.com', 'citi.com', 'goldmansachs.com', 'stripe.com', 'coinbase.com']
    .map((d) => lb.rows.find((r) => r.domain === d)).filter((r) => r && r.ok);
  return (
    <>
      <div className="hero-stage">
      <HeroLattice />
      <div className="wrap hero-grid">
        <div>
          <h1>We get your company <span className="hl">quantum-ready.</span></h1>
          <p className="lede">Check any bank or company in 5 seconds. Then we map every site and vendor you rely on, and help your team switch.</p>
          <ScanForm />
          <p className="hero-next"><Link className="btn primary" href="/company#call">Get a consultation</Link><Link href="/company">Check my whole company →</Link></p>
        </div>
        <div className="scan-panel">
          <div className="scan-panel-head"><strong>Finance leaderboard</strong><span>Scanned {scanned}</span></div>
          {preview.map((r, i) => (
            <Link key={r.domain} className="scan-row" style={{ '--i': i }} href={`/scan/${r.host}`}>
              <span className="who">{r.name}<small>{r.host}</small></span>
              <span className="kx">{r.kx}</span>
              <span className={`chip t-${gradeTone(r.grade)}`}>{r.grade}</span>
            </Link>
          ))}
          <div className="scan-panel-foot"><span>{s.pq} of {s.finance} have switched. {s.notYet} have not.</span><Link href="/leaderboard">See all {s.finance} →</Link></div>
        </div>
      </div>
      </div>

      <div className="wrap">
        <div className="stats">
          <div className="stat">
            <div className="num">{s.finance}</div>
            <div className="lab">banks, exchanges, fintechs and market operators graded so far</div>
            <GradeBar grades={s.grades} />
          </div>
          <div className="stat"><div className="num">{s.pct}<small>%</small></div><div className="lab">already negotiate post-quantum key exchange on their front door</div></div>
          <div className="stat"><div className="num" style={{ color: 'var(--f)' }}>{s.notYet}</div><div className="lab">do not yet. Their traffic is harvestable today.</div></div>
          <div className="stat"><div className="num">0</div><div className="lab">earn an A+. Nobody serves a post-quantum certificate yet.</div></div>
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          {s.crossChecked} of {s.graded} results independently confirmed with OpenSSL 3.5. <Link href="/methodology">How we measure</Link>
        </p>
      </div>

      <section>
        <div className="wrap services">
          <div>
            <h2 className="title">From a 5-second check to a finished switch.</h2>
            <p className="sub">Start free. Bring us in when you want it done.</p>
          </div>
          <div>
            <div className="service"><h3>Check a site</h3><p>Any site, 5 seconds, free. You get a letter grade and the evidence behind it.</p><Link href="/#scan">Grade a site →</Link></div>
            <div className="service"><h3>Map your company</h3><p>Paste your sites and your vendors. We check every one and show you which still use the old locks. Free.</p><Link href="/company">Check my company →</Link></div>
            <div className="service"><h3>Switch, then prove it</h3><p>A consultation about your results. Then we help your team switch on the new encryption, and re-scan to prove it.</p><Link href="/company#call">Get a consultation →</Link></div>
          </div>
        </div>
      </section>

      <section className="rule-top">
        <div className="wrap grid-2">
          <div>
            <h2 className="title">One question, one letter.</h2>
            <p className="sub">
              Can traffic that an attacker records today be decrypted later? That depends on a single setting: the key exchange your server
              negotiates. We connect the way Chrome does, read which one your server picks, and stop. No login, no crawling, no payloads.
            </p>
            <p className="sub">The fix is usually one line of configuration, or free with your CDN. <Link href="/methodology">Read the full methodology</Link>.</p>
          </div>
          <div className="ladder">
            {Object.entries(GRADE_META).map(([g, m]) => (
              <div key={g}><span className={`chip t-${m.tone}`}>{g}</span><div><strong>{m.label}</strong><span>{
                g === 'A+' ? 'Reserved. No public site qualifies yet.' :
                g === 'A' ? 'The move current guidance asks for: ML-KEM on top of classical key exchange.' :
                g === 'B' ? 'The server can do it but picks a classical group. One config line away from an A.' :
                g === 'C' ? 'Modern TLS with no known practical attack today, but recordable now and decryptable later.' :
                g === 'D' ? 'Post-quantum is impossible until TLS 1.3 is switched on.' :
                'One stolen or broken key decrypts every recorded session.'}</span></div></div>
            ))}
          </div>
        </div>
      </section>

      <section className="rule-top">
        <div className="wrap">
          <h2 className="title">{s.notYet} big names in finance are not there yet.</h2>
          <p className="sub">
            Most of the industry got post-quantum key exchange for free when Cloudflare, Akamai, AWS and Google turned it on. These front doors
            did not. Each links to its evidence, and each can re-scan the moment they fix it.
          </p>
          <div className="names">
            {lb.notYet.slice(0, 40).map((r) => (
              <Link key={r.domain} className="name" href={`/scan/${r.host}`}><span className={`chip t-${gradeTone(r.grade)}`}>{r.grade}</span>{r.name}</Link>
            ))}
          </div>
          <p style={{ marginTop: 22 }}><Link className="btn ghost" href="/leaderboard">Open the full leaderboard →</Link></p>
          <div className="alert-band" style={{ marginTop: 30 }}>
            <div>
              <strong>Get told when one of them switches.</strong>
              <span>The switch list: who moved and who has not, after each scan. One short email a week at most.</span>
            </div>
            <div><Waitlist interest="weekly" cta="Send it to me" placeholder="you@example.com" enabled={WAITLIST_ENABLED}
              note="We use your email for this list and nothing else. Reply to any issue to stop."
              done="Done. The next switch list goes to {email}." /></div>
          </div>
        </div>
      </section>

      <section className="rule-top" id="code">
        <div className="wrap grid-2">
          <div>
            <h2 className="title">The website is the easy 1%.</h2>
            <p className="sub">
              A CDN can fix your homepage. It cannot fix the RSA keys in your JWT signing, the ECDSA in your mobile app, or the SSH config on your
              build servers. Regulators now ask for an inventory of all of it: PCI DSS 12.3.3 today, NIST’s 2030 deprecation next.
            </p>
            <p className="sub">
              The Quant.rich repo scanner finds every quantum-vulnerable algorithm in your code and writes the inventory for you, as a CycloneDX
              cryptography bill of materials and as GitHub code-scanning alerts. It is in early access.
            </p>
            <div className="callout" style={{ marginTop: 22 }}>
              <h3>Want the full inventory report?</h3>
              <p className="muted" style={{ marginBottom: 0 }}>Every host, every repo, mapped to the deadlines that apply to you. Join the early-access list.</p>
              <Waitlist interest="inventory" cta="Join early access" enabled={WAITLIST_ENABLED} />
            </div>
          </div>
          <div>
            <pre className="code"><code>{`# .github/workflows/quantrich.yml  (early access preview)
name: Quant.rich
on: [push, pull_request]
jobs:
  crypto-inventory:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v4
      - uses: OWNER/quantrich@v1   # sent with your invite
        with:
          fail-on: high   # optional gate`}</code></pre>
            <p className="small muted" style={{ margin: '12px 0 18px' }}>Or locally. Sample output:</p>
            <pre className="code"><code>{`quantrich .

  Quant.rich  D   41 quantum-vulnerable uses in 18 files

  HIGH  key exchange / encryption (harvestable today)
    src/auth/session.ts:42   RSA-OAEP encrypt      → ML-KEM-768
    infra/nginx.conf:17      ssl_ecdh_curve X25519 → X25519MLKEM768
  MED   signatures (forgeable on Q-day)
    src/auth/jwt.ts:9        RS256                 → ML-DSA-65
  ...  wrote cbom.json, quantrich.sarif, QUANTRICH.md`}</code></pre>
          </div>
        </div>
      </section>

      <section className="rule-top">
        <div className="wrap narrow">
          <h2 className="title" style={{ marginBottom: 26 }}>Questions people are asking this week.</h2>
          <details>
            <summary>Did the Riemann Hypothesis proof break RSA or Bitcoin?</summary>
            <p>No. The hypothesis is a statement about how evenly prime numbers are spread out. Knowing it is true does not give anyone a method for factoring large numbers or solving discrete logarithms, which is what breaking RSA and elliptic-curve cryptography requires. Cryptographers have assumed it was true for decades. <Link href="/riemann">The longer explanation</Link>.</p>
          </details>
          <details>
            <summary>What did the NSA say on 2 December?</summary>
            <p>It advised owners, operators and vendors of US National Security Systems to “immediately accelerate the transition to post-quantum cryptography”. A joint statement with CISA and the Office of the National Cyber Director said AI companies had disclosed discoveries that affect some cryptography in use, and assessed that they “do not present an immediate and widespread threat”. The advice is addressed to national security systems; the joint statement asks industry, including financial services, to upgrade expeditiously.</p>
          </details>
          <details>
            <summary>Did AI just break post-quantum cryptography too?</summary>
            <p>No. On 30 November Anthropic published a theoretical quantum speedup, found by its Claude models, against the kind of problem ML-KEM is built on. Anthropic and outside cryptographers say it is no practical threat at real key sizes, and NIST’s standards are unchanged. It does mean an A is the right move, not a permanent guarantee. <Link href="/methodology">More in the methodology</Link>.</p>
          </details>
          <details>
            <summary>Then what is the real threat?</summary>
            <p>Shor’s algorithm, running on a large fault-tolerant quantum computer, breaks RSA and elliptic curves outright. No such machine exists yet, but encrypted traffic can be stored now and decrypted when one does. That is called harvest now, decrypt later, and it is why key exchange is the urgent part.</p>
          </details>
          <details>
            <summary>Is a C or D a security hole today?</summary>
            <p>No. A C means you run modern TLS 1.3, and no practical attack on it is publicly known. The grade only measures exposure to recorded traffic being decrypted in the future. A D means you also need a TLS upgrade before post-quantum is even possible.</p>
          </details>
          <details>
            <summary>What does an A not tell me?</summary>
            <p>It covers the one host we scanned, usually your CDN edge. It says nothing about the connection from the CDN to your origin, your APIs, mobile apps, VPNs, databases or code. That is what the repo scanner and the inventory report are for.</p>
          </details>
          <details>
            <summary>How do I get listed, corrected or re-scanned?</summary>
            <p>Grade any domain above; results refresh hourly. If you think a leaderboard result is wrong, the <Link href="/methodology#corrections">corrections section</Link> explains how to reproduce it with OpenSSL. We grade our own site too: <Link href={`/scan/${new URL(SITE.url).hostname}`}>see it here</Link>.</p>
          </details>
        </div>
      </section>
    </>
  );
}
