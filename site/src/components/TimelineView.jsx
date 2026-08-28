import { useMemo, useState } from 'react';
import { CLUSTERS, ORG_META } from '../data/sources.js';

const W = 1000;
const PAD_L = 128, PAD_R = 34, PAD_T = 34, AXIS_H = 34;
const ROW_H = 34;          // 泳道内一行的高度
const LANE_GAP = 14;       // 泳道之间的间隔
const R_BY_QUALITY = { high: 9.5, 'mid-high': 8, mid: 6.5 };
const BREAK_AT = 2022;       // 断轴位置：2022 前只有 2 篇，线性铺开会浪费近半宽度
const EARLY_FRAC = 0.17;     // 压缩段占绘图区的比例
const BREAK_GAP = 20;        // 断裂处的留白像素
const ORG_VAR = { anthropic: 'var(--org-anthropic)', openai: 'var(--org-openai)' };

// '2017-06-15' | '2017-06' | '2017' → 小数年。缺失部分取月中/年中，避免假精度。
function toNum(d) {
  const p = d.split('-').map(Number);
  const y = p[0], m = p[1] ?? 7, day = p[2] ?? 15;
  return y + ((m - 1) + (day - 1) / 30.4) / 12;
}

export default function TimelineView({ sources, edges, visibleIds, selectedId, onSelect }) {
  const [hover, setHover] = useState(null);

  const { laid, laneMeta, H, years, broken, breakX } = useMemo(() => {
    const all = sources.map((s) => ({ ...s, t: toNum(s.date) }));
    const tMin = Math.floor(Math.min(...all.map((d) => d.t)));
    const tMax = Math.max(...all.map((d) => d.t)) + 0.22;
    const plotW = W - PAD_L - PAD_R;

    // 压缩段内条目过多时退回线性——断轴只在早期确实稀疏时才成立
    const earlyCount = all.filter((d) => d.t < BREAK_AT).length;
    const broken = BREAK_AT > tMin && BREAK_AT < tMax && earlyCount <= 3;

    const earlyW = broken ? EARLY_FRAC * (plotW - BREAK_GAP) : 0;
    const lateW = broken ? plotW - BREAK_GAP - earlyW : plotW;
    const breakX = PAD_L + earlyW + BREAK_GAP / 2;
    const x = broken
      ? (t) => (t < BREAK_AT
          ? PAD_L + ((t - tMin) / (BREAK_AT - tMin)) * earlyW
          : PAD_L + earlyW + BREAK_GAP + ((t - BREAK_AT) / (tMax - BREAK_AT)) * lateW)
      : (t) => PAD_L + ((t - tMin) / (tMax - tMin)) * plotW;

    const laid = [];
    const laneMeta = [];
    let y = PAD_T;
    Object.values(CLUSTERS).forEach((c) => {
      const items = all.filter((d) => d.cluster === c.id).sort((a, b) => a.t - b.t);
      // 同泳道内水平过近的点向下错行，避免遮挡
      const rowLastX = [];
      items.forEach((d) => {
        const px = x(d.t);
        const minGap = Math.max(R_BY_QUALITY[d.quality] * 2 + 10, 34);  // 34 = 最长 ID 标签宽度 + 余量
        let r = 0;
        while (rowLastX[r] !== undefined && px - rowLastX[r] < minGap) r++;
        rowLastX[r] = px;
        d.row = r;
        d.px = px;
      });
      const rows = Math.max(1, rowLastX.length);
      const laneH = rows * ROW_H;
      items.forEach((d) => { d.py = y + d.row * ROW_H + ROW_H / 2; });
      laneMeta.push({ ...c, top: y, height: laneH, count: items.length });
      laid.push(...items);
      y += laneH + LANE_GAP;
    });
    const H = y - LANE_GAP + AXIS_H;
    // 压缩段刻度稀疏（只标有数据的年份），正常段逐年标注
    const years = [];
    for (let yr = tMin; yr <= Math.floor(tMax); yr++) {
      if (broken && yr < BREAK_AT && ![tMin, 2020].includes(yr)) continue;
      years.push({ yr, x: x(yr), compressed: broken && yr < BREAK_AT });
    }
    return { laid, laneMeta, H, years, broken, breakX };
  }, [sources]);

  const posById = useMemo(() => Object.fromEntries(laid.map((n) => [n.id, n])), [laid]);
  const focusId = hover?.id || selectedId;
  const neighbors = useMemo(() => {
    if (!focusId) return null;
    const set = new Set([focusId]);
    edges.forEach((e) => { if (e.s === focusId) set.add(e.t); if (e.t === focusId) set.add(e.s); });
    return set;
  }, [focusId, edges]);

  // 关联线默认不画（时间轴上跨度大、易糊）；只画结论冲突，以及聚焦节点的关联
  const shownEdges = edges.filter((e) => {
    if (!visibleIds.has(e.s) || !visibleIds.has(e.t)) return false;
    if (e.kind === 'conflict') return true;
    return neighbors && (neighbors.has(e.s) && neighbors.has(e.t)) && (e.s === focusId || e.t === focusId);
  });

  return (
    <div className="graph-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="graph-svg" role="img"
           aria-label="AI Safety Training 研究时间轴：横轴为发表时间，纵轴为五个主题簇，颜色区分 Anthropic 与 OpenAI">
        {/* 年份网格 */}
        <g className="tl-grid">
          {years.map((y) => (
            <line key={y.yr} x1={y.x} y1={PAD_T - 12} x2={y.x} y2={H - AXIS_H + 6} className="tl-gridline" />
          ))}
        </g>

        {/* 断轴标记：压缩段与正常段的尺度不同，必须显式可见 */}
        {broken && (
          <g className="tl-break">
            <line x1={breakX} y1={PAD_T - 12} x2={breakX} y2={H - AXIS_H + 6} className="tl-break-line" />
            <g transform={`translate(${breakX}, ${H - AXIS_H + 6})`}>
              <line x1={-6} y1={5} x2={0} y2={-6} className="tl-break-slash" />
              <line x1={0} y1={5} x2={6} y2={-6} className="tl-break-slash" />
            </g>
          </g>
        )}

        {/* 泳道 */}
        {laneMeta.map((l, i) => (
          <g key={l.id}>
            {i % 2 === 1 && (
              <rect x={PAD_L - 8} y={l.top - 4} width={W - PAD_L - PAD_R + 12} height={l.height} className="tl-lane-bg" rx="6" />
            )}
            <text x={PAD_L - 18} y={l.top + l.height / 2 - 6} textAnchor="end" className="tl-lane-id">{l.id}</text>
            <text x={PAD_L - 18} y={l.top + l.height / 2 + 10} textAnchor="end" className="tl-lane-name">{l.short}</text>
          </g>
        ))}

        {/* 关联线 */}
        <g className="tl-edges">
          {shownEdges.map((e, i) => {
            const a = posById[e.s], b = posById[e.t];
            if (!a || !b) return null;
            const mx = (a.px + b.px) / 2;
            const conflict = e.kind === 'conflict';
            return (
              <path key={i} d={`M${a.px},${a.py} Q${mx},${(a.py + b.py) / 2 + (b.py > a.py ? -18 : 18)} ${b.px},${b.py}`}
                    className={`tl-edge ${conflict ? 'tl-edge-conflict' : ''}`}
                    strokeDasharray={conflict ? '5 3' : undefined} fill="none" />
            );
          })}
        </g>

        {/* 数据点 */}
        <g>
          {laid.map((n) => {
            const shown = visibleIds.has(n.id);
            const dim = neighbors && !neighbors.has(n.id);
            const r = R_BY_QUALITY[n.quality];
            const sel = n.id === selectedId;
            return (
              <g key={n.id} transform={`translate(${n.px},${n.py})`}
                 className={`node ${shown ? '' : 'node-hidden'} ${dim ? 'node-dim' : ''}`}
                 onMouseEnter={() => shown && setHover(n)} onMouseLeave={() => setHover(null)}
                 onClick={() => shown && onSelect(n.id === selectedId ? null : n.id)}
                 tabIndex={shown ? 0 : -1} role="button" aria-label={`${n.id} ${n.title}，${n.date}`}
                 onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(n.id === selectedId ? null : n.id); } }}>
                <circle r={r + 9} fill="transparent" />
                {sel && <circle r={r + 6} className="sel-ring" />}
                {n.flagship && <circle r={r + 3.5} className="flagship-ring" />}
                <circle r={r} fill={ORG_VAR[n.org]} stroke="var(--surface-1)" strokeWidth="1.5" />
                <text className="tl-node-id" y={-r - 6} textAnchor="middle">{n.id}</text>
              </g>
            );
          })}
        </g>

        {/* 时间轴 */}
        <g>
          <line x1={PAD_L - 8} y1={H - AXIS_H + 6} x2={W - PAD_R} y2={H - AXIS_H + 6} className="tl-axis" />
          {years.map((y) => (
            <text key={y.yr} x={y.x} y={H - AXIS_H + 26} textAnchor="middle"
                  className={`tl-tick ${y.compressed ? 'tl-tick-compressed' : ''}`}>{y.yr}</text>
          ))}
        </g>
      </svg>

      {hover && (() => {
        const tp = posById[hover.id];
        const fx = tp.px / W;
        // 贴边时翻转方向，避免被容器裁掉
        const dx = fx < 0.19 ? '-6%' : fx > 0.81 ? '-94%' : '-50%';
        const dy = tp.py < 128 ? '22px' : 'calc(-100% - 20px)';
        return (
        <div className="tooltip" style={{ left: `${fx * 100}%`, top: `${(tp.py / H) * 100}%`, transform: `translate(${dx}, ${dy})` }}>
          <div className="tt-head">
            <span className="tt-dot" style={{ background: ORG_VAR[hover.org] }} />
            <strong>{hover.id}</strong>
            <span className="tt-year">{hover.datePrecision ? `${hover.date}（${hover.datePrecision === 'month' ? '仅到月' : '仅到年'}）` : hover.date}</span>
          </div>
          <div className="tt-title">{hover.title}</div>
          <div className="tt-title-zh">{hover.titleZh}</div>
          <div className="tt-meta">{ORG_META[hover.org].label} · {CLUSTERS[hover.cluster].name}</div>
          <div className="tt-sum">{hover.summary}</div>
          <div className="tt-hint">点击查看完整条目</div>
        </div>);
      })()}

      <div className="legend">
        <div className="legend-group">
          <span className="legend-title">机构</span>
          {Object.entries(ORG_META).map(([k, v]) => (
            <span key={k} className="legend-item">
              <span className="legend-swatch" style={{ background: ORG_VAR[k] }} />{v.label}
            </span>
          ))}
        </div>
        <div className="legend-group">
          <span className="legend-title">连线</span>
          <span className="legend-item"><span className="legend-line conflict" />结论冲突（常显）</span>
          <span className="legend-item"><span className="legend-line" />其他关联（悬停时显示）</span>
        </div>
        <div className="legend-note">{broken && <span className="legend-warn">2022 年前横轴已压缩</span>}纵轴＝主题簇 · 点大小＝证据质量评级</div>
      </div>
    </div>
  );
}
