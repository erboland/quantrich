'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

const clean = (v) => v.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '');

export default function ScanForm({ initial = '', autoFocus = false, examples = ['chase.com', 'hsbc.com', 'github.com'] }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  const go = (raw) => {
    const host = clean(raw);
    if (!/^([a-z0-9_-]+\.)+[a-z0-9-]{2,}$/.test(host)) { setError('Enter a domain like example.com'); return; }
    setError('');
    start(() => router.push(`/scan/${encodeURIComponent(host)}`));
  };
  return (
    <div id="scan">
      <form className="scanform" onSubmit={(e) => { e.preventDefault(); go(value); }}>
        <label className="field">
          <input name="domain" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus={autoFocus}
            placeholder="your-company.com" aria-label="Domain to grade" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <button className="btn" disabled={pending}>{pending ? 'Grading…' : 'Grade it'}</button>
      </form>
      {error ? <div className="form-error" role="alert">{error}</div> : null}
      {examples?.length ? (
        <div className="tries">Try {examples.map((d) => <a key={d} href={`/scan/${d}`} onClick={(e) => { e.preventDefault(); setValue(d); go(d); }}>{d}</a>)}</div>
      ) : null}
    </div>
  );
}
