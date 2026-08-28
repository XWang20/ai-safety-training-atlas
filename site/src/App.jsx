import { useEffect, useMemo, useState } from 'react';
import { SOURCES, CLUSTERS } from './data/sources.js';
import { EDGES } from './data/edges.js';
import TimelineView from './components/TimelineView.jsx';
import LineageView from './components/LineageView.jsx';
import FilterBar from './components/FilterBar.jsx';
import StatBar from './components/StatBar.jsx';
import SourceDetail from './components/SourceDetail.jsx';
import GapsView from './components/GapsView.jsx';
import TableView from './components/TableView.jsx';
import './App.css';

const VALID_VIEWS = ['graph', 'lineage', 'clusters', 'table', 'gaps', 'method'];
const ALL_IDS = new Set(SOURCES.map((s) => s.id));

function readHash() {
  const h = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''));
  const [v, id] = h.split('/');
  return {
    view: VALID_VIEWS.includes(v) ? v : 'graph',
    id: id && ALL_IDS.has(id) ? id : null,   // 未知 id 不开空弹窗
  };
}

const VIEWS = [
  { id: 'graph', label: '时间轴' },
  { id: 'lineage', label: '技术演化' },
  { id: 'clusters', label: '五个方向' },
  { id: 'table', label: '文献表' },
  { id: 'gaps', label: '未解与失败' },
  { id: 'method', label: '方法论' },
];

