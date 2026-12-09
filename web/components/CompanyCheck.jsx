'use client';
import { useRef, useState } from 'react';
import { trackSignup } from '@/lib/track';

// "Check my company": grade a list of the visitor's own sites and their vendors' sites in one go.
// Every site goes through the same public /api/scan the single-site check uses, three at a time.
const MAX = 25;
const clean = (v) => v.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^[^@\s]*@/, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/\.$/, '');
const isHost = (h) => /^([a-z0-9_-]+\.)+[a-z0-9-]{2,}$/.test(h);
const parse = (text) => [...new Set(String(text).split(/[\s,;]+/).map(clean).filter(isHost))];
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function CompanyCheck({ meta = {}, signup = true }) {
  const [own, setOwn] = useState('');
  const [vendors, setVendors] = useState('');
  const [rows, setRows] = useState([]);
  const [phase, setPhase] = useState('idle'); // idle | running | done
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [lead, setLead] = useState({ status: 'idle', message: '' });
  const run = useRef(0);

  const patch = (id, host, change) => { if (run.current === id) setRows((list) => list.map((r) => (r.host === host ? { ...r, ...change } : r))); };

  const start = async (e) => {
    e.preventDefault();
    const mine = parse(own);
    const theirs = parse(vendors).filter((h) => !mine.includes(h));
    const all = [...mine.map((host) => ({ host, group: 'Yours' })), ...theirs.map((host) => ({ host, group: 'Vendor' }))];
    if (!all.length) { setError('Add at least one site, like your-company.com'); return; }
    setError('');
    setNote(all.length > MAX ? `That is ${all.length} sites. Checking the first ${MAX} now. Run the rest after.` : '');
    const list = all.slice(0, MAX).map((r) => ({ ...r, status: 'queued' }));
    const id = ++run.current;
    setRows(list);
    setPhase('running');
    setLead({ status: 'idle', message: '' });
    let next = 0;
    let limited = false;
    const worker = async () => {
      while (run.current === id) {
        const item = list[next++];
        if (!item) return;
        if (limited) { patch(id, item.host, { status: 'error', message: 'Not checked. Try again in a few minutes.' }); continue; }
        patch(id, item.host, { status: 'checking' });
        try {
          const res = await fetch(`/api/scan?domain=${encodeURIComponent(item.host)}`);
          const j = await res.json().catch(() => ({}));
          if (res.status === 429) { limited = true; patch(id, item.host, { status: 'error', message: 'Too many checks from your network. Try again in a few minutes.' }); continue; }
          if (!j.ok) { patch(id, item.host, { status: 'error', message: j.message || 'Could not be checked.' }); continue; }
          patch(id, item.host, { status: 'done', r: j });
        } catch { patch(id, item.host, { status: 'error', message: 'Could not be checked.' }); }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (run.current === id) setPhase('done');
  };

  const done = rows.filter((r) => r.status === 'done');
  const switched = done.filter((r) => !r.r.harvestable).length;
  const notYet = done.length - switched;
  const failed = rows.filter((r) => r.status === 'error').length;
  const finished = rows.length - rows.filter((r) => r.status === 'queued' || r.status === 'checking').length;

  const download = () => {
    const head = ['site', 'whose', 'grade', 'switched to post-quantum', 'key exchange', 'tls', 'checked at (UTC)', 'evidence'];
    const lines = rows.map((x) => (x.status === 'done'
      ? [x.r.host, x.group, x.r.grade, x.r.harvestable ? 'no' : 'yes', x.r.keyExchange?.selected || x.r.keyExchange?.pqGroup || '', x.r.tlsVersion || '', x.r.scannedAt || new Date().toISOString(), `${location.origin}/scan/${x.r.host}`]
      : [x.host, x.group, '', 'not checked', '', '', '', x.message || '']));
    const blob = new Blob([[head, ...lines].map((l) => l.map(csvCell).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `quant-rich-company-check-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const join = async (e) => {
    e.preventDefault();
    setLead({ status: 'loading', message: '' });
    try {
      const res = await fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, interest: 'company', domains: rows.map((r) => r.host) }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(j.message || 'Could not save that right now. Please try again.');
      trackSignup('company');
      setLead({ status: 'done', message: '' });
    } catch (err) { setLead({ status: 'error', message: err.message }); }
  };

  return (
    <div>
      <form className="co-form" onSubmit={start}>
        <label>
          <span>Your sites</span>
          <textarea rows={6} spellCheck={false} autoCapitalize="none" autoCorrect="off" placeholder={'your-company.com\napp.your-company.com\npay.your-company.com'} value={own} onChange={(e) => setOwn(e.target.value)} />
        </label>
        <label>
          <span>Your vendors <em>optional</em></span>
          <textarea rows={6} spellCheck={false} autoCapitalize="none" autoCorrect="off" placeholder={'your-bank.com\nyour-payment-provider.com\nyour-login-provider.com'} value={vendors} onChange={(e) => setVendors(e.target.value)} />
        </label>
        <div className="co-actions">
          <button className="btn" disabled={phase === 'running'}>{phase === 'running' ? `Checking ${finished} of ${rows.length}…` : 'Check my company'}</button>
          <span className="small muted">One site per line. Up to {MAX} at a time.</span>
        </div>
      </form>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      {note ? <p className="small muted" style={{ marginTop: 10 }}>{note}</p> : null}

      {rows.length ? (
        <div style={{ marginTop: 28 }}>
          <div className="co-summary" role="status" aria-live="polite">
            {phase === 'running'
              ? <strong>Checking {finished} of {rows.length}…</strong>
              : !done.length
                ? <strong>None of these could be checked.</strong>
                : <strong>{switched} of {done.length} {done.length === 1 ? 'has' : 'have'} switched to post-quantum encryption.{notYet ? <em> {notYet} {notYet === 1 ? 'has' : 'have'} not.</em> : null}</strong>}
            {phase === 'done' && failed ? <span className="small muted"> {failed} could not be checked.</span> : null}
          </div>
          <div className="tablewrap">
            <div className="tablescroll">
              <table className="lb co">
                <thead><tr><th>Grade</th><th>Site</th><th>Result</th><th className="kx">Key exchange a browser gets</th><th></th></tr></thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.host}>
                      <td>{x.status === 'done' ? <span className={`chip t-${meta[x.r.grade]?.tone || 'n'}`}>{x.r.grade}</span> : <span className="chip t-n">{x.status === 'error' ? '?' : '…'}</span>}</td>
                      <td className="org">{x.status === 'done' ? x.r.host : x.host}<span className="host">{x.group}</span></td>
                      <td>{x.status === 'done'
                        ? (x.r.harvestable ? <span className="co-no">Not yet</span> : <span>Switched</span>)
                        : x.status === 'error' ? <span className="muted small">{x.message}</span>
                          : <span className="muted small">{x.status === 'checking' ? 'Checking…' : 'Waiting'}</span>}</td>
                      <td className="kx">{x.status === 'done' ? (x.r.keyExchange?.selected || x.r.keyExchange?.pqGroup || '') : ''}</td>
                      <td className="act">{x.status === 'done' ? <a href={`/scan/${x.r.host}`} target="_blank" rel="noopener">Evidence</a> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {phase === 'done' && done.length ? (
            <>
              <p style={{ marginTop: 16 }}><button type="button" className="btn ghost small" onClick={download}>Download the report (CSV)</button></p>
              <div className="callout" style={{ marginTop: 22 }}>
                <h3>Want this watched?</h3>
                <p className="muted" style={{ marginBottom: 0 }}>Grades change when a company or a vendor changes its setup. Monitoring is not open yet. Leave your work email and you will be first in when it is.</p>
                {!signup ? <p className="small muted" style={{ margin: '14px 0 0' }}>Sign-up opens shortly.</p>
                  : lead.status === 'done' ? <div className="ok-msg" role="status">You are on the list. We will email {email} when monitoring opens.</div>
                    : (
                      <>
                        <form className="inline-form" onSubmit={join}>
                          <input type="email" required placeholder="you@company.com" aria-label="Work email" value={email} onChange={(e) => setEmail(e.target.value)} />
                          <button className="btn" disabled={lead.status === 'loading'}>{lead.status === 'loading' ? 'Saving…' : 'Tell me when it opens'}</button>
                        </form>
                        {lead.status === 'error' ? <div className="form-error" role="alert">{lead.message}</div> : null}
                        <p className="small muted" style={{ margin: '10px 0 0' }}>We save your email and the list of sites you checked, to contact you about monitoring. Ask us to delete them at any time. <a href="/privacy">Privacy</a></p>
                      </>
                    )}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
