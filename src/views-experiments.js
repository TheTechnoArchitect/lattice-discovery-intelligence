/* ============================================================
   LATTICE · View 06 — Experiment Optimizer
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;

  function initState() {
    if (!L.state.experiment) L.state.experiment = { weights: { eig: 40, cost: 25, value: 25, speed: 10 }, budget: 6.0, selected: new Set(), custom: [], auto: true, proposals: null, selectedHyp: null, filterHyp: false };
    if (!L.state.experiment.custom) L.state.experiment.custom = [];
  }
  function bitE(c) {
    const obsE = Math.max(7, c.energy * 0.045);
    const obsLog = 0.085;
    const rel = c.cycleSigma / Math.max(1, c.cycle);
    const be = 0.5 * Math.log2(1 + (c.energySigma * c.energySigma) / (obsE * obsE));
    const bc = 0.5 * Math.log2(1 + (rel * rel) / (obsLog * obsLog));
    return Math.max(0.35, L.round(be + bc, 2));
  }
  function buildProposals() {
    const ex = L.state.experiment;
    if (ex.proposals) return ex.proposals;
    const props = [];
    const used = new Set();
    const plays = L.discoveryPlays;
    plays.forEach((play) => {
      const hyp = L.baseHypotheses.find((h) => h.id === play.hypothesisId) || L.baseHypotheses.find((h) => h.classId === play.classId);
      ['explore', 'confirm'].forEach((mode) => {
        let arr = L.candidates.filter((c) => c.classId === play.classId && c.status !== 'Underperforming' && !used.has(c.id));
        if (mode === 'confirm') arr = arr.filter((c) => c.evidenceCount >= 2);
        if (!arr.length) arr = L.candidates.filter((c) => c.classId === play.classId && c.status !== 'Underperforming' && !used.has(c.id));
        if (!arr.length) arr = L.candidates.filter((c) => c.classId === play.classId && c.status !== 'Underperforming');
        const score = (c) => mode === 'explore'
          ? c.leadScore + c.energySigma * 0.18 - c.evidenceCount * 1.3 + (c.status === 'Predicted' ? 6 : 0)
          : c.leadScore + c.confidence * 0.13;
        const c = arr.slice().sort((a, b) => score(b) - score(a))[0];
        if (!c) return;
        used.add(c.id);
        const role = c.role;
        const costK = Math.round((hyp.testCostK * (mode === 'explore' ? 0.9 : 1.0)) / 5) * 5;
        const days = (hyp.testType || '').toLowerCase().includes('pouch') ? 42 : role === 'Electrolyte' ? 24 : role === 'Anode' ? 28 : 26;
        props.push({
          id: 'OPT-' + String(props.length + 1).padStart(2, '0'),
          candidateId: c.id, classId: c.classId, archColor: c.color, label: c.formula,
          hypothesisId: hyp ? hyp.id : null, hypothesisTitle: hyp ? hyp.title : '',
          type: hyp ? hyp.testType : 'Tiered validation',
          mode, costK, days,
          eig: bitE(c),
          pSuccess: L.round(L.clamp(0.4 + c.confidence / 300 + c.potential / 400, 0.35, 0.78), 2),
          strategicFit: L.clamp(c.leadScore * 1.12 + (c.status === 'Validated' ? 10 : 0), 25, 98),
          rationale: `${mode === 'explore' ? 'Exploratory' : 'Confirmatory'} run on ${c.id} (${c.formula}). ${c.evidenceCount} prior run${c.evidenceCount === 1 ? '' : 's'}; energy σ ±${Math.round(c.energySigma)} Wh/kg, cycle σ ±${Math.round(c.cycleSigma).toLocaleString()}. Tests ${hyp ? hyp.id + ': ' + hyp.title : 'class frontier'}.`,
        });
      });
    });
    // auto-synthesized hypotheses from Hypothesis Intelligence
    L.allHypotheses().filter((h) => h.auto).forEach((hyp) => {
      let arr = L.candidates.filter((c) => c.classId === hyp.classId && c.status !== 'Underperforming' && !used.has(c.id) && hyp.match(c));
      if (!arr.length) arr = L.candidates.filter((c) => c.classId === hyp.classId && c.status !== 'Underperforming' && !used.has(c.id));
      if (!arr.length) arr = L.candidates.filter((c) => c.classId === hyp.classId && c.status !== 'Underperforming');
      const c = arr.slice().sort((a, b) => (b.leadScore + b.energySigma * 0.18 - b.evidenceCount * 1.3 + (b.status === 'Predicted' ? 6 : 0)) - (a.leadScore + a.energySigma * 0.18 - a.evidenceCount * 1.3 + (a.status === 'Predicted' ? 6 : 0)))[0];
      if (!c) return;
      used.add(c.id);
      props.push({
        candidateId: c.id, classId: c.classId, archColor: c.color, label: c.formula,
        hypothesisId: hyp.id, hypothesisTitle: hyp.title, type: hyp.testType || 'Tiered validation', mode: 'explore',
        costK: Math.round(hyp.testCostK / 5) * 5, days: 26,
        eig: bitE(c), pSuccess: L.round(L.clamp(0.4 + c.confidence / 300 + c.potential / 400, 0.35, 0.78), 2),
        strategicFit: L.clamp(c.leadScore * 1.12 + 4, 25, 98),
        rationale: `Auto-synthesized hypothesis ${hyp.id} on ${c.id} (${c.formula}). ${c.evidenceCount} prior run${c.evidenceCount === 1 ? '' : 's'}; energy \u03c3 \u00b1${Math.round(c.energySigma)} Wh/kg. Tests ${hyp.id}: ${hyp.title}.`,
      });
    });
    (ex.custom || []).forEach((p) => props.push(Object.assign({}, p)));
    props.forEach((p, i) => { if (!p.id) p.id = 'OPT-' + String(i + 1).padStart(2, '0'); });
    ex.proposals = props;
    return props;
  }
  function scoreProposal(p, w) {
    const sum = w.eig + w.cost + w.value + w.speed || 1;
    const eigN = L.clamp((p.eig - 0.55) / 0.9, 0, 1);
    const costN = L.clamp((520 - p.costK) / (520 - 180), 0, 1);
    const valN = L.clamp(p.strategicFit / 100, 0, 1);
    const speedN = L.clamp((50 - p.days) / (50 - 18), 0, 1);
    p.score = L.round((w.eig * eigN + w.cost * costN + w.value * valN + w.speed * speedN) / sum * 100, 1);
    return p.score;
  }
  function visibleProps() {
    const ex = L.state.experiment;
    const all = buildProposals();
    if (ex.filterHyp && ex.selectedHyp) {
      const f = all.filter((p) => p.hypothesisId === ex.selectedHyp);
      if (f.length) return f;
    }
    return all;
  }
  function autoBuild() {
    const ex = L.state.experiment;
    const all = buildProposals();
    const w = ex.weights;
    all.forEach((p) => scoreProposal(p, w));
    const budgetU = Math.max(1, Math.round(ex.budget * 1000 / 10));
    const items = all.filter((p) => Math.round(p.costK / 10) <= budgetU);
    const n = items.length;
    const dp = Array.from({ length: n + 1 }, () => new Float64Array(budgetU + 1));
    for (let i = 1; i <= n; i++) {
      const it = items[i - 1]; const c = Math.round(it.costK / 10);
      const val = it.eig * (0.55 + 0.45 * it.score / 100) * 100;
      for (let u = 0; u <= budgetU; u++) {
        let best = dp[i - 1][u];
        if (u >= c) { const cand = dp[i - 1][u - c] + val; if (cand > best) best = cand; }
        dp[i][u] = best;
      }
    }
    const chosen = new Set();
    let u = budgetU;
    for (let i = n; i > 0; i--) {
      const it = items[i - 1]; const c = Math.round(it.costK / 10);
      if (u >= c && Math.abs(dp[i][u] - (dp[i - 1][u - c] + it.eig * (0.55 + 0.45 * it.score / 100) * 100)) < 1e-6) {
        chosen.add(it.id); u -= c;
      }
    }
    ex.selected = chosen;
    ex.auto = true;
    return chosen;
  }

  L.renderExperiments = function () {
    initState();
    const ex = L.state.experiment;
    const all = buildProposals();
    all.forEach((p) => scoreProposal(p, ex.weights));
    if (ex.auto) autoBuild();
    const w = ex.weights;
    const vis = visibleProps();
    const totalEig = all.reduce((s, p) => s + p.eig, 0);
    const totalCost = all.reduce((s, p) => s + p.costK, 0) / 1000;
    return `<div class="view opt-view">
      <div class="page-head">
        <div>
          <div class="eyebrow"><span class="idx">06</span> Experiment optimizer <span class="dim">/</span> Value of information</div>
          <h1 class="display" style="font-size:46px;margin-top:10px">Choose the experiment that <em>teaches the most.</em></h1>
          <p class="page-sub">Every proposed run is scored by expected information gain, cost, strategic value and speed. Build a portfolio under budget, or let the optimizer solve it for you.</p>
        </div>
        <div class="page-stats">
          <div><b>${all.length}</b><span>proposed runs</span></div>
          <div><b>${totalEig.toFixed(1)}</b><span>bits available</span></div>
          <div><b>$${totalCost.toFixed(1)}M</b><span>total cost</span></div>
        </div>
      </div>

      <div class="card opt-objective">
        <div class="oo-head">
          <div><div class="eyebrow amber"><span class="idx">OBJECTIVE</span> What does “best” mean?</div></div>
          <div class="flex gap-8 center wrap">
            <div class="opt-budget"><label for="optBudget">Portfolio budget</label><input id="optBudget" type="number" class="input" data-opt-budget-input value="${ex.budget.toFixed(1)}" min="0.5" max="15" step="0.5" aria-label="Portfolio budget in millions"><span>$M</span></div>
            <button class="btn btn-primary btn-sm" data-opt-auto="1">${L.icons.spark}<span>Auto-build optimal portfolio</span></button>
          </div>
        </div>
        <div class="oo-weights">
          ${optWeight('eig', 'Information gain', w.eig, 'Expected entropy reduction, bits')}
          ${optWeight('cost', 'Cost efficiency', w.cost, 'Information and value per dollar')}
          ${optWeight('value', 'Strategic value', w.value, 'Commercial fit and lead quality')}
          ${optWeight('speed', 'Speed', w.speed, 'Shorter time to a decision')}
        </div>
      </div>

      <div class="opt-grid">
        <section class="card pad" aria-label="Candidate experiments">
          <div class="card-head">
            <div><div class="eyebrow"><span class="idx">CANDIDATES</span> Ranked by your objective</div><h2 class="card-title" style="margin-top:5px">The next ${vis.length} experiments</h2></div>
            <span class="chip" id="optModeChip">${ex.auto ? 'Auto portfolio' : 'Manual selection'} · ${ex.selected.size} chosen</span>
          </div>
          <div id="optFocus"></div>
          <div class="opt-head-row">
            <span></span><span>#</span><span>Experiment · material · hypothesis</span><span class="oh-eig">EIG</span><span class="oh-cost">Cost</span><span class="oh-days">Days</span><span class="oh-fit">Fit</span><span class="oh-score">Score</span>
          </div>
          <div id="optList"></div>
          <div class="note" style="margin-top:12px">EIG = expected reduction in surrogate entropy for energy density and cycle life, in bits. Cost is fully loaded simulated experiment cost. Scores update instantly with your weights.</div>
        </section>

        <aside class="card pad opt-portfolio-card" aria-label="Portfolio builder">
          <div id="optPortfolio"></div>
        </aside>
      </div>
    </div>`;
  };

  function optWeight(key, label, val, hint) {
    return `<div class="opt-weight-row">
      <div class="ow-head"><span>${label}</span><b data-owval="${key}">${val}</b></div>
      <input type="range" min="0" max="60" step="5" value="${val}" data-opt-weight="${key}" style="--fill:${val / 60 * 100}%" aria-label="${label} weight">
      <div class="tiny dim">${hint}</div>
    </div>`;
  }

  L.initExperiments = function () {
    initState();
    const ex = L.state.experiment;
    const root = document.querySelector('.opt-view');
    if (!root) return;
    if (ex.auto) autoBuild();
    const listEl = document.getElementById('optList');
    const portEl = document.getElementById('optPortfolio');
    const focusEl = document.getElementById('optFocus');

    function renderFocus() {
      if (ex.filterHyp && ex.selectedHyp) {
        const h = L.allHypotheses().find((x) => x.id === ex.selectedHyp);
        focusEl.innerHTML = `<div class="opt-focus">${L.icons.target}<span>Focused on <b>${esc(ex.selectedHyp)}</b> · ${esc(h ? h.title : '')}</span><button class="btn btn-ghost btn-xs" data-opt-clear-hyp="1">Show all experiments</button></div>`;
      } else focusEl.innerHTML = '';
    }

    function renderList() {
      const modeChip = document.getElementById('optModeChip');
      if (modeChip) modeChip.textContent = `${ex.auto ? 'Auto portfolio' : 'Manual selection'} · ${ex.selected.size} chosen`;
      const vis = visibleProps().slice().sort((a, b) => b.score - a.score);
      const maxScore = Math.max(...vis.map((p) => p.score), 1);
      listEl.innerHTML = vis.map((p, i) => `
        <div class="opt-row ${ex.selected.has(p.id) ? 'selected' : ''}" data-opt-row="${esc(p.id)}" data-tip="${esc(p.rationale)}">
          <button class="opt-check ${ex.selected.has(p.id) ? 'on' : ''}" data-opt-toggle="${esc(p.id)}" aria-label="Select ${esc(p.id)}" aria-pressed="${ex.selected.has(p.id)}">${ex.selected.has(p.id) ? L.icons.check : ''}</button>
          <div class="opt-rank">${String(i + 1).padStart(2, '0')}</div>
          <div class="opt-main">
            <div class="flex center gap-6 wrap"><span class="cand-id">${esc(p.candidateId || p.id)}</span><span class="chip" style="padding:2px 6px">${p.mode === 'explore' ? 'EXPLORE' : p.candidateId ? 'CONFIRM' : 'VIRTUAL'}</span>${p.hypothesisId ? `<span class="opt-hyp">${esc(p.hypothesisId)}</span>` : ''}</div>
            <div class="opt-title">${esc(p.type)}</div>
            <div class="opt-meta">${p.virtual ? 'Virtual-lab design · ' + esc(p.label) : esc(p.label)} · ${esc(L.archById[p.classId].short)}${p.hypothesisId ? ' · ' + esc(p.hypothesisId) : ''}</div>
          </div>
          <div class="opt-metric oh-eig"><b>${p.eig.toFixed(2)}</b><span>bits</span></div>
          <div class="opt-metric oh-cost"><b>$${(p.costK / 1000).toFixed(2)}M</b><span>${p.costK}k</span></div>
          <div class="opt-metric oh-days"><b>${p.days}</b><span>days</span></div>
          <div class="opt-metric oh-fit"><b>${Math.round(p.strategicFit)}</b><span>/100</span></div>
          <div class="opt-score"><b>${p.score.toFixed(0)}</b><div class="meter thin"><span style="width:${L.clamp(p.score / maxScore * 100, 4, 100)}%;background:var(--mint)"></span></div></div>
        </div>`).join('');
    }

    function renderPortfolio() {
      const all = buildProposals();
      all.forEach((p) => scoreProposal(p, ex.weights));
      const chosen = all.filter((p) => ex.selected.has(p.id));
      const totalCost = chosen.reduce((s, p) => s + p.costK, 0) / 1000;
      const totalEig = chosen.reduce((s, p) => s + p.eig, 0);
      const maxDays = chosen.length ? Math.max(...chosen.map((p) => p.days)) : 0;
      const avgFit = chosen.length ? chosen.reduce((s, p) => s + p.strategicFit, 0) / chosen.length : 0;
      const budgetPct = L.clamp(totalCost / ex.budget * 100, 0, 100);
      const project = [], labels = [];
      let cc = 0, ce = 0;
      all.slice().sort((a, b) => (b.eig / b.costK) - (a.eig / a.costK)).forEach((p) => { cc += p.costK / 1000; ce += p.eig; project.push(ce); labels.push('$' + cc.toFixed(1)); });
      const chart = project.length > 1 ? L.charts.lineChart([{ name: 'Efficient frontier', color: '#6FD6F2', values: project, fill: true, dots: false, width: 2.2 }], { width: 350, height: 152, labels, yFmt: (v) => v.toFixed(1), legend: false, aria: 'Cumulative information gain versus cost' }) : '';

      portEl.innerHTML = `
        <div class="card-head tight">
          <div><div class="eyebrow"><span class="idx">PORTFOLIO</span> ${ex.auto ? 'Auto-optimized' : 'Manual build'}</div><h2 class="card-title" style="margin-top:5px">Best learning under budget</h2></div>
          <span class="chip ${ex.auto ? 'solid' : 'amber'}">${ex.auto ? 'OPTIMIZED' : 'MANUAL'}</span>
        </div>
        <div class="opt-p-stats">
          <div><b>${chosen.length}</b><span>experiments</span></div>
          <div><b>$${totalCost.toFixed(2)}M</b><span>of $${ex.budget.toFixed(1)}M</span></div>
          <div><b>${totalEig.toFixed(2)}</b><span>bits expected</span></div>
          <div><b>${maxDays || '—'}</b><span>days to readout</span></div>
        </div>
        <div class="opt-budget-bar"><div class="meter thick"><span style="width:${budgetPct}%;background:${budgetPct > 100 ? 'var(--coral)' : 'var(--mint)'}"></span></div><div class="flex between tiny dim" style="margin-top:5px"><span>Budget utilisation ${budgetPct.toFixed(0)}%</span><span>Avg strategic fit ${Math.round(avgFit)}/100</span></div></div>
        <div class="ds-title" style="margin-top:15px">SELECTED EXPERIMENTS</div>
        <div class="opt-sel-list">
          ${chosen.length ? chosen.map((p) => `<div class="opt-sel">
            <span class="legend-dot" style="background:${L.archById[p.classId].color}"></span>
            <span class="os-main"><b>${esc(p.candidateId || p.id)}</b><em>${esc(p.type)} · ${p.eig.toFixed(2)} bits</em></span>
            <span class="os-cost">$${(p.costK / 1000).toFixed(2)}M</span>
            <button class="os-remove" data-opt-toggle="${esc(p.id)}" aria-label="Remove ${esc(p.id)}">×</button>
          </div>`).join('') : `<div class="empty-state" style="padding:14px">No experiments selected. Use Auto-build or tick experiments in the list.</div>`}
        </div>
        <div class="ds-title" style="margin-top:15px">INFORMATION VS COST</div>
        ${chart || '<div class="empty-state">Add proposals to see the frontier.</div>'}
        <div class="tiny dim" style="margin-top:2px">Cumulative EIG (bits) along the efficiency ordering; x-axis is cumulative spend.</div>
        <div class="flex gap-8 wrap" style="margin-top:14px">
          <button class="btn btn-outline btn-sm grow" data-opt-auto="1">${L.icons.spark}<span>Auto-build</span></button>
          <button class="btn btn-primary btn-sm grow" data-opt-send="1">${L.icons.arrow}<span>Send to Discovery Center</span></button>
        </div>
        <div class="note" style="margin-top:9px">Sends real-candidate runs to the next autonomous cycle's authorization queue. Virtual-lab designs remain available here for portfolio comparison.</div>`;
    }

    function renderAll() { renderFocus(); renderList(); renderPortfolio(); }

    root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.optWeight) {
        const k = t.dataset.optWeight;
        ex.weights[k] = parseFloat(t.value);
        t.style.setProperty('--fill', (ex.weights[k] / 60 * 100) + '%');
        const v = root.querySelector(`[data-owval="${k}"]`); if (v) v.textContent = ex.weights[k];
        buildProposals().forEach((p) => scoreProposal(p, ex.weights));
        if (ex.auto) autoBuild();
        renderList(); renderPortfolio();
      } else if (t.id === 'optBudget' || ('optBudgetInput' in t.dataset)) {
        let v = parseFloat(t.value); if (Number.isNaN(v)) return;
        ex.budget = L.clamp(v, 0.5, 15);
        if (ex.auto) autoBuild();
        renderList(); renderPortfolio();
      }
    });

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-opt-toggle],[data-opt-auto],[data-opt-send],[data-opt-clear-hyp]');
      if (!t) return;
      if (t.dataset.optToggle) {
        const id = t.dataset.optToggle;
        if (ex.selected.has(id)) ex.selected.delete(id); else ex.selected.add(id);
        ex.auto = false;
        renderList(); renderPortfolio();
      } else if (t.dataset.optAuto) {
        autoBuild();
        renderList(); renderPortfolio();
        const chosen = buildProposals().filter((p) => ex.selected.has(p.id));
        L.toast(`Auto-built a <b>${chosen.length}-experiment</b> portfolio for <b>$${(chosen.reduce((s, p) => s + p.costK, 0) / 1000).toFixed(2)}M</b>, expected <b>${chosen.reduce((s, p) => s + p.eig, 0).toFixed(2)} bits</b>.`);
      } else if (t.dataset.optSend) {
        const chosen = buildProposals().filter((p) => ex.selected.has(p.id) && p.candidateId);
        if (!chosen.length) { L.toast('Select at least one real-candidate experiment to queue for the autonomous cycle.', 'amber'); return; }
        if (!L.state.discovery) L.state.discovery = { queue: [] };
        L.state.discovery.queue = chosen.map((p) => ({ id: p.id, candidateId: p.candidateId, classId: p.classId, hypothesisId: p.hypothesisId, type: p.type, costK: p.costK, days: p.days, eig: p.eig }));
        L.state.discovery.nextBest = null;
        L.state.discovery.lastRun = null;
        L.toast(`Queued <b>${chosen.length}</b> experiment${chosen.length > 1 ? 's' : ''} for autonomous authorization · <b>$${(chosen.reduce((s, p) => s + p.costK, 0) / 1000).toFixed(2)}M</b>.`, 'amber');
        L.go('discovery');
      } else if (t.dataset.optClearHyp) {
        ex.filterHyp = false; ex.selectedHyp = null;
        renderFocus(); renderList(); renderPortfolio();
      }
    });

    renderAll();
  };
})();
