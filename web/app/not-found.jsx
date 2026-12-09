import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="wrap" style={{ padding: '80px 24px' }}>
      <div className="eyebrow">404</div>
      <h1>That page does not exist.</h1>
      <p className="lede" style={{ marginTop: 14 }}><Link href="/">Grade a site</Link> or open the <Link href="/leaderboard">leaderboard</Link>.</p>
    </div>
  );
}
