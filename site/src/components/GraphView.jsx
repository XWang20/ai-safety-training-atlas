import { useEffect, useMemo, useRef, useState } from 'react';
import {
  forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY,
} from 'd3-force';
import { CLUSTERS, SETUP_META, EDGE_KIND } from '../data/sources.js';

const W = 1000, H = 610;

// 五个主题簇的空间锚点——主题簇由空间位置 + 直接标签承载，不占用颜色通道。
// 颜色通道留给 Setup（证据来源真实度），即报告认定的最重要变量。
const ANCHORS = {
  T1: { x: 0.15 * W, y: 0.36 * H, lx: 0.16 * W, ly: 0.062 * H },
  T2: { x: 0.47 * W, y: 0.22 * H, lx: 0.48 * W, ly: 0.05 * H },
  T3: { x: 0.85 * W, y: 0.38 * H, lx: 0.855 * W, ly: 0.085 * H },
  T4: { x: 0.28 * W, y: 0.78 * H, lx: 0.19 * W, ly: 0.965 * H },
  T5: { x: 0.70 * W, y: 0.76 * H, lx: 0.755 * W, ly: 0.965 * H },
};

const R_BY_QUALITY = { high: 13, 'mid-high': 10.5, mid: 8.5 };
const SETUP_VAR = {
  synthetic: 'var(--setup-synthetic)',
  semi: 'var(--setup-semi)',
  production: 'var(--setup-production)',
  none: 'var(--setup-none)',
};

