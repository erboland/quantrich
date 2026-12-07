export default function GradeBar({ grades }) {
  const total = Object.values(grades).reduce((a, b) => a + b, 0) || 1;
  const seg = [['a', (grades['A+'] || 0) + (grades.A || 0)], ['b', grades.B || 0], ['c', grades.C || 0], ['d', grades.D || 0], ['f', grades.F || 0]];
  return (
    <div className="bar" role="img" aria-label={seg.map(([k, n]) => `${k.toUpperCase()}: ${n}`).join(', ')}>
      {seg.map(([k, n]) => (n ? <i key={k} className={k} style={{ width: `${(n / total) * 100}%` }} /> : null))}
    </div>
  );
}
