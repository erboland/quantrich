'use client';
import { useState } from 'react';
import { trackSignup } from '@/lib/track';

// "Get a consultation": a request form. There is no calendar behind it; the request is saved and we reply by email to set a time.
export default function CallForm({ enabled = true }) {
  const [f, setF] = useState({ name: '', email: '', company: '', note: '' });
  const [state, setState] = useState({ status: 'idle', message: '' });
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'loading', message: '' });
    try {
      const res = await fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, interest: 'call' }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(j.message || 'Could not save that right now. Please try again.');
      trackSignup('call');
      setState({ status: 'done', message: '' });
    } catch (err) { setState({ status: 'error', message: err.message }); }
  };
  if (!enabled) return <p className="small muted" style={{ margin: '14px 0 0' }}>Consultation requests open shortly.</p>;
  if (state.status === 'done') return <div className="ok-msg" role="status">Got it. We will email {f.email} to set a time.</div>;
  return (
    <>
      <form className="stack-form" onSubmit={submit}>
        <label><span>Your name</span><input required autoComplete="name" value={f.name} onChange={set('name')} /></label>
        <label><span>Work email</span><input type="email" required autoComplete="email" placeholder="you@company.com" value={f.email} onChange={set('email')} /></label>
        <label><span>Company</span><input required autoComplete="organization" value={f.company} onChange={set('company')} /></label>
        <label className="wide"><span>What would you like to cover? <em>optional</em></span><textarea rows={3} value={f.note} onChange={set('note')} /></label>
        <div className="wide"><button className="btn primary" disabled={state.status === 'loading'}>{state.status === 'loading' ? 'Sending…' : 'Get a consultation'}</button></div>
      </form>
      {state.status === 'error' ? <div className="form-error" role="alert">{state.message}</div> : null}
      <p className="small muted" style={{ margin: '12px 0 0' }}>We only use these details to arrange the call. Ask us to delete them at any time. <a href="/privacy">Privacy</a></p>
    </>
  );
}
