'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

const tone = { pq: 'a', classical: 'c', tls12: 'd', unknown: 'n' };

export default function Related({ domain }) {
  const [state, setState] = useState({ status: 'loading', hosts: [] });
  useEffect(() => {
    let live = true;
    fetch(`/api/related?domain=${encodeURIComponent(domain)}`).then((r) => r.json()).then((j) => { if (live) setState({ status: 'done', hosts: j.hosts || [] }); }).catch(() => { if (live) setState({ status: 'error', hosts: [] }); });
    return () => { live = false; };
  }, [domain]);
  if (state.status === 'loading') return <div className="card skeleton">Checking api, login, app and other common hosts on this domain…</div>;
  if (state.status === 'error') return <div className="card skeleton">Could not check related hosts right now.</div>;
  if (!state.hosts.length) return <div className="card skeleton">No other common hosts (api, login, app…) answered on this domain.</div>;
  const pq = state.hosts.filter((h) => h.status === 'pq').length;
  return (
    <div className="card" style={{ padding: 0 }}>
      <table className="rel">
        <tbody>
          {state.hosts.map((h) => (
            <tr key={h.host}>
              <td style={{ width: 52 }}><span className={`chip t-${tone[h.status] || 'n'}`}>{h.grade || '?'}</span></td>
              <td className="h"><Link href={`/scan/${h.host}`}>{h.host}</Link></td>
              <td className="muted small">{h.label}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="small muted" style={{ padding: '10px 12px', borderTop: '1px solid var(--rule-2)' }}>
        {pq} of {state.hosts.length} other hosts negotiate post-quantum key exchange. Quick check only; open a host for the full grade.
      </div>
    </div>
  );
}
