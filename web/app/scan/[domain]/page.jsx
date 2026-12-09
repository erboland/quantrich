import Link from 'next/link';
import { getScan, normalizeHost } from '@/lib/scan-cache';
import { getLeaderboard } from '@/lib/leaderboard';
import { GRADE_META, gradeTone, SITE, WAITLIST_ENABLED } from '@/lib/site';
import ScanForm from '@/components/ScanForm';
import ShareBar from '@/components/ShareBar';
import Related from '@/components/Related';
import Waitlist from '@/components/Waitlist';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function generateMetadata({ params }) {
  const { domain } = await params;
  const host = normalizeHost(decodeURIComponent(domain)) || 'unknown';
  const r = await getScan(host);
  if (!r.ok) return { title: `${host}: not graded`, robots: { index: false } };
  const title = `${r.host} gets ${/^A/.test(r.grade) ? 'an' : 'a'} ${r.grade}`;
  const description = r.harvestable
    ? `${r.host} does not negotiate post-quantum key exchange. Traffic recorded today can be decrypted once quantum computers arrive.`
    : `${r.host} negotiates ${r.keyExchange.pqGroup}, the current post-quantum standard for key exchange.`;
  return { title, description, openGraph: { title: `${title} on ${SITE.name}`, description }, alternates: { canonical: `/scan/${r.host}` } };
}

const ICON = { good: '✓', warn: '!', bad: '✕', info: 'i' };

function Fix({ r }) {
  if (!r.harvestable) return null;
  const needs13 = r.tlsVersion !== '1.3';
  return (
    <div className="card">
      <h3>How to get an A</h3>
      {needs13 ? <p className="muted">First enable TLS 1.3; post-quantum key exchange does not exist in TLS 1.2. Then:</p> : <p className="muted">Enable the hybrid group <code>X25519MLKEM768</code> and list it first:</p>}
      <pre className="code"><code>{`# nginx (built against OpenSSL 3.5+)
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ecdh_curve X25519MLKEM768:X25519:prime256v1;

# HAProxy (OpenSSL 3.5+)
bind :443 ssl crt site.pem curves X25519MLKEM768:X25519

# Apache httpd (OpenSSL 3.5+)
SSLOpenSSLConfCmd Groups X25519MLKEM768:X25519:prime256v1`}</code></pre>
      <p className="muted small" style={{ marginTop: 12, marginBottom: 0 }}>
        Go 1.24+, Caddy 2.10+ and recent Envoy/BoringSSL builds negotiate it by default once upgraded. Behind a CDN or cloud load balancer it is a setting, not a code change:
        Cloudflare and CloudFront have it on by default; on other providers choose a TLS policy that lists X25519MLKEM768.
      </p>
    </div>
  );
}

