import { useEffect, useMemo, useState } from 'react';
import { SOURCES, CLUSTERS } from './data/sources.js';
import { EDGES } from './data/edges.js';
import GraphView from './components/GraphView.jsx';
import FilterBar from './components/FilterBar.jsx';
import StatBar from './components/StatBar.jsx';
import SourceDetail from './components/SourceDetail.jsx';
import GapsView from './components/GapsView.jsx';
import TableView from './components/TableView.jsx';
import './App.css';

const VIEWS = [
  { id: 'graph', label: '图谱' },
  { id: 'clusters', label: '五个方向' },
  { id: 'table', label: '文献表' },
  { id: 'gaps', label: '未解与失败' },
  { id: 'method', label: '方法论' },
];

export default function App() {
  const [view, setView] = useState('graph');
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'system');
  const [selectedId, setSelectedId] = useState(null);
  const [filters, setFilters] = useState({
    cluster: new Set(), org: new Set(), setup: new Set(), evidence: new Set(),
  });

  useEffect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const byId = useMemo(() => Object.fromEntries(SOURCES.map((s) => [s.id, s])), []);

  const visible = useMemo(() => SOURCES.filter((s) => (
    (!filters.cluster.size || filters.cluster.has(s.cluster))
    && (!filters.org.size || filters.org.has(s.org))
    && (!filters.setup.size || filters.setup.has(s.setup))
    && (!filters.evidence.size || filters.evidence.has(s.evidence))
  )), [filters]);
  const visibleIds = useMemo(() => new Set(visible.map((s) => s.id)), [visible]);

  const selectAndShow = (id) => {
    setSelectedId(id);
    if (id && !visibleIds.has(id)) {
      setFilters({ cluster: new Set(), org: new Set(), setup: new Set(), evidence: new Set() });
    }
  };

  return (
    <div className="app">
      <Header theme={theme} setTheme={setTheme} view={view} setView={setView} />

      {view === 'graph' && (
        <main className="main">
          <Hero />
          <StatBar sources={SOURCES} />
          <FilterBar filters={filters} setFilters={setFilters} total={SOURCES.length} shown={visible.length} />
          <div className={`graph-layout ${selectedId ? 'with-detail' : ''}`}>
            <GraphView sources={SOURCES} edges={EDGES} visibleIds={visibleIds}
                       selectedId={selectedId} onSelect={selectAndShow} />
            {selectedId && (
              <SourceDetail source={byId[selectedId]} edges={EDGES} byId={byId}
                            onSelect={selectAndShow} onClose={() => setSelectedId(null)} />
            )}
          </div>
        </main>
      )}

      {view === 'clusters' && <ClustersView byId={byId} onSelect={(id) => { selectAndShow(id); setView('graph'); }} />}

      {view === 'table' && (
        <main className="main">
          <FilterBar filters={filters} setFilters={setFilters} total={SOURCES.length} shown={visible.length} />
          <TableView sources={visible} onSelect={(id) => { selectAndShow(id); setView('graph'); }} />
        </main>
      )}

      {view === 'gaps' && (
        <main className="main">
          <GapsView byId={byId} onSelect={(id) => { selectAndShow(id); setView('graph'); }} />
        </main>
      )}

      {view === 'method' && <MethodView />}

      <footer className="footer">
        <div>
          全部 39 篇来源于 2026-08-28 实际抓取核验；9 篇被 Cloudflare 拦截的文章经 Semantic Scholar 回填权威元数据，arXiv ID 逐一比对一致。
        </div>
        <div className="footer-dim">
          本站为独立科普项目，与 Anthropic、OpenAI 无隶属关系。所有观点判断由本站作出，不代表任一实验室立场。
        </div>
      </footer>
    </div>
  );
}

function Header({ theme, setTheme, view, setView }) {
  return (
    <header className="header">
      <div className="brand">
        <span className="brand-mark" />
        <div>
          <div className="brand-name">AI Safety Training 研究图谱</div>
          <div className="brand-sub">39 篇一手来源 · 五个方向 · 33 项待解缺口</div>
        </div>
      </div>
      <nav className="nav">
        {VIEWS.map((v) => (
          <button key={v.id} className={`nav-btn ${view === v.id ? 'on' : ''}`}
                  onClick={() => setView(v.id)}>{v.label}</button>
        ))}
      </nav>
      <div className="theme-switch" role="group" aria-label="主题">
        {[['light', '亮'], ['system', '自动'], ['dark', '暗']].map(([k, l]) => (
          <button key={k} className={`theme-btn ${theme === k ? 'on' : ''}`}
                  onClick={() => setTheme(k)} aria-pressed={theme === k}>{l}</button>
        ))}
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero">
      <h1>安全训练在做什么，又还没做到什么</h1>
      <p className="hero-lead">
        这张图谱把 Anthropic 与 OpenAI 公开的 39 篇安全训练研究，重组为五个跨机构的主题簇，
        并标出每个方向自己承认的薄弱点。它不试图告诉你「AI 很安全」或「AI 很危险」——
        它告诉你这些结论各自建立在什么样的证据之上。
      </p>
      <p className="hero-note">
        节点的<b>颜色</b>编码的是证据来源的真实程度，而不是主题。这是刻意的：
        当你看到大多数关于「AI 失调」的证据都来自人造场景时，你就理解了这个领域当前最重要的事实。
      </p>
    </section>
  );
}

