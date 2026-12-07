'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';

const ORDER = { 'A+': 0, A: 1, B: 2, C: 3, D: 4, F: 5 };
const TONE = { 'A+': 'a', A: 'a', B: 'b', C: 'c', D: 'd', F: 'f' };

export default function LeaderboardTable({ rows, categories, siteUrl }) {
  const [cat, setCat] = useState('all');
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState({ key: 'grade', dir: 1 });

  const graded = useMemo(() => rows.filter((r) => r.ok), [rows]);
  const ungraded = useMemo(() => rows.filter((r) => !r.ok), [rows]);
  const inCat = (r) => cat === 'all' || r.category === cat;
  const counts = useMemo(() => {
    const c = { all: graded.length };
    for (const k of Object.keys(categories)) c[k] = graded.filter((r) => r.category === k).length;
    return c;
  }, [graded, categories]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = graded.filter(inCat)
      .filter((r) => status === 'all' || (status === 'pq' ? r.pq : !r.pq))
      .filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.host.includes(needle) || (r.region || '').toLowerCase() === needle);
    const cmp = {
      grade: (a, b) => ORDER[a.grade] - ORDER[b.grade] || a.name.localeCompare(b.name),
      name: (a, b) => a.name.localeCompare(b.name),
      category: (a, b) => a.category.localeCompare(b.category) || ORDER[a.grade] - ORDER[b.grade],
      tls: (a, b) => (b.tls || '').localeCompare(a.tls || '') || a.name.localeCompare(b.name),
    }[sort.key];
    return out.sort((a, b) => cmp(a, b) * sort.dir);
  }, [graded, cat, status, q, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const th = (key, label) => (
    <th aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }))}>{label}{sort.key === key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button>
    </th>
  );
  const ask = (r) => `https://x.com/intent/post?text=${encodeURIComponent(`${r.name} gets a ${r.grade} on Quant.rich: traffic to ${r.host} can be recorded today and decrypted once quantum computers arrive. When is post-quantum key exchange coming?`)}&url=${encodeURIComponent(`${siteUrl}/scan/${r.host}`)}`;

  return (
    <>
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Category">
          <button className="tab" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>All<span className="n">{counts.all}</span></button>
          {Object.entries(categories).map(([k, label]) => (
            <button key={k} className="tab" aria-pressed={cat === k} onClick={() => setCat(k)}>{label}<span className="n">{counts[k]}</span></button>
          ))}
        </div>
      </div>
      <div className="toolbar" style={{ marginTop: 0 }}>
        <div className="tabs" role="group" aria-label="Status">
          <button className="tab" aria-pressed={status === 'all'} onClick={() => setStatus('all')}>Everyone</button>
          <button className="tab" aria-pressed={status === 'notyet'} onClick={() => setStatus('notyet')}>Not yet post-quantum</button>
          <button className="tab" aria-pressed={status === 'pq'} onClick={() => setStatus('pq')}>Post-quantum</button>
        </div>
        <input className="search" type="search" placeholder="Search name, domain or country code" aria-label="Search the leaderboard" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="tablewrap">
        <div className="tablescroll">
          <table className="lb">
            <thead>
              <tr><th className="rank">#</th>{th('name', 'Organisation')}{th('grade', 'Grade')}<th>Key exchange a browser gets</th>{th('tls', 'TLS')}{th('category', 'Sector')}<th></th></tr>
            </thead>
            <tbody>
              {list.map((r, i) => (
                <tr key={r.domain}>
                  <td className="rank">{i + 1}</td>
                  <td className="org"><Link href={`/scan/${r.host}`}>{r.name}</Link> <span className="muted small" style={{ fontWeight: 400 }}>{r.region}</span><span className="host">{r.host}</span></td>
                  <td><span className={`chip t-${TONE[r.grade]}`}>{r.grade}</span></td>
                  <td className="kx">{r.kx || '—'}{r.checked ? <span className="tick" title="Matches an independent OpenSSL 3.5 handshake"> ✓</span> : null}</td>
                  <td className="kx">{r.tls}</td>
                  <td className="muted small">{categories[r.category]}</td>
                  <td className="act">{!r.pq ? <a href={ask(r)} target="_blank" rel="noopener noreferrer">Ask them</a> : null}<Link href={`/scan/${r.host}`}>Evidence</Link></td>
                </tr>
              ))}
              {!list.length ? <tr><td colSpan={7} className="muted" style={{ padding: 28, textAlign: 'center' }}>Nothing matches. Clear the search or pick another filter.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
      <p className="small muted" style={{ marginTop: 10 }}>✓ = the result matches an independent handshake made with OpenSSL 3.5. Showing {list.length} of {graded.length} graded organisations.</p>

      {ungraded.length ? (
        <details style={{ marginTop: 26 }}>
          <summary>Not graded ({ungraded.filter(inCat).length})</summary>
          <p>These hosts did not answer our scanner from its network location when this board was built, so they have no grade. This says nothing about their security. Grade any of them live:</p>
          <div className="names">
            {ungraded.filter(inCat).map((r) => <Link key={r.domain} className="name" href={`/scan/${r.domain}`}><span className="chip t-n">?</span>{r.name}</Link>)}
          </div>
        </details>
      ) : null}
    </>
  );
}
