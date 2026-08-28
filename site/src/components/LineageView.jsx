import { useMemo, useState } from 'react';
import { LINEAGES, LINEAGE_STATUS } from '../data/lineages.js';

const W = 1000, PAD_L = 214, PAD_R = 30, PAD_T = 26, AXIS_H = 30;
const ROW_H = 62, LANE_PAD = 16;
const BREAK_AT = 2022, EARLY_FRAC = 0.13, BREAK_GAP = 18;
const ORG_VAR = { anthropic: 'var(--org-anthropic)', openai: 'var(--org-openai)' };

function toNum(d) {
  const p = d.split('-').map(Number);
  return p[0] + ((p[1] ?? 7) - 1 + ((p[2] ?? 15) - 1) / 30.4) / 12;
}

export default function LineageView({ sources, onSelect }) {
  const [hover, setHover] = useState(null);
  const [openId, setOpenId] = useState(null);
  const byId = useMemo(() => Object.fromEntries(sources.map((s) => [s.id, s])), [sources]);

  const { rows, H, years, breakX, conflictPairs } = useMemo(() => {
    const all = sources.map((s) => toNum(s.date));
    const tMin = Math.floor(Math.min(...all));
    const tMax = Math.max(...all) + 0.2;
    const plotW = W - PAD_L - PAD_R;
    const earlyW = EARLY_FRAC * (plotW - BREAK_GAP);
    const lateW = plotW - BREAK_GAP - earlyW;
    const x = (t) => (t < BREAK_AT
      ? PAD_L + ((t - tMin) / (BREAK_AT - tMin)) * earlyW
      : PAD_L + earlyW + BREAK_GAP + ((t - BREAK_AT) / (tMax - BREAK_AT)) * lateW);

    const rows = LINEAGES.map((L, i) => ({
      ...L,
      y: PAD_T + i * (ROW_H + LANE_PAD) + ROW_H / 2,
      nodes: (() => {
        // 同链内时间相近的节点，标签交替上下，避免挤在一起
        let lastX = -1e9, tier = 0;
        return L.chain.map((id) => {
          const px = x(toNum(byId[id].date));
          tier = px - lastX < 34 ? (tier + 1) % 3 : 0;
          lastX = px;
          return { ...byId[id], px, tier };
        });
      })(),
    }));
    const years = [];
    for (let yr = tMin; yr <= Math.floor(tMax); yr++) {
      if (yr < BREAK_AT && ![tMin, 2020].includes(yr)) continue;
      years.push({ yr, x: x(yr), compressed: yr < BREAK_AT });
    }
    // L4 内部的跨实验室冲突：在链上标出
    const conflictPairs = { L4: ['T2-8', 'T1-12'] };
    return { rows, H: PAD_T + LINEAGES.length * (ROW_H + LANE_PAD) + AXIS_H, years,
             breakX: PAD_L + earlyW + BREAK_GAP / 2, conflictPairs };
  }, [sources, byId]);

  return (
    <div className="lineage-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="lineage-svg" role="img"
           aria-label="技术演化谱系：13 条技术线按时间排列，每行是一条从提出到改进或被质疑的演化链">
        {years.map((y) => (
          <line key={y.yr} x1={y.x} y1={PAD_T - 14} x2={y.x} y2={H - AXIS_H + 4} className="tl-gridline" />
        ))}
        <line x1={breakX} y1={PAD_T - 14} x2={breakX} y2={H - AXIS_H + 4} className="tl-break-line" />
        <g transform={`translate(${breakX}, ${H - AXIS_H + 4})`}>
          <line x1={-6} y1={5} x2={0} y2={-6} className="tl-break-slash" />
          <line x1={0} y1={5} x2={6} y2={-6} className="tl-break-slash" />
        </g>

        {rows.map((L, i) => {
          const open = openId === L.id;
          return (
            <g key={L.id} className={`lin-row ${open ? 'lin-open' : ''}`}
               onClick={() => setOpenId(open ? null : L.id)}>
              {i % 2 === 1 && <rect x={PAD_L - 10} y={L.y - ROW_H / 2} width={W - PAD_L - PAD_R + 14}
                                    height={ROW_H} className="tl-lane-bg" rx="6" />}
              <text x={PAD_L - 22} y={L.y - 6} textAnchor="end" className="lin-name">{L.name}</text>
              <text x={PAD_L - 22} y={L.y + 9} textAnchor="end" className="lin-era">{L.era}</text>
              <text x={PAD_L - 22} y={L.y + 22} textAnchor="end"
                    className={`lin-status lin-status-${L.status}`}>{LINEAGE_STATUS[L.status].label}</text>

              {/* 演化链：相邻节点连线，箭头指向后继 */}
              {L.nodes.slice(0, -1).map((n, j) => {
                const nx = L.nodes[j + 1];
                const pair = conflictPairs[L.id];
                const isConflict = pair && ((n.id === pair[0] && nx.id === pair[1]) || (n.id === pair[1] && nx.id === pair[0]));
                return (
                  <line key={j} x1={n.px + 7} y1={L.y} x2={nx.px - 7} y2={L.y}
                        className={`lin-link ${isConflict ? 'lin-link-conflict' : ''}`}
                        markerEnd={isConflict ? 'url(#lin-arrow-c)' : 'url(#lin-arrow)'} />
                );
              })}
              {L.nodes.map((n) => (
                <g key={n.id} transform={`translate(${n.px},${L.y})`} className="lin-node"
                   onMouseEnter={(e) => { e.stopPropagation(); setHover({ ...n, y: L.y }); }}
                   onMouseLeave={() => setHover(null)}
                   onFocus={() => setHover({ ...n, y: L.y })}
                   onBlur={() => setHover(null)}
                   onClick={(e) => { e.stopPropagation(); onSelect(n.id); }}
                   tabIndex={0} role="button" aria-label={`${n.id} ${n.title}`}
                   onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onSelect(n.id); } }}>
                  <circle r={9.5} fill="transparent" />
                  <circle r={6.5} fill={ORG_VAR[n.org]} stroke="var(--surface-1)" strokeWidth="1.5" />
                  <text className="lin-node-id" y={[-11, 17, -22][n.tier]} textAnchor="middle">{n.id}</text>
                </g>
              ))}
            </g>
          );
        })}

        <defs>
          <marker id="lin-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
            <path d="M0,1.5 L8,5 L0,8.5" fill="none" stroke="var(--text-muted)" strokeWidth="1.8" />
          </marker>
          <marker id="lin-arrow-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
            <path d="M0,1.5 L8,5 L0,8.5" fill="none" stroke="var(--status-critical)" strokeWidth="2" />
          </marker>
        </defs>

        <line x1={PAD_L - 10} y1={H - AXIS_H + 4} x2={W - PAD_R} y2={H - AXIS_H + 4} className="tl-axis" />
        {years.map((y) => (
          <text key={y.yr} x={y.x} y={H - AXIS_H + 22} textAnchor="middle"
                className={`tl-tick ${y.compressed ? 'tl-tick-compressed' : ''}`}>{y.yr}</text>
        ))}
      </svg>

      {hover && (
        <div className="tooltip lin-tip" style={{
          left: `${(hover.px / W) * 100}%`, top: `${(hover.y / H) * 100}%`,
          transform: `translate(${hover.px / W < 0.24 ? '-4%' : hover.px / W > 0.78 ? '-96%' : '-50%'}, calc(-100% - 16px))`,
        }}>
          <div className="tt-head">
            <span className="tt-dot" style={{ background: ORG_VAR[hover.org] }} />
            <strong>{hover.id}</strong><span className="tt-year">{hover.date}</span>
          </div>
          <div className="tt-title">{hover.title}</div>
          <div className="tt-title-zh">{hover.titleZh}</div>
          <div className="tt-sum">{hover.summary}</div>
        </div>
      )}

      <div className="lin-detail-list">
        {LINEAGES.map((L) => (
          <article key={L.id} className={`lin-card ${openId === L.id ? 'on' : ''} ${L.status === 'contested' ? 'lin-card-contested' : ''}`}
                   onMouseEnter={() => setOpenId(L.id)}>
            <div className="lin-card-head">
              <span className="lin-card-name">{L.name}</span>
              <span className={`lin-badge lin-status-${L.status}`}>{LINEAGE_STATUS[L.status].label}</span>
              <span className="lin-card-era">{L.era} · {L.chain.length} 篇</span>
            </div>
            <div className="lin-q">{L.question}</div>
            <p className="lin-arc">{L.arc}</p>
            {L.conflictNote && <div className="lin-conflict">{L.conflictNote}</div>}
            <div className="refs">
              {L.chain.map((id) => (
                <button key={id} className="ref-chip" onClick={() => onSelect(id)} title={byId[id]?.title}>{id}</button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
