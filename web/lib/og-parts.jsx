// Pieces shared by the share images (the home card at /og and the per-site result card).
// Satori draws these, so everything is inline styles and plain SVG.
export const OG = { ink: '#0b0d12', ink2: '#414752', ink3: '#6b7280', rule: '#e2e5ea', paper2: '#f5f6f8', blue: '#1d3fe0', amber: '#e08a00', red: '#d92d20' };

// Grade colours match the site: ink for post-quantum, amber for almost, red for not yet.
export const gradeFill = (g) => (g === 'A+' || g === 'A' ? OG.ink : g === 'B' || g === 'C' ? OG.amber : g === 'D' || g === 'F' ? OG.red : OG.ink3);

export function OgMark({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill={OG.blue} />
      <path d="M16 5 25.2 8.1V15.4C25.2 20.9 21.5 24.8 16 27 10.5 24.8 6.8 20.9 6.8 15.4V8.1Z" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M18.6 18.6 26.4 27.2" stroke={OG.blue} strokeWidth="7.2" />
      <path d="M19 19 25.6 26.3" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

export function OgBrand({ name }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', fontSize: 34, letterSpacing: -0.5, color: OG.ink }}>
      <OgMark size={54} />
      <div style={{ display: 'flex', marginLeft: 16 }}>{name}</div>
    </div>
  );
}

// The same lattice as the site hero, as a still.
export function OgLattice({ width = 1200, height = 630 }) {
  const pts = [];
  for (let j = -4; j <= 16; j++) {
    for (let i = -6; i <= 24; i++) {
      const x = i * 54 + j * 19;
      const y = i * 9 + j * 47;
      if (x >= 470 && x <= width + 6 && y >= -6 && y <= height + 6) pts.push([x, y]);
    }
  }
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
      {pts.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2" fill="#b9c0cc" opacity={Math.min(1, (x - 470) / 380).toFixed(2)} />)}
    </svg>
  );
}

export const ogCanvas = {
  width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#ffffff', color: OG.ink, fontFamily: 'sans-serif',
  backgroundImage: 'radial-gradient(circle at 80% 46%, rgba(29,63,224,0.13), rgba(29,63,224,0) 46%)',
};
