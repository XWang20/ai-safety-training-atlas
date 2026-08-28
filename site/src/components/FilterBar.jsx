import { CLUSTERS, ORG_META } from '../data/sources.js';

export default function FilterBar({ filters, setFilters, total, shown }) {
  const toggle = (key, val) => setFilters((f) => {
    const cur = new Set(f[key]);
    if (cur.has(val)) cur.delete(val); else cur.add(val);
    return { ...f, [key]: cur };
  });
  const clear = () => setFilters({ cluster: new Set(), org: new Set() });
  const active = Object.values(filters).some((s) => s.size > 0);

  return (
    <div className="filterbar">
      <div className="filter-row">
        <span className="filter-label">主题簇</span>
        {Object.values(CLUSTERS).map((c) => (
          <button key={c.id} className={`chip ${filters.cluster.has(c.id) ? 'on' : ''}`}
                  onClick={() => toggle('cluster', c.id)} title={c.question}>
            <b>{c.id}</b> {c.name}
          </button>
        ))}
        <span className="filter-label filter-label-2">机构</span>
        {Object.entries(ORG_META).map(([k, v]) => (
          <button key={k} className={`chip ${filters.org.has(k) ? 'on' : ''}`} onClick={() => toggle('org', k)}>
            <span className="chip-dot" style={{ background: `var(--org-${k})` }} />
            {v.label}
          </button>
        ))}
        <span className="filter-count">{shown === total ? `${total} 篇` : `${shown} / ${total} 篇`}</span>
        {active && <button className="chip chip-clear" onClick={clear}>清除筛选</button>}
      </div>
    </div>
  );
}
