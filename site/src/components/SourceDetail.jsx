import { CLUSTERS, SETUP_META, EDGE_KIND } from '../data/sources.js';

const EV_LABEL = { P: '同行评审 / arXiv 论文', G: '实验室博客（无同行评审）', 'G+P': '博客 + 配套论文' };
const Q_LABEL = { high: '高', 'mid-high': '中高', mid: '中' };

export default function SourceDetail({ source, edges, byId, onSelect, onClose, footerSlot }) {
  if (!source) return null;
  const s = source;
  const rel = edges.filter((e) => e.s === s.id || e.t === s.id);

  return (
    <aside className="detail" aria-label="文献详情">
      <div className="detail-head">
        <div>
          <span className="detail-id">{s.id}</span>
          <span className="detail-cluster">{CLUSTERS[s.cluster].name}</span>
        </div>
        <button className="detail-close" onClick={onClose} aria-label="关闭">✕</button>
      </div>

      <h2 className="detail-title">{s.title}</h2>
      <div className="detail-zh">{s.titleZh}</div>

      <div className="detail-meta">
        <span>{s.authors}</span>
        <span className="dot">·</span>
        <span>{s.venue}</span>
        <span className="dot">·</span>
        <span>{s.date}</span>
        {s.citations != null && <><span className="dot">·</span><span>被引 {s.citations.toLocaleString()}</span></>}
      </div>

      <div className="detail-tags">
        <span className="tag" style={{ borderColor: `var(--setup-${s.setup})` }}>
          <span className="chip-dot" style={{ background: `var(--setup-${s.setup})` }} />
          {SETUP_META[s.setup].label}
        </span>
        <span className="tag">{EV_LABEL[s.evidence]}</span>
        <span className="tag">质量 {Q_LABEL[s.quality]}</span>
        {s.flagship && <span className="tag tag-flag">重点条目</span>}
        {s.caution && <span className="tag tag-caution">易被误读</span>}
        {s.conflict && <span className="tag tag-conflict">结论冲突</span>}
        {s.stale && <span className="tag tag-stale">版本时效提示</span>}
      </div>

      <p className="detail-summary">{s.summary}</p>

      <h3 className="detail-h3">方法</h3>
      <p className="detail-body">{s.method}</p>

      <h3 className="detail-h3">核心发现</h3>
      <ul className="detail-list">
        {s.findings.map((f, i) => <li key={i}>{f}</li>)}
      </ul>

      <h3 className="detail-h3 detail-h3-warn">局限与保留</h3>
      <p className="detail-body detail-limit">{s.limitation}</p>

      {rel.length > 0 && (
        <>
          <h3 className="detail-h3">与其他研究的关系</h3>
          <ul className="detail-rel">
            {rel.map((e, i) => {
              const otherId = e.s === s.id ? e.t : e.s;
              const other = byId[otherId];
              const dir = e.s === s.id ? '→' : '←';
              return (
                <li key={i} className={e.kind === 'conflict' ? 'rel-conflict' : ''}>
                  <button className="rel-link" onClick={() => onSelect(otherId)}>
                    <span className="rel-dir">{dir}</span>
                    <span className="rel-kind">{EDGE_KIND[e.kind].label}</span>
                    <span className="rel-title">{other?.title}</span>
                    <span className="rel-title-zh">{other?.titleZh}</span>
                  </button>
                  <span className="rel-note">{e.note}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {s.siteNote && (
        <div className="detail-note">
          <span className="note-label">编辑注</span>
          {s.siteNote}
        </div>
      )}

      <div className="detail-actions">
        <a className="detail-link" href={s.url} target="_blank" rel="noopener noreferrer">阅读原文 ↗</a>
        {footerSlot}
      </div>
    </aside>
  );
}
