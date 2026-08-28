import { ORG_META } from '../data/sources.js';

// 统计条呼应时间轴：这个领域的产出高度集中在最近两年。
// setup 的核心事实（55 篇中仍只有 2 篇触及真实生产）以文字保留，不再用色阶——
// 图谱已改为按机构着色，色阶会被误读为图例。
export default function StatBar({ sources }) {
  const yMin = Math.min(...sources.map((s) => s.year));
  const yMax = Math.max(...sources.map((s) => s.year));
  // 补全无产出的年份（2018/2019/2021），否则横轴不是等距时间
  const years = Array.from({ length: yMax - yMin + 1 }, (_, i) => yMin + i);
  const byYear = years.map((y) => ({
    year: y,
    anthropic: sources.filter((s) => s.year === y && s.org === 'anthropic').length,
    openai: sources.filter((s) => s.year === y && s.org === 'openai').length,
  }));
  const max = Math.max(...byYear.map((d) => d.anthropic + d.openai));
  const recent = sources.filter((s) => s.year >= 2024).length;
  const prod = sources.filter((s) => s.setup === 'production').length;

  return (
    <section className="statbar">
      <div className="stat-hero">
        <div className="hero-num">{recent}<span className="hero-den"> / {sources.length}</span></div>
        <div className="hero-label">
          发表于 2024 年之后<span className="hero-scope">全部 {sources.length} 篇，不随筛选变化</span>
          <div className="hero-sub">
            这个领域的公开产出高度集中在最近两年——2017 到 2021 年间只有 {sources.filter((s) => s.year <= 2021).length} 篇。
            另一个值得记住的比例：只有 <b>{prod} 篇</b>触及真实生产环境，其余均为人造或半真实场景。
          </div>
        </div>
      </div>

      <div className="year-chart" role="img"
           aria-label={byYear.map((d) => `${d.year} 年 ${d.anthropic + d.openai} 篇`).join('，')}>
        {byYear.map((d) => (
          <div key={d.year} className="year-col" title={`${d.year}：Anthropic ${d.anthropic} · OpenAI ${d.openai}`}>
            {d.anthropic > 0 && (
              <div className="year-seg" style={{ height: `${(d.anthropic / max) * 100}%`, background: 'var(--org-anthropic)' }} />
            )}
            {d.openai > 0 && (
              <div className="year-seg" style={{ height: `${(d.openai / max) * 100}%`, background: 'var(--org-openai)' }} />
            )}
          </div>
        ))}
      </div>
      <div className="year-labels">
        {byYear.map((d) => (
          <span key={d.year} className="year-label">
            <span className="year-total">{d.anthropic + d.openai}</span>{d.year}
          </span>
        ))}
      </div>
      <div className="stat-keys">
        {Object.entries(ORG_META).map(([k, v]) => (
          <span key={k} className="stat-key">
            <span className="legend-swatch" style={{ background: `var(--org-${k})` }} />
            {v.label}<b>{sources.filter((s) => s.org === k).length}</b>
          </span>
        ))}
      </div>
    </section>
  );
}
