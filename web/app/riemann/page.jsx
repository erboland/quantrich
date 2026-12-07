import Link from 'next/link';
import ScanForm from '@/components/ScanForm';

export const metadata = {
  title: 'Did the Riemann Hypothesis proof break encryption? No.',
  description: 'What the November 2026 proof announcement changes for RSA, Bitcoin and your bank (nothing), and what actually threatens them (quantum computers).',
};

export default function Riemann() {
  return (
    <div className="wrap narrow prose" style={{ paddingTop: 54, paddingBottom: 30 }}>
      <div className="eyebrow">Explainer · updated 4 December 2026</div>
      <h1>Did the Riemann Hypothesis proof break encryption? <em style={{ color: 'var(--accent)', fontStyle: 'normal' }}>No.</em></h1>
      <p className="big">The proof tells us where the primes are, more precisely than before. Breaking RSA needs something else entirely: a fast way to split a number into its prime factors. The proof does not contain one.</p>

      <h2>What happened</h2>
      <p>On 20 November 2026, Levent Alpöge published a note saying that he and Claude, Anthropic’s AI model, had found a proof of the Riemann Hypothesis, written entirely in the Lean proof assistant. The next day the Lean and Mathlib communities certified that both the statement and the proof are correct, after checking them with Lean’s kernel and several independent checkers. Mathematicians are still working to understand the argument, and it has not yet been officially recognised as solved.</p>

      <h2>Why it does not touch RSA, Bitcoin or TLS</h2>
      <ul>
        <li><strong>Different problem.</strong> The hypothesis describes how primes are distributed. RSA is safe because factoring a 2048-bit number is slow; elliptic-curve cryptography is safe because discrete logarithms are slow. Knowing how primes are distributed does not make either faster.</li>
        <li><strong>Cryptographers already assumed it.</strong> Many results in computational number theory have been stated “assuming the generalised Riemann Hypothesis” for decades. Nothing was secure only because the hypothesis was unproven.</li>
        <li><strong>A proof is not an algorithm.</strong> Even a constructive proof gives bounds on error terms, not a method to compute factors. No published factoring algorithm gets meaningfully faster if the hypothesis is true.</li>
      </ul>

      <h2>What does threaten them</h2>
      <p>Shor’s algorithm. On a large, error-corrected quantum computer it factors numbers and solves discrete logarithms efficiently, which breaks RSA, Diffie-Hellman and elliptic curves outright. That machine does not exist yet. Two things make it urgent anyway:</p>
      <ul>
        <li><strong>Harvest now, decrypt later.</strong> Encrypted traffic can be recorded today and decrypted when the machine exists. Anything that must stay secret for ten years is exposed now.</li>
        <li><strong>Deadlines.</strong> NIST plans to deprecate RSA and elliptic-curve key establishment after 2030 and disallow them after 2035. Regulators in the EU, UK, Singapore and Hong Kong are setting similar dates for banks.</li>
      </ul>

      <h2>What happened next</h2>
      <ul>
        <li><strong>30 November.</strong> Anthropic published four papers on lattice cryptography found by its Claude models. The main result is a theoretical quantum speedup against the structured lattice problems underneath ML-KEM and ML-DSA, the post-quantum standards. Anthropic and outside cryptographers say it poses no practical threat at real key sizes.</li>
        <li><strong>2 December.</strong> The NSA advised national security systems to “immediately accelerate the transition to post-quantum cryptography”. With CISA and the Office of the National Cyber Director it said AI models have shown they can solve previously unsolved problems in mathematics, that this has “real implications” for cryptographic systems, and that recent discoveries “do not present an immediate and widespread threat”.</li>
      </ul>
      <p>So the proof itself broke nothing, and the standards have not changed. What changed is how fast governments now want everyone to move, and how much confidence anyone should place in any single mathematical assumption.</p>

      <h2>What the announcement does change</h2>
      <p>It shows how fast machine-checked mathematics is moving. The same tooling, proof assistants driven by AI, is what makes it realistic to formally verify cryptographic code and migrate it safely. And it has millions of people asking whether their encryption is safe, which is the right question with the wrong villain.</p>

      <h2>What to do this week</h2>
      <ol>
        <li>Check whether your public sites already negotiate post-quantum key exchange. It takes five seconds and is often free to fix.</li>
        <li>Inventory where RSA and elliptic curves live in your code and infrastructure. You will be asked for this list.</li>
        <li>Prioritise key exchange and long-lived secrets first, signatures second.</li>
      </ol>
      <div style={{ margin: '28px 0 10px' }}><ScanForm /></div>
      <p className="small muted">Sources: Alpöge’s note and the Lean community verification thread; NIST FIPS 203–205 and IR 8547; Shor (1994). See also our <Link href="/methodology">methodology</Link>.</p>
    </div>
  );
}
