import { useState } from 'react';
import { CLUSTERS, SETUP_META } from '../data/sources.js';

// 无障碍要求：图形之外必须存在等价的表格视图
const COLS = [
  { k: 'id', label: '编号', w: 68 },
  { k: 'titleZh', label: '标题', w: 300 },
  { k: 'cluster', label: '主题簇', w: 150 },
  { k: 'org', label: '机构', w: 92 },
  { k: 'year', label: '年份', w: 62 },
  { k: 'setup', label: '证据来源', w: 96 },
  { k: 'evidence', label: '类型', w: 96 },
  { k: 'citations', label: '被引', w: 74 },
];
const EV = { P: '论文', G: '博客', 'G+P': '博客+论文' };
const ORG = { anthropic: 'Anthropic', openai: 'OpenAI' };

export default function TableView({ sources, onSelect }) {
  const [sort, setSort] = useState({ k: 'id', asc: true });
  const rows = [...sources].sort((a, b) => {
    let va = a[sort.k], vb = b[sort.k];
    if (sort.k === 'setup') { va = SETUP_META[va].rank; vb = SETUP_META[vb].rank; }
    if (sort.k === 'citations') { va = va ?? -1; vb = vb ?? -1; }
    if (va === vb) return 0;
    return (va > vb ? 1 : -1) * (sort.asc ? 1 : -1);
  });

  return (
    <div className="tablewrap">
      <table className="srctable">
        <thead>
          <tr>
            {COLS.map((c) => (
              <th key={c.k} style={{ width: c.w }}
                  onClick={() => setSort((s) => ({ k: c.k, asc: s.k === c.k ? !s.asc : true }))}
                  aria-sort={sort.k === c.k ? (sort.asc ? 'ascending' : 'descending') : 'none'}>
                {c.label}{sort.k === c.k && <span className="sort-caret">{sort.asc ? '▲' : '▼'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id} onClick={() => onSelect(s.id)} tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') onSelect(s.id); }}>
              <td className="mono">{s.id}</td>
              <td>
                {s.titleZh}
                {s.flagship && <span className="row-flag">重点</span>}
                {s.caution && <span className="row-caution">易误读</span>}
              </td>
              <td>{CLUSTERS[s.cluster].name}</td>
              <td>{ORG[s.org]}</td>
              <td className="mono">{s.year}</td>
              <td>
                <span className="chip-dot" style={{ background: `var(--setup-${s.setup})` }} />
                {SETUP_META[s.setup].short}
              </td>
              <td>{EV[s.evidence]}</td>
              <td className="mono">{s.citations?.toLocaleString() ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