export default function GraphView({ sources, edges, visibleIds, selectedId, onSelect }) {
  const [nodes, setNodes] = useState([]);
  const [hover, setHover] = useState(null);
  const [drag, setDrag] = useState(null);
  const simRef = useRef(null);
  const svgRef = useRef(null);

  // 布局只算一次（全量节点），筛选只改变可见性 —— 位置稳定，避免「筛选即重排」
  useEffect(() => {
    const ns = sources.map((s) => ({
      ...s,
      x: ANCHORS[s.cluster].x + (Math.random() - 0.5) * 90,
      y: ANCHORS[s.cluster].y + (Math.random() - 0.5) * 90,
    }));
    const ls = edges.map((e) => ({ ...e, source: e.s, target: e.t }));
    const sim = forceSimulation(ns)
      .force('link', forceLink(ls).id((d) => d.id).distance((d) => (d.kind === 'same' ? 46 : 78)).strength(0.11))
      .force('charge', forceManyBody().strength(-235))
      .force('collide', forceCollide().radius((d) => R_BY_QUALITY[d.quality] + 15))
      .force('x', forceX((d) => ANCHORS[d.cluster].x).strength(0.46))
      .force('y', forceY((d) => ANCHORS[d.cluster].y).strength(0.46))
      .stop();
    for (let i = 0; i < 400; i++) sim.tick();
    ns.forEach((n) => {
      n.x = Math.max(34, Math.min(W - 34, n.x));
      n.y = Math.max(46, Math.min(H - 46, n.y));
    });
    simRef.current = sim;
    setNodes(ns.map((n) => ({ ...n })));
  }, [sources, edges]);

  const posById = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);
  const isVisible = (id) => visibleIds.has(id);

  // 与选中/悬停节点直接相连的邻居
  const focusId = hover?.id || selectedId;
  const neighbors = useMemo(() => {
    if (!focusId) return null;
    const set = new Set([focusId]);
    edges.forEach((e) => {
      if (e.s === focusId) set.add(e.t);
      if (e.t === focusId) set.add(e.s);
    });
    return set;
  }, [focusId, edges]);

  function pointerPos(evt) {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function onPointerDown(evt, n) {
    evt.currentTarget.setPointerCapture(evt.pointerId);
    setDrag({ id: n.id, moved: false });
  }
  function onPointerMove(evt) {
    if (!drag) return;
    const p = pointerPos(evt);
    setDrag((d) => (d ? { ...d, moved: true } : d));
    setNodes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, x: p.x, y: p.y } : n)));
  }
  function onPointerUp(evt, n) {
    if (drag && !drag.moved) onSelect(n.id === selectedId ? null : n.id);
    setDrag(null);
  }

  return (
    <div className="graph-wrap">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="graph-svg" role="img"
           aria-label="AI Safety Training 研究图谱：39 篇文献按五个主题簇分布，节点颜色表示证据来源的真实程度">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,1 L9,5 L0,9" fill="none" stroke="var(--baseline)" strokeWidth="1.6" />
          </marker>
          <marker id="arrow-conflict" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,1 L9,5 L0,9" fill="none" stroke="var(--status-critical)" strokeWidth="1.8" />
          </marker>
        </defs>

        {/* 簇标签：主题簇的身份由文字直接承载 */}
        {Object.values(CLUSTERS).map((c) => (
          <text key={c.id} x={ANCHORS[c.id].lx} y={ANCHORS[c.id].ly} className="cluster-label"
                textAnchor="middle">
            <tspan className="cluster-label-id">{c.id}</tspan>
            <tspan dx="7">{c.name}</tspan>
          </text>
        ))}

        {/* 边 */}
        <g className="edges">
          {edges.map((e, i) => {
            const a = posById[e.s], b = posById[e.t];
            if (!a || !b) return null;
            const shown = isVisible(e.s) && isVisible(e.t);
            const dim = neighbors && !(neighbors.has(e.s) && neighbors.has(e.t));
            const conflict = e.kind === 'conflict';
            return (
              <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                    className={`edge ${conflict ? 'edge-conflict' : ''} ${dim ? 'edge-dim' : ''}`}
                    opacity={shown ? (dim ? 0.12 : conflict ? 0.95 : 0.6) : 0.05}
                    strokeDasharray={conflict ? '5 3' : e.kind === 'same' ? '2 3' : undefined}
                    markerEnd={shown && !dim ? (conflict ? 'url(#arrow-conflict)' : 'url(#arrow)') : undefined} />
            );
          })}
        </g>

        {/* 节点 */}
        <g className="nodes">
          {nodes.map((n) => {
            const shown = isVisible(n.id);
            const dim = neighbors && !neighbors.has(n.id);
            const r = R_BY_QUALITY[n.quality];
            const sel = n.id === selectedId;
            return (
              <g key={n.id} transform={`translate(${n.x},${n.y})`}
                 className={`node ${shown ? '' : 'node-hidden'} ${dim ? 'node-dim' : ''} ${sel ? 'node-sel' : ''}`}
                 onPointerDown={(e) => shown && onPointerDown(e, n)}
                 onPointerMove={onPointerMove}
                 onPointerUp={(e) => shown && onPointerUp(e, n)}
                 onMouseEnter={() => shown && setHover(n)}
                 onMouseLeave={() => setHover(null)}
                 tabIndex={shown ? 0 : -1}
                 role="button"
                 aria-label={`${n.id} ${n.titleZh}`}
                 onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(n.id === selectedId ? null : n.id); } }}>
                {/* 命中区大于标记本身 */}
                <circle r={r + 9} fill="transparent" />
                {sel && <circle r={r + 7} className="sel-ring" />}
                {n.flagship && <circle r={r + 4} className="flagship-ring" />}
                {n.evidence === 'G' ? (
                  // 仅实验室博客 → 圆角方形；有论文 → 圆形。形状不依赖颜色对比，CVD 下同样可辨。
                  <rect x={-r * 0.92} y={-r * 0.92} width={r * 1.84} height={r * 1.84} rx={r * 0.34}
                        fill={SETUP_VAR[n.setup]} stroke="var(--surface-1)" strokeWidth="1.5" />
                ) : (
                  <circle r={r} fill={SETUP_VAR[n.setup]} stroke="var(--surface-1)" strokeWidth="1.5" />
                )}
                <text className="node-id" y={r + 12} textAnchor="middle">{n.id}</text>
              </g>
            );
          })}
        </g>
      </svg>

      {hover && (
        <div className="tooltip" style={{
          left: `${(posById[hover.id]?.x / W) * 100}%`,
          top: `${(posById[hover.id]?.y / H) * 100}%`,
        }}>
          <div className="tt-head">
            <span className="tt-dot" style={{ background: SETUP_VAR[hover.setup] }} />
            <strong>{hover.id}</strong>
            <span className="tt-year">{hover.year}</span>
          </div>
          <div className="tt-title">{hover.titleZh}</div>
          <div className="tt-meta">
            {SETUP_META[hover.setup].label} · {hover.evidence === 'G' ? '实验室博客' : hover.evidence === 'G+P' ? '博客+论文' : '论文'}
            {hover.citations ? ` · 被引 ${hover.citations.toLocaleString()}` : ''}
          </div>
          <div className="tt-sum">{hover.summary}</div>
          <div className="tt-hint">点击查看完整条目</div>
        </div>
      )}

      <Legend />
    </div>
  );
}

function Legend() {
  return (
    <div className="legend">
      <div className="legend-group">
        <span className="legend-title">证据来源</span>
        {['production', 'semi', 'synthetic', 'none'].map((k) => (
          <span key={k} className="legend-item">
            <span className="legend-swatch" style={{ background: SETUP_VAR[k] }} />
            {SETUP_META[k].label}
          </span>
        ))}
      </div>
      <div className="legend-group">
        <span className="legend-title">文献类型</span>
        <span className="legend-item"><span className="legend-shape shape-circle" />有论文</span>
        <span className="legend-item"><span className="legend-shape shape-square" />仅实验室博客</span>
      </div>
      <div className="legend-group">
        <span className="legend-title">连线</span>
        <span className="legend-item"><span className="legend-line" />概念关联</span>
        <span className="legend-item"><span className="legend-line conflict" />{EDGE_KIND.conflict.label}</span>
      </div>
      <div className="legend-note">节点大小＝证据质量评级 · 位置＝主题簇</div>
    </div>
  );
}
