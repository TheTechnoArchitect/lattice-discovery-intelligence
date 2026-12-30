/* ============================================================
   LATTICE · application shell, routing, drawers, brief, search
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;
  const { badge, classDot } = L.ui;

  const NAV = [
    { id: 'command', label: 'Command Center', crumb: 'Discovery Command Center', icon: 'command' },
    { id: 'universe', label: 'Materials Universe', crumb: 'Materials Universe', icon: 'universe' },
    { id: 'knowledge', label: 'Knowledge Graph', crumb: 'Scientific Knowledge Graph', icon: 'graph' },
    { id: 'lab', label: 'Virtual Lab', crumb: 'Virtual Materials Laboratory', icon: 'flask' },
    { id: 'hypotheses', label: 'Hypotheses', crumb: 'Hypothesis Intelligence', icon: 'hypothesis' },
    { id: 'experiments', label: 'Experiment Optimizer', crumb: 'Experiment Optimizer', icon: 'experiment' },
    { id: 'commercial', label: 'Commercial Viability', crumb: 'Commercial Viability Intelligence', icon: 'commercial' },
    { id: 'discovery', label: 'Discovery Center', crumb: 'Autonomous Discovery Center', icon: 'loop' },
  ];
  const VIEWS = {};
  const brandMark = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M20 2.7l15 8.65v17.3L20 37.3 5 28.65V11.35L20 2.7Z"/><path d="M20 11.2l8.4 4.85v9.7L20 30.6l-8.4-4.85v-9.7L20 11.2Z" opacity=".6"/><circle cx="20" cy="20" r="2.8" fill="currentColor" stroke="none"/><circle cx="20" cy="2.7" r="1.4" fill="currentColor" stroke="none"/><circle cx="35" cy="28.65" r="1.4" fill="currentColor" stroke="none"/><circle cx="5" cy="28.65" r="1.4" fill="currentColor" stroke="none"/></svg>`;

  function parseHash() {
    const h = (location.hash || '').replace(/^#\/?/, '').trim();
    return NAV.some((n) => n.id === h) ? h : 'command';
  }

  function buildShell() {
    const sb = document.getElementById('sidebar');
    sb.innerHTML = `
      <div class="brand">
        <div class="brand-mark">${brandMark}</div>
        <div class="brand-text"><div class="brand-name">NOVALITH</div><div class="brand-sub">LATTICE · DISCOVERY INTELLIGENCE</div></div>
      </div>
      <div class="nav-section-label">Discovery workspace</div>
      <nav class="nav-list" aria-label="Views">
        ${NAV.map((n, i) => `<button class="nav-item" data-nav="${n.id}" title="${esc(n.crumb)}">${L.icons[n.icon]}<span>${esc(n.label)}</span><span class="nav-num">${String(i + 1).padStart(2, '0')}</span></button>`).join('')}
      </nav>
      <div class="sidebar-spacer"></div>
      <div class="side-status">
        <div class="ss-label"><span class="ss-dot"></span> Simulation environment</div>
        <div class="ss-text">All 10,000 candidates, 2,500 experiments and 150 publications are synthetic. No real materials or citations are claimed.</div>
      </div>
      <div class="hba">${L.icons.spark}<span>Built with <b>HeartBeatAgents</b></span></div>`;
    sb.addEventListener('click', (e) => {
      const b = e.target.closest('[data-nav]');
      if (!b) return;
      closeMobileNav();
      L.go(b.dataset.nav);
    });
  }

  function updateSidebar() {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.nav === L.state.view));
  }

  function updateTopbar() {
    const def = VIEWS[L.state.view];
    const tb = document.getElementById('topbar');
    tb.innerHTML = `
      <div class="top-left">
        <button class="close-btn menu-btn" id="menuBtn" aria-label="Open navigation">${L.icons.filter}</button>
        <div class="top-crumb">NOVALITH <span class="slash">/</span> LATTICE <span class="slash">/</span> <b id="topCrumb">${esc(def.crumb)}</b></div>
      </div>
      <div class="top-center"><button class="search-trigger" data-action="open-search">${L.icons.search}<span>Search candidates, hypotheses…</span><kbd>⌘K</kbd></button></div>
      <div class="top-right">
        <span class="top-chip rnd">FY26 · <b>$950M</b> R&amp;D</span>
        <span class="top-chip sim"><span class="dot"></span>Simulated data</span>
        <button class="btn btn-outline btn-sm" data-action="open-brief">${L.icons.doc}<span>Executive brief</span></button>
      </div>`;
    const mb = document.getElementById('menuBtn');
    if (mb) mb.addEventListener('click', () => { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('mobileScrim').classList.toggle('open'); });
  }
  function closeMobileNav() {
    const sb = document.getElementById('sidebar'); if (sb) sb.classList.remove('open');
    const sc = document.getElementById('mobileScrim'); if (sc) sc.classList.remove('open');
  }

  function renderView(view, opts = {}) {
    if (!VIEWS[view]) view = 'command';
    if (L.currentCleanup) { try { L.currentCleanup(); } catch (e) { console.error(e); } L.currentCleanup = null; }
    if (!opts.keepDrawer) closeDrawer(true);
    closeMobileNav();
    L.state.view = view;
    updateSidebar();
    updateTopbar();
    const def = VIEWS[view];
    document.title = `${def.crumb} · LATTICE — Novalith Materials`;
    const root = document.getElementById('viewRoot');
    root.innerHTML = def.render();
    root.scrollTop = 0;
    if (def.init) { try { def.init(); } catch (e) { console.error('View init failed:', view, e); L.toast('A view failed to initialize. Check the browser console for details.', 'coral'); } }
  }

  L.go = function (view) {
    if (!VIEWS[view]) return;
    const target = '#' + view;
    if (location.hash === target) renderView(view); else location.hash = view;
  };
  L.rerender = function () { renderView(L.state.view, { keepDrawer: true }); };

  /* ---------- tooltip / toast ---------- */
  const tip = () => document.getElementById('tooltip');
  L.showTooltip = function (html, x, y) {
    const el = tip(); if (!el) return;
    el.innerHTML = html; el.classList.add('show');
    const r = el.getBoundingClientRect();
    let left = x + 16, top = y + 14;
    if (left + r.width > window.innerWidth - 10) left = x - r.width - 16;
    if (top + r.height > window.innerHeight - 10) top = y - r.height - 14;
    el.style.left = Math.max(8, left) + 'px'; el.style.top = Math.max(8, top) + 'px';
  };
  L.hideTooltip = function () { const el = tip(); if (el) el.classList.remove('show'); };

  L.toast = function (html, tone = '') {
    const root = document.getElementById('toastRoot'); if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + tone;
    el.innerHTML = `<div class="t-ic">${tone === 'amber' || tone === 'coral' ? L.icons.info : L.icons.check}</div><div>${html}</div>`;
    root.appendChild(el);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 4800);
  };

  /* ---------- candidate drawer ---------- */
  let drawerTimer = null;
  function closeDrawer(instant) {
    const root = document.getElementById('drawerRoot');
    if (!root) return;
    if (L._drawerStructure) { L.unmountStructure(document.getElementById('drawerStruct')); L._drawerStructure = null; }
    if (drawerTimer) { clearTimeout(drawerTimer); drawerTimer = null; }
    const drawer = root.querySelector('.drawer'), scrim = root.querySelector('.scrim');
    if (drawer) drawer.classList.remove('open');
    if (scrim) scrim.classList.remove('open');
    if (instant) root.innerHTML = ''; else drawerTimer = setTimeout(() => { root.innerHTML = ''; drawerTimer = null; }, 260);
    L.state._drawerId = null;
  }
  L.closeDrawer = closeDrawer;

  function norm(k, v) {
    if (k === 'energy') return L.clamp((v - 150) / (520 - 150), 0, 1);
    if (k === 'cycle') return L.clamp((Math.log(v) - Math.log(300)) / (Math.log(6500) - Math.log(300)), 0, 1);
    if (k === 'chargeMin') return L.clamp((58 - v) / (58 - 11), 0, 1);
    if (k === 'cost') return L.clamp((146 - v) / (146 - 46), 0, 1);
    if (k === 'sustainability') return v / 100;
    if (k === 'manuf') return v / 100;
    return 0;
  }
  function radarData(c) {
    const arr = L.candidates.filter((x) => x.classId === c.classId);
    const n = arr.length;
    const avg = {};
    ['energy', 'cycle', 'chargeMin', 'cost', 'sustainability', 'manuf'].forEach((k) => { avg[k] = arr.reduce((s, x) => s + x[k], 0) / n; });
    return {
      labels: ['Energy', 'Cycle life', 'Fast charge', 'Cost efficiency', 'Sustainability', 'Manufacturability'],
      design: ['energy', 'cycle', 'chargeMin', 'cost', 'sustainability', 'manuf'].map((k) => norm(k, c[k])),
      median: ['energy', 'cycle', 'chargeMin', 'cost', 'sustainability', 'manuf'].map((k) => norm(k, avg[k])),
    };
  }
  function obsBadge(outcome) {
    const cls = outcome === 'Below prediction' ? 'badge-contested' : outcome === 'Inconclusive' ? 'badge-pending badge-amber' : outcome === 'Above prediction' ? 'badge-screened' : 'badge-validated';
    return `<span class="badge ${cls}">${esc(outcome)}</span>`;
  }

  function openCandidateDrawer(id) {
    const c = L.candidateById.get(id); if (!c) return;
    L.state.selectedId = id; L.state._drawerId = id;
    if (L.state.view === 'universe' && L._selectUniverseCandidate) { try { L._selectUniverseCandidate(id, false); } catch (e) {} }
    if (L._drawerStructure) { L.unmountStructure(document.getElementById('drawerStruct')); L._drawerStructure = null; }
    const comm = L.getCommercial(c, 'ev-premium');
    const rd = radarData(c);
    const pubs = L.publications.filter((p) => p.candidateId === c.id).slice(0, 4);
    const ev = c.obs.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
    const posteriorState = c.status === 'Validated' ? 'reproduced in ≥ 2 independent simulated runs' : c.status === 'Predicted' ? 'not yet experimentally probed' : c.status === 'Contested' ? 'showing conflicting measurements across runs' : c.status === 'Underperforming' ? 'measuring below the surrogate prediction' : 'experimentally screened but not yet replicated';
    const metrics = [];
    metrics.push(['Energy density', `${Math.round(c.energy)} <small>± ${Math.round(c.energySigma)}</small>`, 'Wh/kg · posterior']);
    metrics.push(['Cycle life', `${Math.round(c.cycle).toLocaleString()} <small>± ${Math.round(c.cycleSigma)}</small>`, 'cycles to 80% SOH']);
    metrics.push(['10–80% charge', `${c.chargeMin.toFixed(1)}`, 'minutes · pack level']);
    metrics.push(['Projected pack cost', `$${c.cost.toFixed(1)}`, 'per kWh at scale']);
    metrics.push(['Sustainability', `${Math.round(c.sustainability)}`, '/ 100 composite']);
    metrics.push(['Manufacturability', `${Math.round(c.manuf)}`, '/ 100 scale readiness']);
    if (c.capacity != null) metrics.push(['Specific capacity', `${Math.round(c.capacity)}`, 'mAh/g active material']);
    if (c.voltage != null) metrics.push(['Average voltage', `${c.voltage.toFixed(2)}`, 'V vs Li/Li⁺']);
    if (c.conductivity != null) metrics.push(['Ionic conductivity', `${c.conductivity.toFixed(2)}`, 'mS/cm · 25 °C']);
    metrics.push(['Crystal density', `${c.density.toFixed(2)}`, 'g/cm³ · simulated']);
    metrics.push(['Safety index', `${Math.round(c.safety)}`, '/ 100 thermal margin']);
    metrics.push(['Maturity', `TRL ${c.trl}`, 'simulated readiness']);

    const html = `<div class="scrim open" data-action="close-drawer"></div>
      <aside class="drawer" id="candidateDrawer" role="dialog" aria-modal="true" aria-label="${esc(c.id)} evidence profile">
        <div class="drawer-head">
          <div class="dh-main">
            <div class="eyebrow" style="color:${c.color}"><span class="ldot" style="width:5px;height:5px;border-radius:50%;background:${c.color};display:inline-block"></span>${esc(c.shortClass)} · ${esc(c.role)} · ${esc(c.id)}</div>
            <div class="drawer-formula">${esc(c.formula)}</div>
            <div class="drawer-desc">${esc(c.descriptor)}</div>
            <div class="flex gap-6 wrap" style="margin-top:9px">${badge(c.status)}<span class="chip">${c.obs.length ? c.obs.length + ' simulated runs' : 'No experimental evidence'}</span><span class="chip">${esc(c.structureType)}</span></div>
          </div>
          <button class="close-btn" data-action="close-drawer" aria-label="Close profile">${L.icons.close}</button>
        </div>
        <div class="drawer-body">
          <div class="drawer-struct-wrap"><canvas id="drawerStruct" class="drawer-struct" aria-label="Illustrative structure of ${esc(c.formula)}"></canvas><div class="struct-caption">Illustrative structure · drag to rotate · not a crystallographic refinement</div></div>
          <div class="callout ${c.status === 'Contested' ? 'coral' : c.status === 'Underperforming' ? 'coral' : c.status === 'Validated' ? '' : 'amber'}" style="margin-top:12px"><b>${c.status === 'Predicted' ? 'Prediction only.' : c.status === 'Validated' ? 'Experimentally consistent.' : c.status === 'Contested' ? 'Evidence conflicts.' : c.status === 'Underperforming' ? 'Below expectation.' : 'Screened.'}</b> The surrogate says ${Math.round(c.priorEnergy)} Wh/kg; the posterior is ${Math.round(c.energy)} ± ${Math.round(c.energySigma)} Wh/kg after ${c.obs.length} simulated run${c.obs.length === 1 ? '' : 's'}, ${posteriorState}.</div>
          <div class="drawer-section">
            <div class="ds-title">Key predicted &amp; posterior properties</div>
            <div class="drawer-metrics">${metrics.map((m) => `<div><span>${m[0]}</span><b>${m[1]}</b><em>${m[2]}</em></div>`).join('')}</div>
          </div>
          <div class="drawer-section">
            <div class="ds-title">Predicted signature vs class median</div>
            ${L.charts.radarChart(rd.labels, [
              { name: 'This candidate', color: c.color, values: rd.design, fillOpacity: 0.15 },
              { name: 'Class median', color: '#7E9A90', values: rd.median, dashed: true, fillOpacity: 0.03, width: 1.4 },
            ], { width: 330, height: 240 })}
          </div>
          <div class="drawer-section">
            <div class="ds-title">Evidence log · simulated experiments <span>${c.obs.length} total</span></div>
            ${ev.length ? `<div class="drawer-ev-list">${ev.map((o) => `<div class="dev-row">
              <div class="dev-top"><span class="mono">${esc(o.id)}</span>${obsBadge(o.outcome)}</div>
              <div class="dev-mid">${esc(o.type)} · ${esc(o.lab)} · ${esc(o.date)}</div>
              <div class="dev-bot"><span>${o.energyObs.toFixed(0)} Wh/kg</span><span>${Math.round(o.cycleObs).toLocaleString()} cycles</span><span>z ${o.z > 0 ? '+' : ''}${o.z.toFixed(2)}σ</span><span>$${(o.costK / 1000).toFixed(2)}M</span></div>
            </div>`).join('')}</div>` : `<div class="empty-state">No experiments yet. Every number above is a surrogate prediction with uncertainty, not a measurement.</div>`}
          </div>
          <div class="drawer-section">
            <div class="ds-title">Linked publications · fictional <span>${pubs.length ? pubs.length + ' shown' : 'none'}</span></div>
            ${pubs.length ? pubs.map((p) => `<div class="drawer-pub"><span class="kp-stance ${p.stance === 'contradicts' ? 'against' : p.stance === 'supports' ? 'for' : ''}">${p.stance === 'contradicts' ? 'Against' : p.stance === 'supports' ? 'Supports' : 'Neutral'}</span><div><b>${esc(p.title)}</b><em>${esc(p.id)} · ${esc(p.journal)} · ${p.year} · synthetic</em></div></div>`).join('') : `<div class="empty-state">No fictional publication is linked to this candidate yet.</div>`}
          </div>
          <div class="drawer-section">
            <div class="ds-title">Commercial snapshot · EV Premium</div>
            <div class="drawer-comm">
              <div><span>Gates met</span><b>${comm.passCount} / ${comm.reqCount}</b></div>
              <div><span>Commercial score</span><b>${comm.commercialScore.toFixed(0)} / 100</b></div>
              <div><span>Risk-adj. NPV</span><b>${L.fmt.usdB(comm.npv50)}</b></div>
              <div><span>Supply risk</span><b>${Math.round(comm.supplyRisk)} / 100</b></div>
            </div>
            <div class="note" style="margin-top:8px">Standalone illustrative option value; P10 ${L.fmt.usdB(comm.npv10)} to P90 ${L.fmt.usdB(comm.npv90)}. Not a forecast.</div>
          </div>
          <div class="flex gap-8 wrap" style="margin-top:18px">
            <button class="btn btn-primary btn-sm grow" data-drawer-lab="${esc(c.id)}">${L.icons.flask}<span>Open this recipe in Virtual Lab</span></button>
            <button class="btn btn-outline btn-sm" data-action="close-drawer">Close</button>
          </div>
          <div class="note" style="margin-top:10px">All data are synthetic. “Validated” means consistent in ≥ 2 simulated runs; it is not a real-world material discovery.</div>
        </div>
      </aside>`;
    const root = document.getElementById('drawerRoot');
    root.innerHTML = html;
    requestAnimationFrame(() => { const d = document.getElementById('candidateDrawer'); if (d) d.classList.add('open'); });
    const cv = document.getElementById('drawerStruct');
    if (cv) L._drawerStructure = L.mountStructure(cv, c, { scale: 0.44, auto: true });
  }
  L.openCandidateDrawer = openCandidateDrawer;

  /* ---------- executive brief ---------- */
  function closeModal() { const root = document.getElementById('modalRoot'); if (root) root.innerHTML = ''; }
  function openBrief() {
    const s = L.computeStats();
    const top = s.leads[0], cm = L.getCommercial(top, 'ev-premium');
    const ws = L.whitespace;
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-wrap open" id="briefModal">
      <div class="brief" role="dialog" aria-modal="true" aria-label="Executive brief">
        <div class="brief-topbar">
          <div class="brief-brand">${brandMark}<span>NOVALITH · LATTICE</span><span style="font-weight:500;letter-spacing:.06em;color:#648076">Executive brief · FY26 Q4 · Simulation</span></div>
          <div class="brief-actions"><button class="brief-btn" data-action="brief-print">${L.icons.print}<span>Print / PDF</span></button><button class="brief-btn dark" data-action="close-brief">${L.icons.close}<span>Close</span></button></div>
        </div>
        <div class="brief-inner">
          <div class="brief-kicker">Scientific discovery intelligence · 30-second brief</div>
          <h1 class="brief-title">The search space is bigger than the lab.<br><em>Make every experiment count.</em></h1>
          <p class="brief-lede">Novalith Materials spends <b>$950M a year on R&amp;D across 12 laboratories</b>. Its next battery platform depends on finding the right chemistry inside a universe of 10,000 plausible candidates — only <b>${(100 - s.untestedPct).toFixed(1)}%</b> of which have ever been tested. LATTICE turns that search into a learning system: every prediction is explicit, every experiment has a purpose, every contradiction stays visible.</p>
          <div class="brief-kpis">
            <div class="brief-kpi"><div class="bk-num">${L.fmt.int(s.total)}</div><div class="bk-label">hypothetical candidates mapped</div></div>
            <div class="brief-kpi"><div class="bk-num">${L.fmt.int(s.tested)}</div><div class="bk-label">experimentally probed in simulation</div></div>
            <div class="brief-kpi"><div class="bk-num">${L.fmt.int(s.validated)}</div><div class="bk-label">evidence-consistent in ≥ 2 runs</div></div>
            <div class="brief-kpi"><div class="bk-num">${s.untestedPct.toFixed(1)}%</div><div class="bk-label">of the universe still untested</div></div>
          </div>
          <div class="brief-rule"></div>
          <div class="brief-cols">
            <div>
              <h3>What changes with an autonomous loop</h3>
              <ol>
                <li><b>Expand the search, not the headcount.</b> Surrogate models screen 10,000 candidates at near-zero marginal cost; expensive experiments are reserved for the places where information value is highest.</li>
                <li><b>Retire weak hypotheses sooner.</b> Every run — including failures and inconclusive runs — updates a posterior and moves budget to the next best gap.</li>
                <li><b>Make evidence quality visible.</b> Prediction, correlation, validation and contradiction are separated instead of blended into a single optimistic score.</li>
                <li><b>Connect science to scale.</b> Manufacturing readiness, cost stack, supply exposure and market gates sit next to the science, so the right risks are retired first.</li>
              </ol>
            </div>
            <div>
              <div class="brief-callout">
                <div class="bc-title">The 90-day decision</div>
                <ol>
                  <li><b>Fund an 8-cycle autonomous campaign</b> on ${esc(ws[0].arch.short)} from a $4.5M pilot envelope. ${ws[0].nCandidates} high-potential candidates sit nearby with mean evidence of just ${ws[0].evidenceRuns.toFixed(1)} runs.</li>
                  <li><b>De-risk ${esc(top.id)} before the stage gate.</b> ${Math.round(top.energy)} Wh/kg, ${Math.round(top.cycle).toLocaleString()} cycles, ${cm.passCount}/${cm.reqCount} EV Premium gates met. Standalone risk-adjusted NPV: <b>${L.fmt.usdB(cm.npv50)}</b>.</li>
                  <li><b>Close the ${esc(ws[1].arch.short)} whitespace gap.</b> ${esc(ws[1].detail)}.</li>
                </ol>
                <div class="brief-value"><span>Top-5 standalone option value*</span><b>${L.fmt.usdB(s.top5Npv)}</b></div>
              </div>
              <p style="margin-top:12px;font-size:11px;color:#5f766d">*Sum of individual risk-adjusted 10-year DCF options, not additive; illustrative, not a forecast. ${s.leads.length} priority leads carried forward.</p>
            </div>
          </div>
          <div class="brief-foot">
            <div><b>Integrity note.</b> All candidates, experiments, publications, properties and economics in this brief are synthetic and generated locally for demonstration. Surrogate models are transparent approximations, not first-principles simulations. No real scientific citation or material discovery is claimed.</div>
            <div style="text-align:right;white-space:nowrap">Built with <b>HeartBeatAgents</b><br>${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------- global search ---------- */
  const SEARCH_ALIASES = {
    LRO: ['nmc', 'nca', 'ncm', 'nma', 'li(ni', 'ternary', 'layered oxide'],
    LRL: ['lmr', 'heo', 'li-rich', 'lirich', 'anionic redox'],
    SPN: ['lmo', 'lnmo', 'spinel', 'manganese spinel'],
    DRX: ['drx', 'disordered rocksalt', 'cation-disordered'],
    OLV: ['lfp', 'lfmp', 'olivine', 'phospho-olivine', 'polyanion'],
    SUL: ['sse', 'sulfide', 'argyrodite', 'lgps', 'li6ps5cl', 'glass ceramic'],
    OXE: ['llzo', 'garnet', 'perovskite', 'latp', 'lagp', 'oxide electrolyte'],
    HAL: ['halide', 'li3incl6', 'li3ycl6', 'oxyhalide'],
    SCA: ['si-c', 'sic', 'silicon carbon', 'si\u2013c', 'silicon\u2013carbon', 'composite anode'],
    LMA: ['li metal', 'lithium metal', 'li-metal', 'anode-free'],
    NAL: ['na layered', 'na-ion', 'naion', 'sodium layered', 'naxmo2', 'p2', 'o3'],
    NPA: ['nvp', 'na3v2(po4)3', 'sodium polyanion', 'na-ion polyanion', 'nmp'],
  };
  const sq = (s) => String(s).toLowerCase().replace(/[\s()\[\]{}\u00b7.,\-\u2013_\/]/g, '');

  function openSearch() {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-wrap open" id="searchModal"><div class="search-panel" role="dialog" aria-modal="true" aria-label="Global search">
      <div class="search-panel-head"><div class="input-group" style="flex:1">${L.icons.search}<input class="input" id="globalSearch" placeholder="Search 10,000 candidates, 12 hypotheses, 12 classes\u2026" autocomplete="off" spellcheck="false" aria-label="Search"></div><button class="close-btn" data-action="close-search" aria-label="Close search">${L.icons.close}</button></div>
      <div id="searchResults" class="search-results"></div>
      <div class="search-foot"><span><kbd>\u2191</kbd><kbd>\u2193</kbd> navigate</span><span><kbd>\u21b5</kbd> open</span><span><kbd>esc</kbd> close</span><span class="dim">All data synthetic</span></div>
    </div></div>`;
    const input = document.getElementById('globalSearch');
    const res = document.getElementById('searchResults');
    let items = [];
    function quick() {
      const leads = L.computeStats().leads.slice(0, 5);
      const hyps = L.baseHypotheses.slice(0, 3);
      return { candidates: leads, hyps, quick: true };
    }
    function update() {
      const q = input.value.trim().toLowerCase();
      const nq = sq(q);
      let cands, hyps, classes = [];
      if (!q) { const r = quick(); cands = r.candidates; hyps = r.hyps; }
      else {
        cands = L.candidates.filter((c) => c.id.toLowerCase().includes(q) || (nq.length > 1 && sq(c.formula).includes(nq)) || c.shortClass.toLowerCase().includes(q) || c.descriptor.toLowerCase().includes(q) || c.structureType.toLowerCase().includes(q) || c.spaceGroup.toLowerCase().includes(q) || (nq.length > 1 && sq(c.className || '').includes(nq))).sort((a, b) => b.leadScore - a.leadScore).slice(0, 7);
        const classHits = L.archetypes.filter((a) => nq.length > 1 && (sq(a.name).includes(nq) || sq(a.short).includes(nq) || (SEARCH_ALIASES[a.id] || []).some((al) => sq(al).includes(nq) || nq.includes(sq(al))))).map((a) => a.id);
        classes = L.archetypes.filter((a) => classHits.includes(a.id)).slice(0, 3);
        // if the query names a material class, surface its candidate family too
        if (classHits.length && cands.length < 3) {
          const extra = L.candidates.filter((c) => classHits.includes(c.classId)).sort((a, b) => b.leadScore - a.leadScore).slice(0, 7 - cands.length);
          for (const c of extra) if (!cands.includes(c)) cands.push(c);
        }
        hyps = L.allHypotheses().filter((h) => h.id.toLowerCase().includes(q) || h.title.toLowerCase().includes(q) || h.statement.toLowerCase().includes(q)).slice(0, 4);
      }
      items = [];
      let html = '';
      if (!q) html += `<div class="sr-hint">Suggested starting points</div>`;
      if (cands.length) {
        html += `<div class="sr-group">Candidates <span>${q ? cands.length + ' best matches' : 'priority leads'}</span></div>`;
        html += cands.map((c) => { items.push({ type: 'cand', id: c.id }); return `<button class="sr-item" data-sr="${items.length - 1}"><span class="legend-dot" style="background:${c.color}"></span><span class="sr-main"><b>${esc(c.id)} \u00b7 ${esc(c.formula)}</b><em>${esc(c.shortClass)} \u00b7 ${esc(c.descriptor)}</em></span><span class="sr-val">${Math.round(c.energy)} Wh/kg</span>${badge(c.status)}</button>`; }).join('');
      }
      if (hyps.length) {
        html += `<div class="sr-group">Hypotheses <span>${q ? 'matches' : 'highest impact'}</span></div>`;
        html += hyps.map((h) => { items.push({ type: 'hyp', id: h.id }); return `<button class="sr-item" data-sr="${items.length - 1}"><span class="legend-dot" style="background:var(--lime)"></span><span class="sr-main"><b>${esc(h.id)} \u00b7 ${esc(h.title)}</b><em>${esc(L.archById[h.classId].short)} \u00b7 impact ${h.impact} \u00b7 novelty ${h.novelty}</em></span><span class="sr-val">${L.icons.chevron}</span></button>`; }).join('');
      }
      if (classes.length) {
        html += `<div class="sr-group">Material classes</div>`;
        html += classes.map((a) => `<button class="sr-item" data-sr-class="${a.id}"><span class="legend-dot" style="background:${a.color}"></span><span class="sr-main"><b>${esc(a.name)}</b><em>${esc(a.role)} \u00b7 ${esc(a.structureType)}</em></span><span class="sr-val">${L.candidates.filter((c) => c.classId === a.id).length} candidates</span></button>`).join('');
      }
      if (!html) html = `<div class="empty-state" style="margin:18px">No matches for \u201c${esc(q)}\u201d. Try an ID such as \u201cNVL-5\u201d, a formula fragment like \u201cLiNi\u201d, a class alias such as \u201cLLZO\u201d or \u201cNMC\u201d, or a hypothesis code like \u201cH-03\u201d.</div>`;
      res.innerHTML = html;
      res.querySelectorAll('[data-sr]').forEach((b) => b.addEventListener('click', () => { const it = items[parseInt(b.dataset.sr, 10)]; if (it.type === 'cand') { closeModal(); openCandidateDrawer(it.id); } else { closeModal(); L.state.hypSelected = it.id; L.go('hypotheses'); } }));
      res.querySelectorAll('[data-sr-class]').forEach((b) => b.addEventListener('click', () => {
        closeModal();
        if (!L.state.filters) L.state.filters = { classes: new Set(L.archetypes.map((a) => a.id)), energyMin: 150, cycleMin: 220, costMax: 146, sustainMin: 20, chargeMax: 58, onlyValidated: false, query: '' };
        L.state.filters.classes = new Set([b.dataset.srClass]);
        L.go('universe');
      }));
    }
    input.addEventListener('input', update);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const first = res.querySelector('[data-sr]'); if (first) first.click(); }
      if (e.key === 'Escape') closeModal();
    });
    update();
    setTimeout(() => input.focus(), 40);
  }

  /* ---------- lab opener ---------- */
  L.openLabFromCandidate = function (id) {
    const c = L.candidateById.get(id); if (!c) return;
    const defaults = { classId: 'LRO', raw: null, dopantEl: 'Ta', coatingName: 'LiNbO₃', targets: { energy: 430, cycle: 1500, cost: 82, chargeMin: 22, sustain: 55, uncertainty: 28, budgetM: 4.0, line: 'conventional' }, queueSeq: 0, optimized: false };
    L.state.lab = Object.assign(defaults, L.state.lab || {});
    L.state.lab.classId = c.classId;
    L.state.lab.raw = c.leverRaw.slice();
    L.state.lab.dopantEl = c.dopantEl; L.state.lab.coatingName = c.coatingName;
    L.state.lab.optimized = false;
    closeDrawer(true);
    closeMobileNav();
    L.go('lab');
  };

  /* ---------- global event wiring ---------- */
  function wireGlobal() {
    document.addEventListener('click', (e) => {
      if (e.target.classList && e.target.classList.contains('modal-wrap')) { closeModal(); return; }
      const cand = e.target.closest('[data-candidate]');
      if (cand) { e.preventDefault(); openCandidateDrawer(cand.dataset.candidate); return; }
      const labBtn = e.target.closest('[data-drawer-lab]');
      if (labBtn) { L.openLabFromCandidate(labBtn.dataset.drawerLab); return; }
      const act = e.target.closest('[data-action]');
      if (act) {
        const a = act.dataset.action;
        if (a === 'open-brief') openBrief();
        else if (a === 'go-discovery') L.go('discovery');
        else if (a === 'go-universe') L.go('universe');
        else if (a === 'open-search') openSearch();
        else if (a === 'close-brief' || a === 'close-search') closeModal();
        else if (a === 'close-drawer') closeDrawer();
        else if (a === 'brief-print') window.print();
        if (a && !['uni-close-insp', 'uni-open-lab', 'uni-reset-view'].includes(a)) return;
      }
      const zone = e.target.closest('[data-zone]');
      if (zone && !zone.closest('.universe-wrap')) {
        e.preventDefault();
        const zid = zone.dataset.zone;
        if (!L.state.uni) L.state.uni = { mode: 'universe', color: 'class', showPareto: true, showWhitespace: true, showLabels: true, autoRotate: true, sizeMode: 'potential', selectedId: null };
        L.state.uni.selectedId = null;
        L.state.uni.pendingZone = zid;
        L.go('universe'); return;
      }
      const cf = e.target.closest('[data-class-filter]');
      if (cf) {
        const cid = cf.dataset.classFilter;
        if (!L.state.filters) L.state.filters = { classes: new Set(L.archetypes.map((a) => a.id)), energyMin: 150, cycleMin: 220, costMax: 146, sustainMin: 20, chargeMax: 58, onlyValidated: false, query: '' };
        L.state.filters.classes = new Set([cid]);
        if (L.state.uni) { L.state.uni.selectedId = null; }
        L.go('universe'); return;
      }
    });

    document.getElementById('mobileScrim').addEventListener('click', closeMobileNav);

    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t) { L.showTooltip(`<div style="line-height:1.5">${esc(t.dataset.tip)}</div>`, e.clientX, e.clientY); }
    });
    document.addEventListener('mousemove', (e) => {
      const tipEl = document.getElementById('tooltip');
      if (tipEl && tipEl.classList.contains('show') && e.target.closest && e.target.closest('[data-tip]')) {
        const r = tipEl.getBoundingClientRect();
        let left = e.clientX + 16, top = e.clientY + 14;
        if (left + r.width > window.innerWidth - 10) left = e.clientX - r.width - 16;
        if (top + r.height > window.innerHeight - 10) top = e.clientY - r.height - 14;
        tipEl.style.left = Math.max(8, left) + 'px'; tipEl.style.top = Math.max(8, top) + 'px';
      }
    });
    document.addEventListener('mouseout', (e) => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t) L.hideTooltip();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
      if (e.key === 'Escape') {
        const modal = document.querySelector('.modal-wrap.open');
        if (modal) { closeModal(); return; }
        if (L.state._drawerId) { closeDrawer(); return; }
        closeMobileNav();
      }
    });
    window.addEventListener('hashchange', () => {
      const v = parseHash();
      if (v !== L.state.view) renderView(v);
    });
  }

  function initApp() {
    console.time('LATTICE data build');
    L.buildUniverse();
    L.buildPublications();
    L.buildGraph();
    L.computeWhitespace();
    L.computePareto();
    console.timeEnd('LATTICE data build');

    L.state = { view: parseHash(), selectedId: null, filters: { classes: new Set(L.archetypes.map((a) => a.id)), energyMin: 150, cycleMin: 220, costMax: 146, sustainMin: 20, chargeMax: 58, onlyValidated: false, query: '' }, uni: null, lab: null, experiment: null, discovery: null, commercial: null, kg: null, hypWeights: null, hypSelected: null, hypFilter: null };
    Object.assign(VIEWS, {
      command: { crumb: 'Discovery Command Center', render: L.renderCommand, init: null },
      universe: { crumb: 'Materials Universe', render: L.renderUniverse, init: L.initUniverse },
      knowledge: { crumb: 'Scientific Knowledge Graph', render: L.renderKnowledge, init: L.initKnowledge },
      lab: { crumb: 'Virtual Materials Laboratory', render: L.renderLab, init: L.initLab },
      hypotheses: { crumb: 'Hypothesis Intelligence', render: L.renderHypotheses, init: L.initHypotheses },
      experiments: { crumb: 'Experiment Optimizer', render: L.renderExperiments, init: L.initExperiments },
      commercial: { crumb: 'Commercial Viability Intelligence', render: L.renderCommercial, init: L.initCommercial },
      discovery: { crumb: 'Autonomous Discovery Center', render: L.renderDiscovery, init: L.initDiscovery },
    });
    L.VIEWS = VIEWS;
    L.NAV = NAV;
    buildShell();
    wireGlobal();
    renderView(L.state.view);
    setTimeout(() => { const b = document.getElementById('boot'); if (b) b.classList.add('done'); }, 380);
    L.ready = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();
})();