export default async function ScanPage({ params }) {
  const { domain } = await params;
  const input = decodeURIComponent(domain);
  const r = await getScan(input);

  if (!r.ok) {
    return (
      <div className="wrap" style={{ padding: '64px 24px' }}>
        <div className="eyebrow">Not graded</div>
        <h1 style={{ maxWidth: '20ch' }}>We could not grade {r.host || input}.</h1>
        <p className="lede" style={{ marginTop: 16 }}>{r.message}</p>
        <p className="muted" style={{ maxWidth: '62ch' }}>
          {r.error === 'unreachable' || r.error === 'scan_timeout' || r.error === 'no_tls'
            ? 'Some sites block connections from data-centre or foreign networks. That is not a finding about their security. Try the www host, or another hostname on the same domain.'
            : 'Check the spelling and try again. Enter only the hostname, for example example.com.'}
        </p>
        <div style={{ marginTop: 26 }}><ScanForm initial={r.host || ''} examples={[]} /></div>
      </div>
    );
  }

  const tone = gradeTone(r.grade);
  const meta = GRADE_META[r.grade];
  const url = `${SITE.url}/scan/${r.host}`;
  const shareText = r.harvestable
    ? `${r.host} gets ${/^A/.test(r.grade) ? 'an' : 'a'} ${r.grade} on Quant.rich: traffic can be recorded today and decrypted once quantum computers arrive. What does your site get?`
    : `${r.host} gets an ${r.grade} on Quant.rich: post-quantum key exchange is on. What does your site get?`;
  const c = r.certificate;
  const certKey = c ? (c.keyType === 'rsa' ? `RSA ${c.keyBits}` : c.keyType === 'ec' ? `ECDSA ${c.curve || ''}` : c.keyType) : null;
  const badge = `[![Quant.rich](${SITE.url}/api/badge/${r.host})](${url})`;

  return (
    <div className="wrap">
      <div className="result-head">
        <div className={`stamp t-${tone}`} aria-label={`Grade ${r.grade}`}><b>{r.grade}</b><span>{meta.short}</span></div>
        <div>
          <div className="hostline">{r.host}{r.requested && r.requested !== r.host ? <span className="muted"> · where {r.requested} lands</span> : null}</div>
          <h1>{r.headline}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {r.harvestable
              ? 'Anyone who records traffic to this site today can decrypt it once a large quantum computer exists. No practical attack on it is publicly known today.'
              : 'Traffic to this site is protected by the current post-quantum standard on top of classical encryption. This covers this one host only.'}
          </p>
          <ShareBar url={url} text={shareText} />
        </div>
      </div>

      <div className="alert-band">
        <div>
          <strong>{r.harvestable ? `Get an email when ${r.host} switches.` : `Get an email if ${r.host} changes.`}</strong>
          <span>We check again every week and write to you once, when the grade changes.</span>
        </div>
        <div><Waitlist domain={r.host} interest="alert" grade={r.grade} cta="Email me" placeholder="you@example.com" enabled={WAITLIST_ENABLED}
          note="We use your email for this one alert and nothing else. Ask us to delete it at any time."
          done={`Done. We will write to {email} when the grade for ${r.host} changes.`} /></div>
      </div>

      <div className="grid-2" style={{ paddingBottom: 30 }}>
        <div style={{ display: 'grid', gap: 18 }}>
          <div>
            <div className="eyebrow">Findings</div>
            <ul className="findings">
              {r.findings.map((f, i) => <li key={i} className={f.level}><i aria-hidden="true">{ICON[f.level]}</i><span>{f.text}</span></li>)}
            </ul>
          </div>
          <Fix r={r} />
          <div>
            <div className="eyebrow">Other hosts on this domain</div>
            <Related domain={r.host} />
          </div>
        </div>

        <div style={{ display: 'grid', gap: 18 }}>
          <div>
            <div className="eyebrow">Evidence</div>
            <dl className="facts">
              <dt>Host scanned</dt><dd>{r.host} ({r.ip})</dd>
              <dt>TLS version</dt><dd>{r.tlsVersion}</dd>
              <dt>Key exchange picked</dt><dd>{r.keyExchange.selected || 'unknown'}</dd>
              <dt>Post-quantum group</dt><dd>{r.keyExchange.pqSupported ? `${r.keyExchange.pqGroup}${r.keyExchange.pqPreferred ? ' (preferred)' : ' (supported, not preferred)'}` : 'none offered'}</dd>
              {r.keyExchange.tls12Suite ? (<><dt>TLS 1.2 cipher</dt><dd>{r.keyExchange.tls12Suite}</dd></>) : null}
              <dt>RSA key exchange</dt><dd>{r.keyExchange.staticRsaAccepted == null ? 'not determined' : r.keyExchange.staticRsaAccepted ? 'still accepted from old clients' : 'refused'}</dd>
              {c ? (<><dt>Certificate</dt><dd>{certKey}, {c.sigAlg || 'signature n/a'}<br />issued by {c.issuer}</dd></>) : null}
              <dt>Browser-style hello</dt><dd>{r.evidence?.browserHello}</dd>
              <dt>PQ-only hello</dt><dd>{r.evidence?.pqOnlyHello}</dd>
              <dt>Scanned</dt><dd>{r.scannedAt.replace('T', ' ').slice(0, 16)} UTC · {r.ms} ms</dd>
            </dl>
            {r.notes?.length ? <p className="small muted" style={{ marginTop: 8 }}>Notes: {r.notes.join('; ')}.</p> : null}
            {(() => {
              // A live scan can differ from the leaderboard row when a site's servers are not all set up the same way.
              const row = getLeaderboard().rows.find((x) => x.host === r.host || x.domain === r.host || `www.${x.domain}` === r.host);
              return row?.notes ? <p className="small muted" style={{ marginTop: 8 }}>Leaderboard note (listed grade {row.grade}): {row.notes.join(' ')}</p> : null;
            })()}
          </div>
          <div>
            <div className="eyebrow">Verify it yourself</div>
            <pre className="code"><code><span className="c"># needs OpenSSL 3.5 or newer</span>{`
openssl s_client -connect ${r.host}:443 \\
  -groups X25519MLKEM768:X25519 -tls1_3 </dev/null 2>/dev/null \\
  | grep -E "Negotiated|Temp Key"`}</code></pre>
            <p className="small muted" style={{ marginTop: 8 }}>“Negotiated TLS1.3 group: X25519MLKEM768” means post-quantum. A “Temp Key” line with X25519 or a P-curve means classical.</p>
          </div>
          <div>
            <div className="eyebrow">Badge</div>
            <p style={{ margin: '0 0 8px' }}><img src={`/api/badge/${r.host}`} alt={`Quant.rich ${r.grade}`} height="22" /></p>
            <pre className="code"><code>{badge}</code></pre>
          </div>
        </div>
      </div>

      <section className="rule-top">
        <div className="grid-2">
          <div className="callout">
            <h3>This is one host. Your exposure is everything else.</h3>
            <p className="muted">APIs, mobile apps, VPNs, JWT signing keys, SSH, databases. Get a full cryptographic inventory for {r.host.replace(/^www\./, '')}, mapped to PCI DSS 12.3.3 and the 2030 deadlines.</p>
            <Waitlist domain={r.host} interest="report" cta="Request the report" enabled={WAITLIST_ENABLED} />
            <p className="small" style={{ margin: '14px 0 0' }}>Want it done for you? <Link href="/company#call">Get a consultation →</Link></p>
          </div>
          <div>
            <div className="eyebrow">Grade another</div>
            <ScanForm examples={[]} />
            <p className="muted small" style={{ marginTop: 16 }}>See how <Link href="/leaderboard">{'banks, exchanges and fintechs'}</Link> compare, or read <Link href="/methodology">exactly what we send and how we grade</Link>.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
