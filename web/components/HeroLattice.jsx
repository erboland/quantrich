// Hero background. Post-quantum key exchange (ML-KEM) is built on lattices: regular grids of points where
// finding the short way between two of them is the hard problem. This draws one, and traces a few short paths.
const B1 = [54, 9];
const B2 = [19, 47];
const W = 940;
const H = 720;
const at = (i, j) => [i * B1[0] + j * B2[0], i * B1[1] + j * B2[1]];

const POINTS = [];
for (let j = -4; j <= 17; j++) {
  for (let i = -8; i <= 19; i++) {
    const [x, y] = at(i, j);
    if (x >= -8 && x <= W + 8 && y >= -8 && y <= H + 8) POINTS.push([x, y]);
  }
}

// Each walk is a run of neighbouring lattice points, in lattice coordinates.
const WALKS = [
  { d: 0.4, steps: [[10, -1], [11, -1], [12, -1], [12, 0], [13, 0], [14, 0]] },
  { d: 2.2, steps: [[-2, 14], [-1, 14], [-1, 13], [0, 13], [1, 13], [2, 13]] },
  { d: 4.3, steps: [[12, 9], [13, 9], [13, 10], [14, 10], [14, 11]] },
  { d: 6.1, steps: [[-2, 6], [-1, 6], [-1, 5], [0, 5], [0, 4]] },
  { d: 3.2, steps: [[3, -1], [4, -1], [5, -1], [5, 0], [6, 0]] },
  { d: 1.3, steps: [[5, 13], [6, 13], [7, 13], [7, 12], [8, 12]] },
  { d: 5.2, steps: [[14, 3], [14, 4], [15, 4], [15, 5]] },
  { d: 7.3, steps: [[-4, 10], [-3, 10], [-3, 9], [-2, 9]] },
];

export default function HeroLattice() {
  return (
    <svg className="hero-lattice" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <g className="pts">{POINTS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.7" />)}</g>
      {WALKS.map((w, k) => {
        const p = w.steps.map(([i, j]) => at(i, j));
        const [sx, sy] = p[0];
        const [ex, ey] = p[p.length - 1];
        return (
          <g key={k} style={{ '--d': `${w.d}s` }}>
            <path className="walk" pathLength="1" d={`M${p.map(([x, y]) => `${x} ${y}`).join('L')}`} />
            <circle className="node start" cx={sx} cy={sy} r="3.2" />
            <circle className="node end" cx={ex} cy={ey} r="3.2" />
          </g>
        );
      })}
    </svg>
  );
}
