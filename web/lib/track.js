'use client';
import { track } from '@vercel/analytics';

// Counts one sign-up in the visit counter: which form, and which site the visitor came from.
// It never sends the email address or anything else the visitor typed.
export function trackSignup(form) {
  try {
    let from = 'direct';
    try {
      if (document.referrer) {
        const h = new URL(document.referrer).hostname.replace(/^www\./, '');
        if (h && h !== location.hostname.replace(/^www\./, '')) from = h;
      }
    } catch {}
    track('signup', { form: String(form).slice(0, 40), from: from.slice(0, 80) });
  } catch {}
}
