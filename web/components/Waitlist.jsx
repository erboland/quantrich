'use client';
import { useState } from 'react';
import { trackSignup } from '@/lib/track';

// note: the line under the form. done: what the visitor sees after signing up ({email} is filled in). grade: the grade shown when they asked for an alert.
export default function Waitlist({ domain = '', interest = 'report', cta = 'Get the report', placeholder = 'you@company.com', enabled = true, note = 'We only use your email to contact you about early access. Ask us to delete it at any time.', done = 'You are on the list. We will email {email} when it is ready.', grade = '' }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });
  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'loading', message: '' });
    try {
      const res = await fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, domain, interest, ...(grade && { grade }) }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(j.message || 'Could not save that right now. Please try again.');
      trackSignup(interest);
      setState({ status: 'done', message: '' });
    } catch (err) { setState({ status: 'error', message: err.message }); }
  };
  if (!enabled) return <p className="small muted" style={{ margin: '14px 0 0' }}>Sign-up opens shortly.</p>;
  if (state.status === 'done') return <div className="ok-msg" role="status">{done.replace('{email}', email)}</div>;
  return (
    <>
      <form className="inline-form" onSubmit={submit}>
        <input type="email" required placeholder={placeholder} aria-label={interest === 'alert' || interest === 'weekly' ? 'Email address' : 'Work email'} value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn" disabled={state.status === 'loading'}>{state.status === 'loading' ? 'Saving…' : cta}</button>
      </form>
      {state.status === 'error' ? <div className="form-error" role="alert">{state.message}</div> : null}
      <p className="small muted" style={{ margin: '10px 0 0' }}>{note} <a href="/privacy">Privacy</a></p>
    </>
  );
}
