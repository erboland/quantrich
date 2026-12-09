import data from '@/data/leaderboard.json';

const ORDER = { 'A+': 0, A: 1, B: 2, C: 3, D: 4, F: 5 };

export function getLeaderboard() {
  const rows = data.results.map((r) => ({
    name: r.name, domain: r.domain, host: r.host || r.domain, category: r.category, region: r.region,
    ok: !!r.ok, grade: r.ok ? r.grade : null, tls: r.ok ? r.tlsVersion : null,
    kx: r.ok ? r.keyExchange.selected : null, pq: r.ok ? r.keyExchange.pqPreferred : null,
    checked: r.crossChecked === true, error: r.ok ? null : r.error,
    // Notes we add by hand to a leaderboard row (for example, a site whose servers answer differently).
    notes: r.notes?.length ? r.notes : null,
  }));
  const graded = rows.filter((r) => r.ok);
  const finance = graded.filter((r) => r.category !== 'bench');
  const count = (list, g) => list.filter((r) => r.grade === g).length;
  const pq = finance.filter((r) => r.pq).length;
  const byCategory = Object.entries(data.categories).map(([key, label]) => {
    const list = graded.filter((r) => r.category === key);
    return { key, label, total: list.length, pq: list.filter((r) => r.pq).length };
  });
  const notYet = finance.filter((r) => !r.pq).sort((a, b) => ORDER[b.grade] - ORDER[a.grade] || a.name.localeCompare(b.name));
  return {
    generatedAt: data.generatedAt,
    categories: data.categories,
    rows,
    stats: {
      targets: rows.length, graded: graded.length, finance: finance.length, pq, notYet: finance.length - pq,
      pct: finance.length ? Math.round((pq / finance.length) * 100) : 0,
      grades: Object.fromEntries(['A+', 'A', 'B', 'C', 'D', 'F'].map((g) => [g, count(finance, g)])),
      ungraded: rows.length - graded.length,
      crossChecked: graded.filter((r) => r.checked).length,
    },
    byCategory,
    notYet,
  };
}
export const gradeOrder = ORDER;
