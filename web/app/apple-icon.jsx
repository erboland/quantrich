import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

// Touch icon: the same shield as app/icon.svg, full-bleed because iOS rounds the corners itself.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#1d3fe0' }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path d="M16 5 25.2 8.1V15.4C25.2 20.9 21.5 24.8 16 27 10.5 24.8 6.8 20.9 6.8 15.4V8.1Z" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M18.6 18.6 26.4 27.2" stroke="#1d3fe0" strokeWidth="7.2" />
          <path d="M19 19 25.6 26.3" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      </div>
    ),
    size,
  );
}
