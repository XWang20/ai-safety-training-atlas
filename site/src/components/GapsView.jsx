import { GLOBAL_GAPS, CLUSTER_GAPS, TOP_THREE } from '../data/gaps.js';
import { CLUSTERS } from '../data/sources.js';

const SEV = {
  critical: { label: '最高优先级', color: 'var(--status-critical)' },
  high: { label: '高', color: 'var(--status-serious)' },
  mid: { label: '中', color: 'var(--status-warning)' },
};

export default function GapsView({ byId, onSelect }) {
  return (
    <div className="gaps">
      <header className="gaps-intro">
        <h2>未解与失败</h2>
        <p>
          科普内容通常只讲成功。但本图谱里最有信息量的部分，恰恰是各篇研究自己写下的保留、
          实验室之间尚未裁决的冲突，以及那些被埋在正面叙事内部的负面结果。
          下面每一条都标注了来源——点击引用可跳回原始条目。
        </p>
      </header>

      <section className="top3">
        <h3 className="section-h">如果只做三件事</h3>
        <p className="section-sub">按杠杆率（能解决多少下游不确定性）× 可执行性（今天就能做）排序</p>
        <div className="top3-grid">
          {TOP_THREE.map((t) => (
            <article key={t.rank} className="top3-card">
              <div className="top3-rank">{t.rank}</div>
              <h4>{t.title}</h4>
              <p>{t.why}</p>
              <RefList refs={t.refs} byId={byId} onSelect={onSelect} />
            </article>
          ))}
        </div>
      </section>

      <section>
        <h3 className="section-h">全局缺口</h3>
        <p className="section-sub">跨越全部五个方向、无法靠单一研究弥补的结构性问题</p>
        <div className="gap-list">
          {GLOBAL_GAPS.map((g) => (
            <article key={g.id} className="gap-card">
              <div className="gap-head">
                <span className="gap-id">{g.id}</span>
                <h4>{g.title}</h4>
                <span className="gap-sev" style={{ color: SEV[g.severity].color, borderColor: SEV[g.severity].color }}>
                  {SEV[g.severity].label}
                </span>
              </div>
              <p className="gap-body">{g.body}</p>
              <div className="gap-focus">
                <span className="focus-label">后续应 focus</span>
                {g.focus}
              </div>
              <RefList refs={g.refs} byId={byId} onSelect={onSelect} />
            </article>
          ))}
        </div>
      </section>

      <section>
        <h3 className="section-h">分方向薄弱点</h3>
        <p className="section-sub">共 29 项，按主题簇归类。标 ★ 的是本站认为杠杆率最高的几项</p>
        {Object.entries(CLUSTER_GAPS).map(([cid, items]) => (
          <div key={cid} className="cluster-gaps">
            <h4 className="cluster-gaps-title">
              <span className="cluster-badge">{cid}</span>
              {CLUSTERS[cid].name}
              <span className="cluster-q">{CLUSTERS[cid].question}</span>
            </h4>
            <div className="gap-list">
              {items.map((w) => (
                <article key={w.id} className={`gap-card gap-card-sm ${w.conflict ? 'gap-conflict' : ''}`}>
                  <div className="gap-head">
                    <span className="gap-id">{w.id}</span>
                    <h4>{w.title}{w.top && <span className="gap-star">★</span>}</h4>
                    {w.conflict && <span className="gap-sev" style={{ color: 'var(--status-critical)', borderColor: 'var(--status-critical)' }}>结论冲突</span>}
                  </div>
                  <p className="gap-body">{w.body}</p>
                  <div className="gap-focus">
                    <span className="focus-label">后续应 focus</span>
                    {w.focus}
                  </div>
                  <RefList refs={w.refs} byId={byId} onSelect={onSelect} />
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function RefList({ refs, byId, onSelect }) {
  if (!refs?.length) return null;
  return (
    <div className="refs">
      {refs.map((r) => (
        <button key={r} className="ref-chip" onClick={() => onSelect(r)}
                title={byId[r]?.titleZh}>{r}</button>
      ))}
    </div>
  );
}
