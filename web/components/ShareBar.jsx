'use client';
import { useState } from 'react';

export default function ShareBar({ url, text }) {
  const [copied, setCopied] = useState(false);
  const x = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const li = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} };
  return (
    <div className="sharebar">
      <a className="btn small" href={x} target="_blank" rel="noopener noreferrer">Post on X</a>
      <a className="btn small ghost" href={li} target="_blank" rel="noopener noreferrer">Share on LinkedIn</a>
      <button type="button" className="btn small ghost" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
    </div>
  );
}
