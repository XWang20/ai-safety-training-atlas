import { CLUSTERS, SETUP_META } from '../data/sources.js';

const ORGS = { anthropic: 'Anthropic', openai: 'OpenAI' };
const EVIDENCE = { P: '论文', G: '实验室博客', 'G+P': '博客+论文' };

export default function FilterBar({ filters, setFilters, total, shown }) {
  const toggle = (key, val) => setFilters((f) => {
    const cur = new Set(f[key]);
    cur.has(val) ? cur.delete(val) : cur.add(val);
    return { ...f, [key]: cur };
  });
  const clear = () => setFilters({ cluster: new Set(), org: new Set(), setup: new Set(), evidence: new Set() });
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
      </div>
      <div className="filter-row">
        <span className="filter-label">证据来源</span>
        {['production', 'semi', 'synthetic', 'none'].map((k) => (
          <button key={k} className={`chip ${filters.setup.has(k) ? 'on' : ''}`}
                  onClick={() => toggle('setup', k)} title={SETUP_META[k].desc}>
            <span className="chip-dot" style={{ background: `var(--setup-${k})` }} />
            {SETUP_META[k].label}
          </button>
        ))}
        <span className="filter-label filter-label-2">机构</span>
        {Object.entries(ORGS).map(([k, v]) => (
          <button key={k} className={`chip ${filters.org.has(k) ? 'on' : ''}`} onClick={() => toggle('org', k)}>{v}</button>
        ))}
        <span className="filter-label filter-label-2">类型</span>
        {Object.entries(EVIDENCE).map(([k, v]) => (
          <button key={k} className={`chip ${filters.evidence.has(k) ? 'on' : ''}`} onClick={() => toggle('evidence', k)}>{v}</button>
        ))}
        <span className="filter-count">
          {shown === total ? `${total} 篇` : `${shown} / ${total} 篇`}
        </span>
        {active && <button className="chip chip-clear" onClick={clear}>清除筛选</button>}
      </div>
    </div>
  );
}
