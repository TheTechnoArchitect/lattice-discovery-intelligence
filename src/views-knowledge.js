/* ============================================================
   LATTICE · View 03 — Scientific Knowledge Graph
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;
  const { badge } = L.ui;

  const PROP_DEFS = {
    energy: ['Projected full-cell energy density', 'Wh/kg, matched cathode / anode pairing'],
    cycle: ['Cycle life to 80% state of health', 'Simulated cycles at 25 °C, 1C charge / 1C discharge'],
    chargeMin: ['10–80% fast-charge time', 'Minutes at pack level, thermal limits enforced'],
    cost: ['Projected pack cost at scale', '$/kWh at 10+ GWh annual output'],
    sustainability: ['Cradle-to-gate sustainability index', '0–100 composite; higher is better'],
    manuf: ['Manufacturability index', 'Process compatibility, yield risk and scale readiness'],
    safety: ['Thermal safety index', '0–100; higher means wider abuse margin'],
  };

  L.renderKnowledge = function () {
    if (!L.graph) L.buildGraph();
    const st = L.state;
    if (!st.kg) st.kg = { filters: new Set(['class', 'property', 'material', 'hypothesis', 'finding', 'evidence']), contradiction: false, selected: 'hyp:H-03', zoom: 1 };
    const g = L.graph;
    const counts = {};
    g.nodes.forEach((n) => { counts[n.type] = (counts[n.type] || 0) + 1; });
    const typeLabels = { class: 'Classes', property: 'Properties', material: 'Materials', hypothesis: 'Hypotheses', finding: 'Findings', evidence: 'Evidence' };
    return `<div class="view kg-view">
      <div class="page-head">
        <div>
          <div class="eyebrow"><span class="idx">03</span> Scientific knowledge graph <span class="dim">/</span> Evidence lineage</div>
          <h1 class="display" style="font-size:46px;margin-top:10px">Every claim has a <em>lineage.</em></h1>
          <p class="page-sub">Follow the path from a material, to its measured properties, to the hypothesis it tests and the finding it supports — or contradicts. Contradictions stay visible because they are the next experiment.</p>
        </div>
        <div class="page-stats">
          <div><b>${g.nodes.length}</b><span>entities</span></div>
          <div><b>${g.edges.length}</b><span>relations</span></div>
          <div><b style="color:var(--coral)">3</b><span>contradictions</span></div>
          <div><b style="color:var(--amber)">${L.whitespace.length}</b><span>evidence gaps</span></div>
        </div>
      </div>

      <div class="kg-layout">
        <section class="card flush kg-card" aria-label="Knowledge graph">
          <canvas id="kgCanvas" class="kg-canvas" aria-label="Interactive knowledge graph of materials, properties, hypotheses, findings and experiments"></canvas>
          <div class="kg-filters" id="kgFilters">
            ${Object.keys(typeLabels).map((t) => `<button class="kg-chip ${st.kg.filters.has(t) ? 'on' : ''}" data-kg-filter="${t}" style="--kc:${t === 'hypothesis' ? '#D7FF7A' : t === 'finding' ? '#7FD7F0' : t === 'evidence' ? '#C5B8FF' : t === 'material' ? '#9DF2C6' : '#9FB7AF'}"><span class="kc-dot"></span>${typeLabels[t]}<b>${counts[t] || 0}</b></button>`).join('')}
            <button class="kg-chip contra ${st.kg.contradiction ? 'on' : ''}" data-kg-contra="1"><span class="kc-dot"></span>Contradictions only</button>
          </div>
          <div class="kg-legend">
            <span><i class="kg-shape circle"></i>Class / material</span>
            <span><i class="kg-shape diamond"></i>Hypothesis</span>
            <span><i class="kg-shape triangle"></i>Finding</span>
            <span><i class="kg-shape square"></i>Property</span>
            <span><i class="kg-shape dot"></i>Evidence</span>
            <span class="kg-sep"></span>
            <span><i class="kg-edge support"></i>Supports</span>
            <span><i class="kg-edge conflict"></i>Contradicts</span>
          </div>
          <div class="kg-zoom">
            <button data-kg-zoom="in" aria-label="Zoom in">+</button>
            <button data-kg-zoom="out" aria-label="Zoom out">−</button>
            <button data-kg-zoom="reset" aria-label="Reset view" style="font-size:11px">⌂</button>
          </div>
          <div class="kg-hint">Drag to pan · Scroll to zoom · Click a node · Drag nodes to arrange</div>
        </section>

        <aside class="kg-side" id="kgSide">
          <div class="card pad" id="kgDetail"></div>
          <div class="card pad" id="kgConflicts" style="margin-top:14px"></div>
        </aside>
      </div>
    </div>`;
  };

  L.initKnowledge = function () {
    const st = L.state;
    const canvas = document.getElementById('kgCanvas');
    if (!canvas) return;
    const graph = L.graph;
    const kg = new L.KG(canvas, graph, {
      selected: st.kg.selected,
      onSelect: (node) => { st.kg.selected = node.id; updateDetail(node); },
      onHover: (node, x, y) => {
        if (!node) { L.hideTooltip(); return; }
        const html = `<div class="tt-title">${esc(node.label)}</div><div style="margin-bottom:5px">${esc(node.sub || '')}</div><div class="tt-row"><span>Type</span><b>${esc(node.type)}</b></div><div class="tt-row"><span>Connections</span><b>${kg.deg[kg.byId.get(node.id)] || 0}</b></div><div class="tt-row" style="margin-top:5px;color:var(--mint)">Click to inspect</div>`;
        L.showTooltip(html, x, y);
      },
    });
    kg.zoomBy = (f) => { kg.zoom = L.clamp(kg.zoom * f, 0.55, 3.4); };
    kg.setFilter(st.kg.filters);
    kg.setContradiction(st.kg.contradiction);
    L._kg = kg;
    L.currentCleanup = () => { kg.stop(); if (kg.observer) kg.observer.disconnect(); L._kg = null; };

    const sideDetail = document.getElementById('kgDetail');
    const sideConf = document.getElementById('kgConflicts');
    const root = document.querySelector('.kg-view');

    function updateDetail(node) {
      st.kg.selected = node ? node.id : st.kg.selected;
      if (kg) kg.setSelected(st.kg.selected);
      sideDetail.innerHTML = node ? kgDetailHTML(node) : kgDetailHTML(graph.nodeById.get(st.kg.selected));
      sideConf.innerHTML = conflictsHTML();
    }

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-kg-filter],[data-kg-contra],[data-kg-zoom],[data-kg-select],[data-kg-open-class],[data-kg-design],[data-kg-open-hyp],[data-candidate],[data-kg-gap]');
      if (!t) return;
      if (t.dataset.kgFilter) {
        const k = t.dataset.kgFilter;
        if (st.kg.filters.has(k)) st.kg.filters.delete(k); else st.kg.filters.add(k);
        t.classList.toggle('on', st.kg.filters.has(k));
        kg.setFilter(st.kg.filters); return;
      }
      if (t.dataset.kgContra) {
        st.kg.contradiction = !st.kg.contradiction;
        t.classList.toggle('on', st.kg.contradiction);
        kg.setContradiction(st.kg.contradiction); return;
      }
      if (t.dataset.kgZoom) {
        if (t.dataset.kgZoom === 'in') kg.zoomBy(1.25);
        else if (t.dataset.kgZoom === 'out') kg.zoomBy(0.8);
        else { kg.resetView(); }
        return;
      }
      if (t.dataset.kgSelect) {
        const n = graph.nodeById.get(t.dataset.kgSelect);
        if (n) { st.kg.selected = n.id; kg.setSelected(n.id); updateDetail(n); }
        return;
      }
      if (t.dataset.kgOpenClass) {
        const cid = t.dataset.kgOpenClass;
        if (L.state.filters) { L.state.filters.classes = new Set([cid]); }
        if (L.state.uni) { L.state.uni.selectedId = null; }
        L.go('universe'); return;
      }
      if (t.dataset.kgGap) {
        const cid = t.dataset.kgGap;
        if (L.state.filters) L.state.filters.classes = new Set([cid]);
        L.go('universe'); return;
      }
      if (t.dataset.kgOpenHyp) {
        L.state.hypSelected = t.dataset.kgOpenHyp; L.go('hypotheses'); return;
      }
      if (t.dataset.kgDesign) {
        if (!L.state.experiment) L.state.experiment = { weights: { eig: 40, cost: 25, value: 25, speed: 10 }, budget: 6.0, selected: new Set(), custom: [], auto: true, proposals: null, selectedHyp: null, filterHyp: false };
        L.state.experiment.proposals = null;
        L.state.experiment.selectedHyp = t.dataset.kgDesign;
        L.state.experiment.filterHyp = true;
        L.go('experiments'); return;
      }
      if (t.dataset.candidate) {
        // handled globally by app.js delegation; stop
        return;
      }
    });

    const initial = graph.nodeById.get(st.kg.selected) || graph.nodes.find((n) => n.type === 'hypothesis');
    updateDetail(initial);
    L._kgUpdateDetail = updateDetail;
  };

  function kgDetailHTML(node) {
    const g = L.graph;
    let head = '', body = '', actions = '';
    const conn = g.edges.filter((e) => e.source === node.id || e.target === node.id).length;
    const typeLabel = node.type.charAt(0).toUpperCase() + node.type.slice(1);
    if (node.type === 'hypothesis') {
      const h = L.allHypotheses().find((x) => x.id === node.meta.hypId);
      const ev = L.hypEvidence(h);
      const linked = L.linkedCandidates(h, 3);
      const pubs = L.publications.filter((p) => p.hypothesisId === h.id).slice(0, 4);
      head = `<div class="eyebrow"><span class="ldot" style="width:5px;height:5px;border-radius:50%;background:var(--lime);display:inline-block"></span>${esc(typeLabel)} · ${esc(h.classId)} · ${conn} relations</div>
        <div class="kg-detail-code">${esc(h.id)}</div>
        <h2 class="kg-detail-title">${esc(h.title)}</h2>
        <div class="flex gap-6 wrap" style="margin-top:9px"><span class="chip ${ev.status === 'Contested' ? 'coral' : ev.status === 'Supported' ? 'solid' : ev.status === 'Untested' ? 'amber' : 'violet'}">${ev.status}</span>${h.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>`;
      body = `<p class="kg-detail-text">${esc(h.statement)}</p>
        <div class="callout" style="margin-top:11px"><b>Testable prediction.</b> ${esc(h.prediction)}</div>
        <div class="kg-evi-grid">
          <div><b style="color:var(--mint)">${ev.for}</b><span>supporting runs</span></div>
          <div><b style="color:var(--coral)">${ev.against}</b><span>conflicting runs</span></div>
          <div><b>${ev.inconclusive}</b><span>inconclusive</span></div>
          <div><b>${ev.tested}</b><span>candidates tested</span></div>
        </div>
        <div class="ds-title" style="margin-top:15px">LINKED MATERIALS</div>
        ${linked.map((c) => `<button class="kg-linked" data-kg-select="mat:${esc(c.id)}"><span class="legend-dot" style="background:${c.color}"></span><span class="kl-main"><b>${esc(c.id)}</b><em>${esc(c.formula)}</em></span><span class="kl-val">${Math.round(c.energy)} Wh/kg</span></button>`).join('')}
        <div class="ds-title" style="margin-top:15px">PUBLICATIONS · FICTIONAL</div>
        ${pubs.map((p) => `<button class="kg-pub" data-kg-select="find:${esc(p.id)}"><span class="kp-stance ${p.stance === 'contradicts' ? 'against' : p.stance === 'supports' ? 'for' : ''}">${p.stance === 'contradicts' ? 'Against' : p.stance === 'supports' ? 'Supports' : 'Neutral'}</span><span class="kp-title">${esc(p.title)}</span><span class="kp-meta">${esc(p.id)} · ${p.year} · ${esc(p.journal)}</span></button>`).join('')}`;
      actions = `<button class="btn btn-primary btn-sm grow" data-kg-design="${esc(h.id)}">${L.icons.experiment}<span>Design experiment</span></button><button class="btn btn-outline btn-sm" data-kg-open-hyp="${esc(h.id)}">Hypothesis view ${L.icons.arrow}</button>`;
    } else if (node.type === 'material') {
      const c = L.candidateById.get(node.meta.candidateId);
      head = `<div class="eyebrow"><span class="ldot" style="width:5px;height:5px;border-radius:50%;background:${c.color};display:inline-block"></span>Material · ${esc(c.shortClass)} · ${conn} relations</div>
        <div class="kg-detail-code">${esc(c.id)}</div><h2 class="kg-detail-title" style="font-size:22px">${esc(c.formula)}</h2>
        <div class="flex gap-6 wrap" style="margin-top:9px">${badge(c.status)}<span class="chip">${c.obs.length} simulated runs</span><span class="chip">${esc(c.structureType)}</span></div>`;
      body = `<p class="kg-detail-text">${esc(c.descriptor)}</p>
        <div class="kg-evi-grid"><div><b>${Math.round(c.energy)}</b><span>Wh/kg ±${Math.round(c.energySigma)}</span></div><div><b>${Math.round(c.cycle).toLocaleString()}</b><span>cycles</span></div><div><b>$${c.cost.toFixed(0)}</b><span>/kWh pack</span></div><div><b>${c.confidence}</b><span>confidence</span></div></div>
        <div class="note" style="margin-top:11px">Linked to its class, strongest properties, findings and experimental evidence. Validation reflects repeated simulated measurements, not real-world confirmation.</div>`;
      actions = `<button class="btn btn-primary btn-sm grow" data-candidate="${esc(c.id)}">Full evidence profile ${L.icons.arrow}</button>`;
    } else if (node.type === 'class') {
      const a = L.archById[node.meta.classId];
      const arr = L.candidates.filter((c) => c.classId === a.id);
      const val = arr.filter((c) => c.status === 'Validated').length;
      const top = arr.slice().sort((x, y) => y.leadScore - x.leadScore).slice(0, 3);
      const ws = L.whitespace.find((z) => z.dom === a.id);
      head = `<div class="eyebrow"><span class="ldot" style="width:5px;height:5px;border-radius:50%;background:${a.color};display:inline-block"></span>Material class · ${esc(a.role)} · ${conn} relations</div>
        <h2 class="kg-detail-title">${esc(a.name)}</h2>
        <div class="flex gap-6 wrap" style="margin-top:9px"><span class="chip">${L.fmt.int(arr.length)} candidates</span><span class="chip">${val} validated</span><span class="chip">${esc(a.spaceGroup)}</span></div>`;
      body = `<p class="kg-detail-text">${esc(a.blurb)}</p>
        <div class="callout" style="margin-top:11px"><b>${esc(a.structureType)}</b> · ${esc(a.lattice)}</div>
        <div class="ds-title" style="margin-top:15px">TOP CANDIDATES</div>
        ${top.map((c) => `<button class="kg-linked" data-kg-select="mat:${esc(c.id)}"><span class="legend-dot" style="background:${c.color}"></span><span class="kl-main"><b>${esc(c.id)}</b><em>${esc(c.formula)}</em></span><span class="kl-val">${c.leadScore.toFixed(0)}</span></button>`).join('')}
        ${ws ? `<div class="callout amber" style="margin-top:12px"><b>${ws.id} · ${esc(ws.title)}</b><br>${esc(ws.detail)}</div>` : ''}`;
      actions = `<button class="btn btn-primary btn-sm grow" data-kg-open-class="${esc(a.id)}">Open class in Universe ${L.icons.arrow}</button>`;
    } else if (node.type === 'property') {
      const p = node.meta.prop;
      const def = PROP_DEFS[p];
      const arr = L.candidates.slice().sort((a, b) => (p === 'cost' || p === 'chargeMin' ? a[p] - b[p] : b[p] - a[p])).slice(0, 5);
      head = `<div class="eyebrow">Property · ${esc(def[0])}</div><h2 class="kg-detail-title" style="font-size:23px">${esc(def[0])}</h2><div class="chip" style="margin-top:9px">${esc(def[1])}</div>`;
      body = `<p class="kg-detail-text">Linked across material classes, hypotheses that predict it and the experiments that measure it. Values are simulated surrogate estimates.</p>
        <div class="ds-title" style="margin-top:15px">LEADING CANDIDATES ON THIS PROPERTY</div>
        ${arr.map((c) => `<button class="kg-linked" data-kg-select="mat:${esc(c.id)}"><span class="legend-dot" style="background:${c.color}"></span><span class="kl-main"><b>${esc(c.id)}</b><em>${esc(c.shortClass)} · ${esc(c.formula)}</em></span><span class="kl-val">${p === 'cost' ? '$' + c[p].toFixed(0) : p === 'chargeMin' ? c[p].toFixed(1) + ' min' : Math.round(c[p])}</span></button>`).join('')}`;
    } else if (node.type === 'finding') {
      const p = L.publications.find((x) => x.id === node.meta.pubId);
      const c = L.candidateById.get(p.candidateId);
      const conflictIds = { 'NVL-P-001': 'NVL-P-002', 'NVL-P-002': 'NVL-P-001', 'NVL-P-003': 'NVL-P-004', 'NVL-P-004': 'NVL-P-003', 'NVL-P-005': 'NVL-P-006', 'NVL-P-006': 'NVL-P-005' };
      head = `<div class="eyebrow">Finding · fictional publication · ${conn} relations</div>
        <div class="kg-detail-code">${esc(p.id)} · ${p.year}</div>
        <h2 class="kg-detail-title" style="font-size:21px">${esc(p.title)}</h2>
        <div class="flex gap-6 wrap" style="margin-top:9px"><span class="chip ${p.stance === 'contradicts' ? 'coral' : p.stance === 'supports' ? 'solid' : ''}">${p.stance === 'contradicts' ? 'Contradicts' : p.stance === 'supports' ? 'Supports' : 'Neutral'}</span>${p.controversyId ? `<span class="chip amber">${p.controversyId} · tension</span>` : ''}<span class="chip">Fictional</span></div>`;
      body = `<p class="kg-detail-text">${esc(p.finding)}</p>
        <div class="callout" style="margin-top:11px"><b>${esc(p.journal)}</b><br>${esc(p.authors)} · simulated finding; not a real citation.</div>
        <div class="ds-title" style="margin-top:15px">MATERIAL DESCRIBED</div>
        <button class="kg-linked" data-candidate="${esc(c.id)}"><span class="legend-dot" style="background:${c.color}"></span><span class="kl-main"><b>${esc(c.id)}</b><em>${esc(c.formula)}</em></span><span class="kl-val">${Math.round(c.energy)} Wh/kg</span></button>
        ${p.hypothesisId ? `<div class="ds-title" style="margin-top:15px">HYPOTHESIS TESTED</div><button class="kg-linked" data-kg-select="hyp:${esc(p.hypothesisId)}"><span class="legend-dot" style="background:var(--lime)"></span><span class="kl-main"><b>${esc(p.hypothesisId)}</b><em>${esc((L.allHypotheses().find((h) => h.id === p.hypothesisId) || {}).title || '')}</em></span><span class="kl-val">${L.icons.chevron}</span></button>` : ''}`;
      actions = (conflictIds[p.id] ? `<button class="btn btn-outline btn-sm grow" data-kg-select="find:${conflictIds[p.id]}">${L.icons.layers}<span>Open conflicting finding</span></button>` : '') + `<button class="btn btn-primary btn-sm" data-candidate="${esc(c.id)}">Profile ${L.icons.arrow}</button>`;
    } else if (node.type === 'evidence') {
      const e = L.experiments.find((x) => x.id === node.meta.expId);
      const c = L.candidateById.get(node.meta.candidateId);
      const zsign = e.z >= 0 ? '+' : '';
      head = `<div class="eyebrow">Experimental evidence · simulated run</div>
        <div class="kg-detail-code">${esc(e.id)}</div><h2 class="kg-detail-title" style="font-size:22px">${esc(e.type)}</h2>
        <div class="flex gap-6 wrap" style="margin-top:9px"><span class="chip ${e.outcome === 'Below prediction' ? 'coral' : e.outcome === 'Inconclusive' ? 'amber' : 'solid'}">${esc(e.outcome)}</span><span class="chip">${esc(e.date)}</span><span class="chip">${esc(e.lab)}</span></div>`;
      body = `<div class="kg-evi-grid"><div><b>${e.energyObs.toFixed(0)}</b><span>Wh/kg observed</span></div><div><b>${Math.round(e.cycleObs).toLocaleString()}</b><span>cycles observed</span></div><div><b>${zsign}${e.z.toFixed(2)}σ</b><span>vs prior</span></div><div><b>$${(e.costK / 1000).toFixed(2)}M</b><span>run cost</span></div></div>
        <p class="kg-detail-text" style="margin-top:12px">Measurement noise is modelled at ±${(e.energySigma / c.trueEnergy * 100).toFixed(1)}% for energy and ±${(e.cycleSigmaLog * 100).toFixed(1)}% (log) for cycle life. Cost and date are synthetic.</p>
        <div class="ds-title" style="margin-top:15px">MATERIAL TESTED</div>
        <button class="kg-linked" data-candidate="${esc(c.id)}"><span class="legend-dot" style="background:${c.color}"></span><span class="kl-main"><b>${esc(c.id)}</b><em>${esc(c.formula)}</em></span><span class="kl-val">${badge(c.status)}</span></button>`;
      actions = `<button class="btn btn-primary btn-sm grow" data-candidate="${esc(c.id)}">Open evidence profile ${L.icons.arrow}</button>`;
    } else {
      head = `<div class="eyebrow">${esc(typeLabel)}</div><h2 class="kg-detail-title">${esc(node.label)}</h2>`;
      body = `<p class="kg-detail-text">${esc(node.sub || '')}</p>`;
    }
    return `<div class="kg-detail">
      <div class="kg-detail-head">${head}</div>
      ${body}
      ${actions ? `<div class="flex gap-8 wrap" style="margin-top:15px">${actions}</div>` : ''}
    </div>`;
  }

  function conflictsHTML() {
    const controversies = [
      { id: 'C-01', a: 'NVL-P-001', b: 'NVL-P-002', label: 'Dopant loading vs rate capability', note: 'Ta improves retention at 1.5 mol% but slows 4C kinetics above 1.5 mol%. Both can be true; the optimum is empirical.' },
      { id: 'C-02', a: 'NVL-P-003', b: 'NVL-P-004', label: 'Conductivity vs interfacial stability', note: 'Bromide raises ionic conductivity but accelerates corrosion at 4.3 V. Ranking on conductivity alone is unsafe.' },
      { id: 'C-03', a: 'NVL-P-005', b: 'NVL-P-006', label: 'Fluorine stabilization vs first-cycle efficiency', note: 'Fluorine stabilizes cycling but lowers first-cycle efficiency above 0.16 F/f.u. The trade-off is unresolved.' },
    ];
    const gaps = L.computeGaps().slice(0, 4);
    return `<div class="card-head tight" style="margin-bottom:10px"><div><div class="eyebrow amber"><span class="idx">TENSION</span> Contradictions</div><h2 class="card-title" style="margin-top:5px;font-size:14px">Unresolved evidence, kept in view</h2></div><span class="chip coral">3 active</span></div>
      <div class="kg-contra-list">
        ${controversies.map((c) => `<div class="kg-contra"><div class="kco-head"><span class="chip coral">${c.id}</span><b>${esc(c.label)}</b></div><div class="kco-links"><button data-kg-select="find:${c.a}">${c.a}</button><span>⇄</span><button data-kg-select="find:${c.b}">${c.b}</button></div><div class="kco-note">${esc(c.note)}</div></div>`).join('')}
      </div>
      <div class="divider"></div>
      <div class="card-head tight" style="margin-bottom:9px"><div><div class="eyebrow"><span class="idx">GAP</span> Evidence gaps</div><h2 class="card-title" style="margin-top:5px;font-size:14px">Where the graph is thin</h2></div></div>
      <div class="kg-gap-list">
        ${gaps.map((gp) => `<button class="kg-gap" data-kg-gap="${gp.classId}"><span class="kg-gap-dot" style="background:${gp.arch.color}"></span><span class="kg-gap-main"><b>${esc(gp.arch.short)}</b><em>${gp.tested} of ${gp.count} tested (${(gp.testPct * 100).toFixed(0)}%) · top potential ${gp.topPot.toFixed(0)}</em></span><span class="kg-gap-arrow">${L.icons.arrow}</span></button>`).join('')}
      </div>
      <div class="note" style="margin-top:10px">Gaps rank classes by top-quartile surrogate potential against experimental coverage. Clicking opens that class in the Universe.</div>`;
  }
})();
