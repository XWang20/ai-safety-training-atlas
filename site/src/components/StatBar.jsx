import { SETUP_META } from '../data/sources.js';

// 统计条的存在理由：Setup 分布是本图谱最重要的单一事实。
// 39 篇中只有 2 篇触及真实生产环境 —— 这个比例本身就是结论。
export default function StatBar({ sources }) {
  const counts = { production: 0, semi: 0, synthetic: 0, none: 0 };
  sources.forEach((s) => { counts[s.setup] += 1; });
  const total = sources.length || 1;
  const order = ['production', 'semi', 'synthetic', 'none'];

  return (
    <section className="statbar">
      <div className="stat-hero">
        <div className="hero-num">{counts.production}<span className="hero-den"> / {sources.length}</span></div>
        <div className="hero-label">
          触及真实生产环境的研究
          <div className="hero-sub">其余均为人造场景、半真实环境，或不涉及失调 setup</div>
        </div>
      </div>

      <div className="stat-bar-track" role="img"
           aria-label={order.map((k) => `${SETUP_META[k].label} ${counts[k]} 篇`).join('，')}>
        {order.map((k) => counts[k] > 0 && (
          <div key={k} className="stat-seg" style={{
            width: `${(counts[k] / total) * 100}%`,
            background: `var(--setup-${k})`,
          }} title={`${SETUP_META[k].label}：${counts[k]} 篇`} />
        ))}
      </div>
      <div className="stat-keys">
        {order.map((k) => (
          <span key={k} className="stat-key">
            <span className="legend-swatch" style={{ background: `var(--setup-${k})` }} />
            {SETUP_META[k].label}
            <b>{counts[k]}</b>
          </span>
        ))}
      </div>
    </section>
  );
}
