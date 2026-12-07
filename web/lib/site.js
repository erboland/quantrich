// Everything brand-specific lives here. Rename the product by editing this file.
export const SITE = {
  name: 'Quant.rich',
  tagline: 'Has your bank switched to post-quantum encryption?',
  // On Vercel the production URL is picked up automatically; set NEXT_PUBLIC_SITE_URL once you attach a custom domain.
  url: (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3210')).replace(/\/$/, ''),
  // contact is optional; until it is set, corrections go through the repository's issues.
  contact: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
  repo: process.env.NEXT_PUBLIC_REPO_URL || 'https://github.com/erboland/quantrich',
  xHandle: process.env.NEXT_PUBLIC_X_HANDLE || '',
};

export const GRADE_META = {
  'A+': { label: 'Post-quantum key exchange and certificate', tone: 'a', short: 'Fully post-quantum' },
  A: { label: 'Post-quantum key exchange is on', tone: 'a', short: 'Post-quantum' },
  B: { label: 'Post-quantum available, not preferred', tone: 'b', short: 'Almost' },
  C: { label: 'TLS 1.3, classical key exchange only', tone: 'c', short: 'Harvestable' },
  D: { label: 'TLS 1.2 only', tone: 'd', short: 'Needs TLS 1.3' },
  F: { label: 'No forward secrecy or obsolete TLS', tone: 'f', short: 'Exposed today' },
};
export const gradeTone = (g) => GRADE_META[g]?.tone || 'n';

// Sign-ups need somewhere durable to go: a private Vercel Blob store (BLOB_READ_WRITE_TOKEN), a webhook
// (WAITLIST_WEBHOOK_URL), or the local .data/ file when running on your own machine. On a serverless host with
// neither configured, the form stays hidden instead of failing.
export const WAITLIST_ENABLED = !!process.env.BLOB_READ_WRITE_TOKEN || !!process.env.WAITLIST_WEBHOOK_URL || !process.env.VERCEL;
