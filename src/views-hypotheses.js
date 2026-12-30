/* ============================================================
   LATTICE · View 05 — Hypothesis Intelligence
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;

  function initState() {
    const st = L.state;
    if (!st.hypWeights) st.hypWeights = { impact: 40, plausibility: 30, novelty: 20, cost: 10 };
    if (!st.hypSelected) st.hypSelected = 'H-03';
    if (!st.hypFilter) st.hypFilter = 'all';
  }
  function ranked() {
    const w = L.state.hypWeights;
    return L.allHypotheses().map((h) => ({ h, p: L.hypPriority(h, w) })).sort((a, b) => b.p.score - a.p.score);
  }
  function statusChip(status) {
    const cls = status === 'Contested' ? 'coral' : status === 'Supported' ? 'solid' : status === 'Untested' ? 'amber' : 'violet';
    return `<span class="chip ${cls}">${status}</span>`;
  }

  L.renderHypotheses = function () {
    initState();
    const st = L.state;
    const all = ranked();
    const counts = { Supported: 0, Contested: 0, Active: 0, Untested: 0 };
    all.forEach(({ p }) => { counts[p.ev.status] = (counts[p.ev.status] || 0) + 1; });
    const w = st.hypWeights;
    return `<div class="view hyp-view">
      <div class="page-head">
        <div>
          <div class="eyebrow"><span class="idx">05</span> Hypothesis intelligence <span class="dim">/</span> Testable bets</div>
          <h1 class="display" style="font-size:46px;margin-top:10px">Science is a portfolio of <em>testable bets.</em></h1>
          <p class="page-sub">Hypotheses are generated from synthetic evidence patterns, then ranked on impact, evidence-adjusted plausibility, novelty and cost efficiency. Change what matters to you; the portfolio re-ranks instantly.</p>
        </div>
        <div class="flex gap-8 center wrap">
          <button class="btn btn-outline" data-action="hyp-synthesize">${L.icons.spark}<span>Synthesize 2 new hypotheses</span></button>
        </div>
      </div>

      <div class="bento" style="margin-bottom:16px">
        <section class="card pad span-6" aria-label="Priority weights">
          <div class="card-head tight">
            <div><div class="eyebrow"><span class="idx">WEIGHTS</span> What should drive priority?</div><h2 class="card-title" style="margin-top:5px;font-size:15px">Your weighting, not a hidden score</h2></div>
            <span class="chip">${all.length} hypotheses</span>
          </div>
          <div class="weight-grid">
            ${weightRow('impact', 'Potential impact', w.impact, 'If true, how much does it move the battery roadmap?')}
            ${weightRow('plausibility', 'Plausibility', w.plausibility, 'Prior plausibility adjusted by supporting vs conflicting runs')}
            ${weightRow('novelty', 'Novelty', w.novelty, 'Distance from crowded, well-tested regions')}
            ${weightRow('cost', 'Cost efficiency', w.cost, 'Expected learning per validation dollar')}
          </div>
          <div class="note" style="margin-top:12px">Priority = weighted mean of impact, evidence-adjusted plausibility, novelty and cost efficiency (0–100). Evidence counts update as simulated experiments are added.</div>
        </section>

        <section class="card pad span-6" aria-label="Hypothesis landscape">
          <div class="card-head tight">
            <div><div class="eyebrow"><span class="idx">LANDSCAPE</span> Impact × plausibility</div><h2 class="card-title" style="margin-top:5px;font-size:15px">Where conviction meets consequence</h2></div>
            <div class="flex gap-6 wrap"><span class="chip solid">${counts.Supported || 0} supported</span><span class="chip coral">${counts.Contested || 0} contested</span><span class="chip amber">${counts.Untested || 0} untested</span></div>
          </div>
          <div id="hypScatter"></div>
        </section>
      </div>

      <div class="hyp-grid">
        <section class="card pad" aria-label="Hypothesis ranking">
          <div class="card-head">
            <div><div class="eyebrow"><span class="idx">RANKED</span> Hypothesis portfolio</div><h2 class="card-title" style="margin-top:5px">Highest-priority bets first</h2></div>
            <div class="seg" id="hypFilterSeg">
              ${['all', 'Supported', 'Contested', 'Active', 'Untested'].map((k) => `<button class="${st.hypFilter === k ? 'active' : ''}" data-hyp-filter="${k}">${k === 'all' ? 'All' : k}</button>`).join('')}
            </div>
          </div>
          <div id="hypList"></div>
        </section>
        <aside class="card pad hyp-detail-card" id="hypDetail" aria-live="polite"></aside>
      </div>
    </div>`;
  };

  function weightRow(key, label, val, hint) {
    return `<div class="weight-row">
      <div class="wr-head"><span>${label}</span><b data-wval="${key}">${val}</b></div>
      <input type="range" min="0" max="60" step="5" value="${val}" data-hyp-weight="${key}" style="--fill:${(val / 60 * 100).toFixed(0)}%" aria-label="${label} weight">
      <div class="tiny dim">${hint}</div>
    </div>`;
  }

  L.initHypotheses = function () {
    initState();
    const st = L.state;
    const root = document.querySelector('.hyp-view');
    if (!root) return;
    const listEl = document.getElementById('hypList');
    const detailEl = document.getElementById('hypDetail');
    const scatterEl = document.getElementById('hypScatter');

    function currentList() { return ranked(); }
    function filtered() {
      const list = currentList();
      if (st.hypFilter === 'all') return list;
      return list.filter(({ p }) => p.ev.status === st.hypFilter);
    }

    function renderList() {
      const list = filtered();
      if (!list.length) { listEl.innerHTML = `<div class="empty-state">No hypotheses in this status yet. Synthesize new ones from evidence gaps.</div>`; return; }
      listEl.innerHTML = list.map(({ h, p }, i) => `
        <div class="hyp-row ${h.id === st.hypSelected ? 'active' : ''}" data-hyp-row="${esc(h.id)}" role="button" tabindex="0" aria-label="${esc(h.title)}">
          <div class="hyp-rank">${String(i + 1).padStart(2, '0')}</div>
          <div class="hyp-main">
            <div class="flex center gap-6 wrap"><span class="hyp-code">${esc(h.id)}</span>${statusChip(p.ev.status)}${h.auto ? `<span class="chip amber">AUTO</span>` : ''}</div>
            <div class="hyp-title">${esc(h.title)}</div>
            <div class="hyp-meta"><span class="legend-dot" style="background:${L.archById[h.classId].color}"></span>${esc(L.archById[h.classId].short)} · ${p.ev.for + p.ev.against} evidence runs · ${p.ev.tested} candidates tested</div>
          </div>
          <div class="hyp-metrics">
            ${miniBar('Impact', h.impact, '#9DF2C6')}
            ${miniBar('Plaus.', p.plaus, '#B5A2FF')}
            ${miniBar('Novelty', h.novelty, '#F4C56A')}
          </div>
          <div class="hyp-score"><b>${p.score.toFixed(1)}</b><span>priority</span></div>
        </div>`).join('');
    }
    function miniBar(label, val, color) {
      return `<div class="hyp-mini"><span>${label}</span><div class="meter thin"><span style="width:${L.clamp(val, 3, 100)}%;background:${color}"></span></div><b>${Math.round(val)}</b></div>`;
    }

    function renderDetail() {
      const list = currentList();
      let item = list.find((x) => x.h.id === st.hypSelected) || list[0];
      if (!item) { detailEl.innerHTML = ''; return; }
      const { h, p } = item;
      const arch = L.archById[h.classId];
      const linked = L.linkedCandidates(h, 3);
      const pubs = L.publications.filter((x) => x.hypothesisId === h.id).slice(0, 4);
      const total = p.ev.for + p.ev.against + p.ev.inconclusive;
      const forPct = total ? p.ev.for / total * 100 : 0;
      const againstPct = total ? p.ev.against / total * 100 : 0;
      const incPct = total ? p.ev.inconclusive / total * 100 : 100;
      detailEl.innerHTML = `
        <div class="eyebrow" style="color:${arch.color}"><span class="ldot" style="width:5px;height:5px;border-radius:50%;background:${arch.color};display:inline-block"></span>${esc(arch.short)} · ${esc(arch.role)}</div>
        <div class="flex between center" style="margin-top:9px"><div class="hyp-detail-code">${esc(h.id)}</div><div class="flex gap-6">${statusChip(p.ev.status)}<span class="chip">Priority ${p.score.toFixed(1)}</span></div></div>
        <h2 class="hyp-detail-title">${esc(h.title)}</h2>
        <p class="hyp-detail-statement">${esc(h.statement)}</p>
        <div class="callout" style="margin-top:12px"><b>Testable prediction.</b> ${esc(h.prediction)}</div>
        <div class="hyp-tags">${h.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}<span class="chip">${esc(h.testType)}</span><span class="chip">$${(h.testCostK / 1000).toFixed(2)}M test</span></div>

        <div class="ds-title" style="margin-top:18px">EVIDENCE BASE · SIMULATED RUNS</div>
        <div class="ev-bar" title="Supporting / conflicting / inconclusive">
          <span style="width:${forPct}%;background:var(--mint)"></span><span style="width:${againstPct}%;background:var(--coral)"></span><span style="width:${incPct}%;background:rgba(244,197,106,.45)"></span>
        </div>
        <div class="ev-key"><span><i style="background:var(--mint)"></i>Supporting <b>${p.ev.for}</b></span><span><i style="background:var(--coral)"></i>Conflicting <b>${p.ev.against}</b></span><span><i style="background:rgba(244,197,106,.55)"></i>Inconclusive <b>${p.ev.inconclusive}</b></span></div>
        <div class="hyp-ev-grid">
          <div><b>${p.ev.candidates}</b><span>matching candidates</span></div>
          <div><b>${p.ev.tested}</b><span>experimentally probed</span></div>
          <div><b>${(p.ev.supportRatio * 100).toFixed(0)}%</b><span>support ratio*</span></div>
          <div><b>${Math.round(p.plaus)}</b><span>adj. plausibility</span></div>
        </div>
        <div class="tiny dim" style="margin-top:6px">*Laplace-smoothed supporting share; used to adjust prior plausibility by up to ±11 points.</div>

        <div class="ds-title" style="margin-top:18px">PRIORITY DECOMPOSITION</div>
        <div class="hyp-decomp">
          ${decompRow('Impact', h.impact, 'var(--mint)')}
          ${decompRow('Plausibility (adjusted)', p.plaus, 'var(--violet)')}
          ${decompRow('Novelty', h.novelty, 'var(--amber)')}
          ${decompRow('Cost efficiency', p.costEff, 'var(--cyan)')}
        </div>

        <div class="ds-title" style="margin-top:18px">LINKED CANDIDATES</div>
        <div class="hyp-cands">
          ${linked.map((c) => `<button class="hyp-cand" data-candidate="${esc(c.id)}">
            <span class="legend-dot" style="background:${c.color}"></span>
            <span class="hc-main"><b>${esc(c.id)}</b><em>${esc(c.formula)}</em></span>
            <span class="hc-val">${Math.round(c.energy)} Wh/kg<small>${L.ui.badge(c.status)}</small></span>
          </button>`).join('')}
        </div>

        ${pubs.length ? `<div class="ds-title" style="margin-top:18px">RELATED FICTIONAL PUBLICATIONS</div>
        <div class="hyp-pubs">${pubs.map((pb) => `<div class="hp-row"><span class="kp-stance ${pb.stance === 'contradicts' ? 'against' : pb.stance === 'supports' ? 'for' : ''}">${pb.stance === 'contradicts' ? 'Against' : pb.stance === 'supports' ? 'Supports' : 'Neutral'}</span><span><b>${esc(pb.id)}</b> · ${esc(pb.title)}</span></div>`).join('')}</div>` : ''}

        <div class="flex gap-8 wrap" style="margin-top:18px">
          <button class="btn btn-primary btn-sm grow" data-hyp-design="${esc(h.id)}">${L.icons.experiment}<span>Design experiment</span></button>
          <button class="btn btn-outline btn-sm" data-hyp-graph="${esc(h.id)}">${L.icons.graph}<span>Evidence graph</span></button>
        </div>`;
    }
    function decompRow(label, val, color) {
      return `<div class="hd-row"><span>${label}</span><div class="meter"><span style="width:${L.clamp(val, 0, 100)}%;background:${color}"></span></div><b>${Math.round(val)}</b></div>`;
    }

    function renderScatter() {
      const list = currentList();
      const w = 520, h = 212, m = { l: 38, r: 14, t: 12, b: 30 };
      const x = (v) => m.l + L.clamp((v - 45) / 55, 0, 1) * (w - m.l - m.r);
      const y = (v) => m.t + (1 - L.clamp((v - 25) / 75, 0, 1)) * (h - m.t - m.b);
      let svg = '';
      for (let i = 0; i <= 4; i++) {
        const yy = m.t + i / 4 * (h - m.t - m.b);
        const vv = 100 - i * 25;
        svg += `<line x1="${m.l}" x2="${w - m.r}" y1="${yy}" y2="${yy}" stroke="rgba(157,242,198,.08)"/><text x="${m.l - 7}" y="${yy + 3}" text-anchor="end" class="ch-tick">${vv}</text>`;
      }
      [50, 65, 80, 95].forEach((v) => { svg += `<text x="${x(v)}" y="${h - 10}" text-anchor="middle" class="ch-tick">${v}</text>`; });
      svg += `<text x="${w / 2}" y="${h - 1}" text-anchor="middle" class="ch-axis-label">Potential impact →</text><text x="10" y="${m.t + 4}" class="ch-axis-label">Plausibility ↑</text>`;
      // quadrant dividers
      svg += `<line x1="${x(72)}" x2="${x(72)}" y1="${m.t}" y2="${h - m.b}" stroke="rgba(157,242,198,.13)" stroke-dasharray="4 4"/><line x1="${m.l}" x2="${w - m.r}" y1="${y(65)}" y2="${y(65)}" stroke="rgba(157,242,198,.13)" stroke-dasharray="4 4"/>`;
      svg += `<text x="${x(91)}" y="${y(88)}" text-anchor="middle" class="qs-label">PRIORITY NOW</text>`;
      const sorted = list.slice().sort((a, b) => a.h.novelty - b.h.novelty);
      sorted.forEach(({ h, p }) => {
        const arch = L.archById[h.classId];
        const sel = h.id === st.hypSelected;
        const cx = x(h.impact), cy = y(p.plaus), r = 4.6 + h.novelty / 24;
        svg += `<g class="hyp-dot ${sel ? 'sel' : ''}" data-hyp-dot="${esc(h.id)}" tabindex="0" role="button" aria-label="${esc(h.id)}: ${esc(h.title)}">
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + (sel ? 5 : 0)).toFixed(1)}" fill="${sel ? 'rgba(238,247,242,.12)' : 'transparent'}" stroke="${sel ? '#EEF7F2' : 'transparent'}" stroke-width="1.4"/>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.72).toFixed(1)}" fill="${arch.color}" fill-opacity="${sel ? 0.95 : 0.78}" stroke="${p.ev.status === 'Contested' ? '#FF8E7A' : 'rgba(6,20,16,.8)'}" stroke-width="${p.ev.status === 'Contested' ? 2 : 1}"/>
          <text x="${cx.toFixed(1)}" y="${(cy + r + 11).toFixed(1)}" text-anchor="middle" class="hyp-dot-label">${esc(h.id)}</text>
          <title>${esc(h.id)} · ${esc(h.title)} — impact ${h.impact}, adjusted plausibility ${Math.round(p.plaus)}, novelty ${h.novelty}</title>
        </g>`;
      });
      scatterEl.innerHTML = `<svg viewBox="0 0 ${w} ${h}" class="chart-svg" role="img" aria-label="Hypothesis impact versus plausibility">${svg}</svg>`;
    }

    function updateAll() {
      renderList(); renderDetail(); renderScatter();
    }
    function highlightSelection() {
      document.querySelectorAll('[data-hyp-row]').forEach((el) => el.classList.toggle('active', el.dataset.hypRow === st.hypSelected));
      document.querySelectorAll('[data-hyp-dot]').forEach((el) => el.classList.toggle('sel', el.dataset.hypDot === st.hypSelected));
    }

    root.addEventListener('input', (e) => {
      if (e.target.dataset.hypWeight) {
        const k = e.target.dataset.hypWeight;
        st.hypWeights[k] = parseFloat(e.target.value);
        const pct = (st.hypWeights[k] / 60 * 100).toFixed(0);
        e.target.style.setProperty('--fill', pct + '%');
        const v = root.querySelector(`[data-wval="${k}"]`); if (v) v.textContent = st.hypWeights[k];
        renderList(); renderDetail();
        // update scatter selection highlight only
      }
    });
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-hyp-row],[data-hyp-filter],[data-hyp-dot],[data-action="hyp-synthesize"],[data-hyp-design],[data-hyp-graph],[data-candidate]');
      if (!t) return;
      if (t.dataset.candidate) return; // global handler opens drawer
      if (t.dataset.hypRow) { st.hypSelected = t.dataset.hypRow; highlightSelection(); renderDetail(); return; }
      if (t.dataset.hypDot) { st.hypSelected = t.dataset.hypDot; highlightSelection(); renderDetail(); return; }
      if (t.dataset.hypFilter) {
        st.hypFilter = t.dataset.hypFilter;
        document.querySelectorAll('[data-hyp-filter]').forEach((b) => b.classList.toggle('active', b === t));
        renderList(); return;
      }
      if (t.dataset.action === 'hyp-synthesize') {
        const added = L.synthesizeHypotheses(2);
        if (added.length) {
          st.hypSelected = added[0].id; st.hypFilter = 'all';
          document.querySelectorAll('[data-hyp-filter]').forEach((b) => b.classList.toggle('active', b.dataset.hypFilter === 'all'));
          L.buildGraph();
          updateAll();
          L.toast(`Synthesized <b>${added.length}</b> new hypotheses from under-evidenced, high-potential cells. Selected <b>${added[0].id}</b>.`, 'amber');
        } else L.toast('No further evidence-gap hypotheses available in this synthetic universe.', 'amber');
        return;
      }
      if (t.dataset.hypDesign) {
        if (!L.state.experiment) L.state.experiment = { weights: { eig: 40, cost: 25, value: 25, speed: 10 }, budget: 6.0, selected: new Set(), custom: [], auto: true, proposals: null };
        L.state.experiment.selectedHyp = t.dataset.hypDesign; L.state.experiment.filterHyp = true;
        L.go('experiments'); return;
      }
      if (t.dataset.hypGraph) {
        if (!L.state.kg) L.state.kg = { filters: new Set(['class', 'property', 'material', 'hypothesis', 'finding', 'evidence']), contradiction: false, selected: 'hyp:' + t.dataset.hypGraph };
        else L.state.kg.selected = 'hyp:' + t.dataset.hypGraph;
        L.go('knowledge'); return;
      }
    });

    updateAll();
  };
})();
