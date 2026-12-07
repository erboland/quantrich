import Link from 'next/link';
import { SITE } from '@/lib/site';

export const metadata = { title: 'Methodology', description: 'Exactly what Quant.rich sends, how it grades, what it cannot see, and how to request a correction.' };

export default function Methodology() {
  return (
    <div className="wrap narrow prose" style={{ paddingTop: 54, paddingBottom: 40 }}>
      <div className="eyebrow">Methodology</div>
      <h1>What we send, how we grade, what we cannot see.</h1>
      <p className="big">Quant.rich answers one question: if someone records the encrypted traffic to this host today, can a future quantum computer decrypt it?</p>

      <h2>What the scanner does</h2>
      <ol>
        <li><strong>Finds where visitors land.</strong> If <code>example.com</code> redirects to <code>www.example.com</code>, we grade the www host, because the two are often served by different infrastructure.</li>
        <li><strong>Sends the hello a current browser sends.</strong> A TLS 1.3 ClientHello offering the hybrid group <code>X25519MLKEM768</code> first, with key shares for X25519MLKEM768 and X25519, exactly as Chrome, Edge, Firefox and Safari do. We read which group the server picks from its ServerHello and close the connection. We never complete the handshake or send an HTTP request to the page.</li>
        <li><strong>Asks for post-quantum only.</strong> A second hello offering only post-quantum groups shows whether a server supports them even if it did not pick one.</li>
        <li><strong>Checks for RSA key exchange.</strong> A TLS 1.2 hello offering only non-forward-secret RSA suites. This is reported, not graded.</li>
        <li><strong>Reads the certificate.</strong> One ordinary handshake to read the certificate’s key type and signature algorithm.</li>
      </ol>
      <p>That is four or five connections per scan, the same order of traffic as loading the page once. Nothing is fuzzed, brute-forced or authenticated.</p>

      <h2>The grades</h2>
      <table>
        <thead><tr><th>Grade</th><th>Condition</th><th>Meaning</th></tr></thead>
        <tbody>
          <tr><td>A+</td><td>Post-quantum key exchange and a post-quantum certificate (ML-DSA or SLH-DSA)</td><td>Reserved. No public site qualifies yet because public certificate authorities do not issue them.</td></tr>
          <tr><td>A</td><td>Server picks a hybrid post-quantum group when a browser offers it</td><td>The site has made the move the NSA and NIST ask for. Recorded traffic is protected by ML-KEM as well as classical encryption; an attacker would have to break both.</td></tr>
          <tr><td>B</td><td>Server supports a post-quantum group but picks a classical one</td><td>Harvestable in practice. Usually one line of configuration from an A.</td></tr>
          <tr><td>C</td><td>TLS 1.3 with classical key exchange only</td><td>Secure today. Recorded traffic is exposed once a large quantum computer exists.</td></tr>
          <tr><td>D</td><td>TLS 1.2 is the best the server offers, with forward secrecy</td><td>As C, and post-quantum cannot be enabled until TLS 1.3 is.</td></tr>
          <tr><td>F</td><td>Server prefers RSA key exchange, or only offers TLS 1.0/1.1</td><td>No forward secrecy: one compromised key decrypts every recorded session, no quantum computer required.</td></tr>
        </tbody>
      </table>
      <p>Certificates do not lower the grade. Every public certificate today uses RSA or ECDSA, which a quantum computer could forge, but that needs a quantum computer to exist at the moment of the attack. Key exchange is different: the recording can happen now.</p>

      <h2>What a grade does not tell you</h2>
      <ul>
        <li><strong>It covers one host.</strong> Usually the CDN edge. The hop from CDN to origin, APIs, mobile apps, VPNs, email and internal systems are not measured. The result page quick-checks a few common sibling hosts (api, login, app) for this reason.</li>
        <li><strong>A C or D is not a vulnerability today.</strong> It is exposure to future decryption of traffic recorded now.</li>
        <li><strong>Two vantage points.</strong> CDNs can answer differently by region and some sites block data-centre or foreign networks. Hosts that did not answer are listed as not graded, never as failing.</li>
        <li><strong>A point in time.</strong> Live results are cached for one hour. The leaderboard shows its scan date.</li>
      </ul>

      <h2>How results are checked</h2>
      <p>For the leaderboard, any result that is not an A is scanned three times and must agree each time. Results scanned from our first network location are also compared with an independent handshake made by OpenSSL 3.5; rows marked ✓ agree. Rows without a mark were scanned from our server and not compared. You can reproduce any result yourself:</p>
      <pre className="code"><code>{`openssl s_client -connect HOST:443 -groups X25519MLKEM768:X25519 -tls1_3 </dev/null 2>/dev/null \\
  | grep -E "Negotiated|Temp Key"`}</code></pre>
      {SITE.repo ? <p>The scanner is open source: <a href={SITE.repo}>{SITE.repo.replace('https://', '')}</a>.</p> : null}

      <h2 id="corrections">Corrections and re-scans</h2>
      {SITE.contact ? (
        <p>If a result looks wrong, run the command above and email the output to <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a>. We re-scan, and if we were wrong we correct the row and say so. Fixed your configuration? Grade your domain again from the home page; the leaderboard is rebuilt from fresh scans on each update.</p>
      ) : SITE.repo ? (
        <p>If a result looks wrong, run the command above and <a href={`${SITE.repo}/issues`}>open an issue</a> with the output. We re-scan, and if we were wrong we correct the row and say so. Fixed your configuration? Grade your domain again from the home page; live results refresh within the hour, and the leaderboard is rebuilt from fresh scans on each update.</p>
      ) : (
        <p>If a result looks wrong, run the command above and compare. Live results refresh within the hour, so grading your domain again from the home page picks up any configuration change. The leaderboard is rebuilt from fresh scans on each update, and a corrections address will be listed here.</p>
      )}
      <p>Organisations on the leaderboard were chosen for size and public relevance, not because of any known weakness. Inclusion is not an accusation.</p>

      <h2>What an A does and does not promise</h2>
      <p>An A means the server negotiates X25519MLKEM768, a hybrid of a classical key exchange and ML-KEM-768, the post-quantum standard NIST published in 2024. It is the best protection a public website can offer today, and it is what current guidance asks for.</p>
      <p>It is not a guarantee. On 30 November 2026 Anthropic published research, found by its Claude models, describing a theoretical quantum speedup against the kind of mathematical problem ML-KEM is built on. Anthropic and outside cryptographers say it poses no practical threat at real key sizes, and NIST’s standards are unchanged. But it is a reminder that every cryptographic scheme rests on assumptions, which is why the hybrid keeps a classical layer and why being able to change algorithms quickly matters as much as the grade.</p>

      <h2>Why this matters now</h2>
      <ul>
        <li>On 2 December 2026 the NSA advised owners, operators and vendors of US National Security Systems to “immediately accelerate the transition to post-quantum cryptography”, and said that “adversaries are already collecting encrypted information to decrypt once the capabilities become available.” The same day the NSA, CISA and the Office of the National Cyber Director said AI companies had disclosed discoveries that affect some cryptography in use, while assessing that they “do not present an immediate and widespread threat”.</li>
        <li>NIST finalised the post-quantum standards (FIPS 203, 204, 205) in August 2024 and plans to deprecate RSA and elliptic-curve key establishment after 2030 and disallow them after 2035 (NIST IR 8547).</li>
        <li>PCI DSS 4.0 requirement 12.3.3 already requires an annual inventory of cipher suites and protocols in use.</li>
        <li>The UK NCSC asks organisations to finish discovery and planning by 2028 and priority migrations by 2031. The EU roadmap asks for high-risk systems by the end of 2030.</li>
      </ul>
      <p><Link href="/">Grade a site</Link> · <Link href="/leaderboard">Leaderboard</Link> · <Link href="/riemann">Riemann FAQ</Link></p>
    </div>
  );
}