export default function App() {
  const [view, setView] = useState(() => readHash().view);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'system');
  const [selectedId, setSelectedId] = useState(null);
  const [modalId, setModalId] = useState(() => readHash().id);
  const [filters, setFilters] = useState({ cluster: new Set(), org: new Set() });

  // URL hash ⇄ 状态：刷新可恢复，链接可分享
  useEffect(() => {
    const target = modalId ? `#/${view}/${modalId}` : `#/${view}`;
    if (window.location.hash !== target) window.history.replaceState(null, '', target);
  }, [view, modalId]);

  useEffect(() => {
    const onHash = () => { const h = readHash(); setView(h.view); setModalId(h.id); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // 弹窗打开时锁滚动、支持 Esc 关闭，并把 Tab 焦点限制在弹窗内
  useEffect(() => {
    if (!modalId) return;
    const prevFocus = document.activeElement;
    const box = () => document.querySelector('.modal-body');
    const focusables = () => [...(box()?.querySelectorAll('a[href],button,[tabindex]:not([tabindex="-1"])') || [])]
      .filter((el) => el.offsetParent !== null);
    const onKey = (e) => {
      if (e.key === 'Escape') { setModalId(null); setSelectedId(null); return; }
      if (e.key !== 'Tab') return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !box()?.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => focusables()[0]?.focus());
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      if (typeof prevFocus?.focus === 'function') prevFocus.focus();
    };
  }, [modalId]);

  useEffect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const byId = useMemo(() => Object.fromEntries(SOURCES.map((s) => [s.id, s])), []);

  const visible = useMemo(() => SOURCES.filter((s) => (
    (!filters.cluster.size || filters.cluster.has(s.cluster))
    && (!filters.org.size || filters.org.has(s.org))
  )), [filters]);
  const visibleIds = useMemo(() => new Set(visible.map((s) => s.id)), [visible]);

  const closeModal = () => { setModalId(null); setSelectedId(null); };
  const goView = (v) => { setView(v); setModalId(null); setSelectedId(null); };

  return (
    <div className="app">
      <Header theme={theme} setTheme={setTheme} view={view} setView={goView} />

      {view === 'graph' && (
        <main className="main">
          <Hero />
          <StatBar sources={SOURCES} />
          <FilterBar filters={filters} setFilters={setFilters} total={SOURCES.length} shown={visible.length} />
          <div className="graph-layout">
            <TimelineView sources={SOURCES} edges={EDGES} visibleIds={visibleIds}
                          selectedId={selectedId}
                          onSelect={(id) => { setSelectedId(id); setModalId(id); }} />
          </div>
        </main>
      )}

      {view === 'lineage' && (
        <main className="main">
          <section className="hero">
            <h1>相似的技术是怎么演化的</h1>
            <p className="hero-lead">
              上一个视图按「问题域」把研究分成五个方向。这个视图换一个切法：按<b>技术传承</b>组织——
              同一个想法是怎么被提出、改进、质疑、分叉的。每一行是一条演化链，横轴仍是时间。
            </p>
            <p className="hero-note">
              最值得看的是每条线的<b>状态</b>：偏好学习已经定型，思维链忠实性正在退化，
              用文档塑造先验则是唯一一条有跨实验室公开冲突的线。
              真实世界证据是最短的一条——{SOURCES.length} 篇里只有 5 篇触及真实生产环境，且全部出现在最近一年。
            </p>
          </section>
          <LineageView sources={SOURCES} onSelect={setModalId} />
        </main>
      )}

      {view === 'clusters' && (
        <main className="main">
          <FilterBar filters={filters} setFilters={setFilters} total={SOURCES.length} shown={visible.length} />
          <ClustersView items={visible} onSelect={setModalId} />
        </main>
      )}

      {view === 'table' && (
        <main className="main">
          <FilterBar filters={filters} setFilters={setFilters} total={SOURCES.length} shown={visible.length} />
          <TableView sources={visible} onSelect={setModalId} />
        </main>
      )}

      {view === 'gaps' && (
        <main className="main">
          <GapsView byId={byId} onSelect={setModalId} />
        </main>
      )}

      {view === 'method' && <MethodView />}

      {modalId && (
        <div className="modal-overlay" onClick={closeModal} role="presentation">
          <div className="modal-body" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true"
               aria-label={byId[modalId]?.title}>
            <SourceDetail source={byId[modalId]} edges={EDGES} byId={byId}
                          onSelect={(id) => setModalId(id)} onClose={closeModal}
                          footerSlot={view !== 'graph' ? (
                            <button className="modal-goto" onClick={() => {
                              const id = modalId;
                              setModalId(null); setSelectedId(id);
                              setFilters({ cluster: new Set(), org: new Set() });
                              setView('graph');
                            }}>在时间轴中定位 →</button>
                          ) : null} />
          </div>
        </div>
      )}

      <footer className="footer">
        <div>
          全部 77 篇来源于 2026-08-28 实际抓取核验；9 篇被 Cloudflare 拦截的文章经 Semantic Scholar 回填权威元数据，arXiv ID 逐一比对一致。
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
          <div className="brand-sub">77 篇一手来源 · 13 条技术演化线 · 35 项待解缺口</div>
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
        这张图谱把 Anthropic 与 OpenAI 公开的 77 篇安全训练研究，重组为五个跨机构的主题簇，
        并标出每个方向自己承认的薄弱点。它不试图告诉你「AI 很安全」或「AI 很危险」——
        它告诉你这些结论各自建立在什么样的证据之上。
      </p>
      <p className="hero-note">
        横轴是发表时间，纵轴是五个方向，颜色区分两家实验室。这样排列会看到一件事：
        安全训练方法（T1）的演进跨越九年，而<b>「训练诱发的失调」（T2）最早的一篇是 2024 年 1 月，
        「自动化研究」（T5）最早的一篇是 2025 年 2 月</b>——
        我们对这两个问题的认识，比对方法本身的认识年轻得多。
      </p>
    </section>
  );
}

function ClustersView({ items, onSelect }) {
  const grouped = Object.values(CLUSTERS)
    .map((c) => ({ ...c, items: items.filter((s) => s.cluster === c.id) }))
    .filter((c) => c.items.length > 0);
  return (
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
                    <span className="chip-dot" style={{ background: `var(--org-${s.org})` }} />
                    <span className="src-card-year">{s.date.length > 4 ? s.date.slice(0, 7) : s.date}</span>
                  </div>
                  <div className="src-card-title">{s.title}</div>
                  <div className="src-card-zh">{s.titleZh}</div>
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
        {grouped.length === 0 && <div className="empty-state">当前筛选没有匹配的条目</div>}
      </div>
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
            <tr><td>首轮抓取</td><td>curl + 桌面 UA，39 个 URL 并行</td><td>30 / 39 成功</td></tr>
            <tr><td>拦截识别</td><td>正文抽取后检测 Cloudflare challenge 特征串</td><td>openai.com 主站 9 篇全站 403</td></tr>
            <tr><td>元数据回填</td><td>Semantic Scholar Academic Graph</td><td>9 篇对应论文的 arXiv ID、作者、年份、摘要全部匹配</td></tr>
            <tr><td>存档回补</td><td>Wayback Machine 原始快照</td><td>1 篇纯博客成功获取</td></tr>
            <tr><td>交叉核验</td><td>9 个 arXiv ID 逐一比对标题 / 作者 / 年份</td><td>全部一致</td></tr>
            <tr><td>覆盖排查</td><td>拉取两家 alignment blog 完整索引，逐条比对已收录情况</td><td>发现 Anthropic 57 篇仅收 5 篇，预训练/中期训练干预整条线缺失</td></tr>
            <tr><td>二轮扩充</td><td>补抓 16 篇高相关文献并精读</td><td>39 → 55 篇；新增 28 条关系边</td></tr>
            <tr><td>三轮补漏</td><td>顺着 2023 版宪法页面的「已发布新版」提示追查</td><td>补入 2026 新版宪法与集体宪法式 AI（55 → 57）；G4 判断被推翻并改写</td></tr>
            <tr><td>四轮全查</td><td>逐条比对两家 alignment blog 的全部条目，列出 47 篇未收录项并按主题筛选</td><td>补入 20 篇（57 → 77）；触及真实生产环境的条目从 2 篇增至 5 篇，G1 与 W2.1 两项判断随之修正</td></tr>
          </tbody>
        </table>

        <h3>颜色编码的两次决策</h3>
        <p>
          最初的版本是力导向网络图。做网络图时的第一直觉，是用五种颜色区分五个主题簇。
          但网络图里任意两个节点都可能相邻，这要求所有颜色两两之间在色觉障碍模拟下都足够可分。
          把参考调色板的八个色位穷举成 C(8,5)=56 种五色组合逐一验证后，
          <b>没有一种能同时通过亮色与暗色模式的检验</b>。当时的解法是改用有序色阶编码
          「证据来源真实度」，主题簇交由空间聚类承载。
        </p>
        <p>
          现在的版本改为时间轴：横轴是发表时间，纵轴是主题簇，颜色区分两家实验室。
          分类维度从五个降到两个，配色问题随之简化——蓝 / 橙是参考调色板的前两个色位，
          两模式下最差色对的色觉障碍分离度为 ΔE 24.7 与 26.8，远高于 8 的阈值。
        </p>
        <p className="method-aside">
          时间轴让另一件事变得可见：T2（训练诱发的失调）与 T5（自动化研究）两条泳道的左半边是空的。
          这不是排版留白，是这两个问题被系统研究的历史确实只有一两年。
        </p>

        <h3>已知局限</h3>
        <ol className="method-limits">
          <li><b>语料边界即研究对象边界。</b>仅覆盖 Anthropic 与 OpenAI，DeepMind、Redwood、Apollo、METR 与学术界的独立工作系统性缺席。本图谱不能代表该领域全貌。</li>
          <li><b>9 篇 OpenAI 主站文章的正文未能直接获取。</b>其注释基于对应论文的权威摘要重建，博客特有的表述可能未被覆盖。</li>
          <li><b>Claude 宪法的新版全文未纳入。</b>页面注明 2026-01-21 已发布新版，原链接指向旧版。</li>
          <li><b>约半数条目无同行评审</b>，转述其自陈结论时无法独立验证统计有效性。</li>
          <li><b>未做引文链追踪。</b>语料内部互引密集，但被引方未被展开——这是有意的范围限定。</li>
          <li><b>六条记录的日期精度低于「日」。</b>正文未标注日期的条目，月份取自 Alignment Science Blog 索引页；
            该索引页对可对照的记录均比文章页早一个月，因此凡文章页有明确日期的一律以文章页为准。
            其中一条（「训练于讨论奖励作弊的文档」）连索引页也未收录，只能从 URL 路径取年份，精度为年。</li>
          <li><b>覆盖已接近完整，但仍有取舍。</b>四轮排查后，两家 alignment blog 中与「训练」直接相关的条目基本收全。
            仍未收录的约 25 篇集中在：纯部署期控制（AI Control 分支）、纯可解释性工具、能力基准、招募与团队公告。
            这条边界由本站判断——首轮曾因此漏掉整条预训练干预线，第三轮漏掉宪法换代，这类判断会出错。</li>
          <li><b>技术演化谱系是本站的解读，不是来源自带的分类。</b>13 条谱系覆盖 77 篇中的 62 篇；
            链的分组、顺序与「状态」判断均由本站作出，其他人完全可能划出不同的线。</li>
          <li><b>缺口分析属于分析性判断</b>，基于所纳入来源的自陈局限与相互对照得出，不构成对任一实验室内部未公开工作的判断。</li>
        </ol>

        <h3>怎么读这张图</h3>
        <ul className="method-read">
          <li>点击任一条目都会<b>就地弹出详情</b>，不切换当前视图；弹窗内可沿关联链继续跳转。
            Esc、点击遮罩或右上角 ✕ 关闭。从非时间轴视图打开时，弹窗底部有「在时间轴中定位」可选跳转</li>
          <li><b>地址栏会记录当前位置</b>（形如 <code>#/lineage/T1-12</code>），刷新可恢复，链接可直接分享到具体条目</li>
          <li><b>横轴</b>＝发表时间。2022 年之前只有 2 篇，线性铺开会浪费近半宽度，
            因此该段被压缩并以断轴符号（∕∕）显式标出——断裂两侧各自线性，尺度不同</li>
          <li><b>纵轴</b>＝五个主题簇，各占一条泳道；同期过近的点向下错行</li>
          <li><b>颜色</b>＝发布机构（Anthropic / OpenAI）</li>
          <li><b>大小</b>＝证据质量评级</li>
          <li><b>红色虚线</b>＝两项研究结论冲突，尚未裁决（常显）</li>
          <li><b>灰色曲线</b>＝概念关联，悬停某点时显示它的关联</li>
        </ul>
      </div>
    </main>
  );
}