function ClustersView({ byId, onSelect }) {
  const grouped = Object.values(CLUSTERS).map((c) => ({
    ...c, items: SOURCES.filter((s) => s.cluster === c.id),
  }));
  return (
    <main className="main">
      <div className="clusters">
        {grouped.map((c) => (
          <section key={c.id} className="cluster-sec">
            <div className="cluster-sec-head">
              <span className="cluster-badge cluster-badge-lg">{c.id}</span>
              <div>
                <h2>{c.name}</h2>
                <div className="cluster-question">{c.question}</div>
              </div>
              <span className="cluster-count">{c.items.length} 篇</span>
            </div>
            <p className="cluster-blurb">{c.blurb}</p>
            <div className="card-grid">
              {c.items.map((s) => (
                <button key={s.id} className={`src-card ${s.flagship ? 'is-flagship' : ''}`} onClick={() => onSelect(s.id)}>
                  <div className="src-card-top">
                    <span className="src-card-id">{s.id}</span>
                    <span className="chip-dot" style={{ background: `var(--setup-${s.setup})` }} />
                    <span className="src-card-year">{s.year}</span>
                  </div>
                  <div className="src-card-title">{s.titleZh}</div>
                  <div className="src-card-sum">{s.summary}</div>
                  <div className="src-card-tags">
                    {s.flagship && <span className="mini-tag mini-flag">重点</span>}
                    {s.caution && <span className="mini-tag mini-caution">易误读</span>}
                    {s.conflict && <span className="mini-tag mini-conflict">冲突</span>}
                    {s.stale && <span className="mini-tag mini-stale">时效</span>}
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

function MethodView() {
  return (
    <main className="main">
      <div className="method">
        <h2>这张图谱是怎么做出来的</h2>
        <p className="method-lead">
          科普内容最容易出错的地方，是转述转述的转述。所以这里公开全部流程——包括失败的部分。
        </p>

        <h3>来源获取</h3>
        <table className="method-table">
          <thead><tr><th>步骤</th><th>方法</th><th>结果</th></tr></thead>
          <tbody>
            <tr><td>直接抓取</td><td>curl + 桌面 UA，39 个 URL 并行</td><td>30 / 39 成功</td></tr>
            <tr><td>拦截识别</td><td>正文抽取后检测 Cloudflare challenge 特征串</td><td>openai.com 主站 9 篇全站 403</td></tr>
            <tr><td>元数据回填</td><td>Semantic Scholar Academic Graph</td><td>9 篇对应论文的 arXiv ID、作者、年份、摘要全部匹配</td></tr>
            <tr><td>存档回补</td><td>Wayback Machine 原始快照</td><td>1 篇纯博客成功获取</td></tr>
            <tr><td>交叉核验</td><td>9 个 arXiv ID 逐一比对标题 / 作者 / 年份</td><td>全部一致</td></tr>
          </tbody>
        </table>

        <h3>为什么颜色编码的是「证据来源」而不是「主题」</h3>
        <p>
          做可视化时的第一直觉，是用五种颜色区分五个主题簇。但网络图里任意两个节点都可能相邻，
          这要求所有颜色两两之间在色觉障碍模拟下都足够可分。把参考调色板的八个色位穷举成
          C(8,5)=56 种五色组合逐一验证后，<b>没有一种能同时通过亮色与暗色模式的检验</b>。
        </p>
        <p>
          与其降低标准，不如换个变量。证据来源（人造 / 半真实 / 真实生产）本身是有序的——
          它衡量的是「这个结论离现实有多远」——因此适用有序色阶，三步蓝色阶在两种模式下均通过全部检验。
          而主题簇改由空间聚类与直接标签承载，这本来就是网络图更自然的表达方式。
        </p>
        <p className="method-aside">
          结果是：颜色现在承载的是本图谱最重要的单一事实，而不是一个分类标签。
        </p>

        <h3>已知局限</h3>
        <ol className="method-limits">
          <li><b>语料边界即研究对象边界。</b>仅覆盖 Anthropic 与 OpenAI，DeepMind、Redwood、Apollo、METR 与学术界的独立工作系统性缺席。本图谱不能代表该领域全貌。</li>
          <li><b>9 篇 OpenAI 主站文章的正文未能直接获取。</b>其注释基于对应论文的权威摘要重建，博客特有的表述可能未被覆盖。</li>
          <li><b>Claude 宪法的新版全文未纳入。</b>页面注明 2026-01-21 已发布新版，原链接指向旧版。</li>
          <li><b>约半数条目无同行评审</b>，转述其自陈结论时无法独立验证统计有效性。</li>
          <li><b>未做引文链追踪。</b>语料内部互引密集，但被引方未被展开——这是有意的范围限定。</li>
          <li><b>缺口分析属于分析性判断</b>，基于所纳入来源的自陈局限与相互对照得出，不构成对任一实验室内部未公开工作的判断。</li>
        </ol>

        <h3>怎么读这张图</h3>
        <ul className="method-read">
          <li><b>位置</b>＝主题簇（五个方向各有空间锚点）</li>
          <li><b>颜色</b>＝证据来源真实度（越深越接近真实生产环境）</li>
          <li><b>大小</b>＝证据质量评级</li>
          <li><b>实心环 / 虚线环</b>＝有论文 / 仅实验室博客</li>
          <li><b>红色虚线</b>＝两项研究结论冲突，尚未裁决</li>
        </ul>
      </div>
    </main>
  );
}
