/* ============================================================
   LATTICE · Discovery Command Center + Materials Universe
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;
  const { badge, classDot, statusDot, statusColor } = L.ui;

  /* ============================================================
     VIEW 01 · DISCOVERY COMMAND CENTER
     ============================================================ */
  L.renderCommand = function () {
    const s = L.computeStats();
    const topLead = s.leads[0];
    const topLeadComm = L.getCommercial(topLead, 'ev-premium');
    const ws = L.whitespace;
    const roleColors = { Cathode: '#9DF2C6', Anode: '#D7FF7A', Electrolyte: '#B5A2FF' };
    const roleSpend = { Cathode: 0, Anode: 0, Electrolyte: 0 };
    s.byClass.forEach((b) => { roleSpend[b.arch.role] += b.spendM; });
    const roleTotal = Object.values(roleSpend).reduce((a, b) => a + b, 0);
    const donutSegs = Object.keys(roleSpend).map((k) => ({ label: k, value: roleSpend[k], color: roleColors[k] }));
    const topClasses = s.byClass.slice().sort((a, b) => b.spendM - a.spendM).slice(0, 6);
    const maxClassSpend = Math.max(...topClasses.map((b) => b.spendM), 1);

    // historical throughput by quarter
    const qCount = new Array(12).fill(0);
    L.experiments.forEach((e) => {
      if (!e.id || e.id.startsWith('SIM')) return;
      const y = parseInt(e.date.slice(0, 4), 10), m = parseInt(e.date.slice(5, 7), 10);
      const qi = (y - 2024) * 4 + Math.floor((m - 1) / 3);
      if (qi >= 0 && qi < 12) qCount[qi]++;
    });
    let cum = 0; const cumExp = qCount.map((v) => (cum += v));
    const qLabels = ["Q1'24", "Q2'24", "Q3'24", "Q4'24", "Q1'25", "Q2'25", "Q3'25", "Q4'25", "Q1'26", "Q2'26", "Q3'26", "Q4'26"];
    const avgCostK = (s.spendM * 1000) / Math.max(1, s.experiments);

    const stages = [
      { name: 'Hypotheses in silico', count: s.total, color: 'var(--mint)' },
      { name: 'Experimentally probed', count: s.tested, color: 'var(--cyan)' },
      { name: 'Evidence-consistent', count: s.validated, color: 'var(--lime)' },
      { name: 'Priority leads', count: s.leads.length, color: 'var(--amber)' },
    ];
    const maxW = (n) => L.clamp(Math.pow(n / s.total, 0.34) * 100, 8, 100);

    const leadRows = s.leads.slice(0, 6).map((c, i) => `
      <div class="cand-row" data-candidate="${esc(c.id)}" tabindex="0" role="button" aria-label="Open ${esc(c.id)} profile">
        <div class="cand-rank">${String(i + 1).padStart(2, '0')}</div>
        ${L.ui.candidateLine(c, { hideBadge: true })}
        <div class="cand-metric"><div class="cm-val">${Math.round(c.energy)}</div><div class="cm-lab">Wh/kg</div></div>
        <div class="cand-metric cm-optional"><div class="cm-val">${Math.round(c.cycle).toLocaleString()}</div><div class="cm-lab">cycles</div></div>
        <div class="cand-metric cm-hide"><div class="cm-val">$${c.cost.toFixed(0)}</div><div class="cm-lab">/kWh</div></div>
        <div class="cand-score"><span class="cs-num">${c.leadScore.toFixed(0)}</span><div class="meter thin"><span style="width:${L.clamp(c.leadScore, 4, 100)}%;background:${L.ui.confTone(c.confidence)}"></span></div></div>
        <div>${badge(c.status)}</div>
      </div>`).join('');

    const conf = Math.round(s.confidence);
    const C = 2 * Math.PI * 46;

    return `<div class="view command-view">
      <div class="cmd-head">
        <div class="ch-left">
          <div class="eyebrow"><span class="idx">01</span> Discovery Command Center <span class="dim">/</span> Novalith Materials · FY26 Q4</div>
          <h1 class="display">The next battery breakthrough is <em>already in the data.</em></h1>
          <p class="ch-sub">Novalith's synthetic research universe spans <b>10,000 battery-material candidates</b>, <b>${L.fmt.int(s.experiments)} simulated experiments</b> and <b>150 fictional publications</b>. LATTICE turns that evidence into a ranked, testable, commercially grounded plan — and shows exactly where the evidence stops.</p>
        </div>
        <div class="cmd-head-actions">
          <button class="btn btn-outline" data-action="open-brief">${L.icons.doc}<span>Executive brief</span></button>
          <button class="btn btn-primary" data-action="go-discovery">${L.icons.loop}<span>Run a discovery cycle</span></button>
        </div>
      </div>

      <div class="bento">
        <section class="card hero-card span-8" aria-label="Discovery frontier summary">
          <div class="card-head tight">
            <div>
              <div class="eyebrow"><span class="idx">A</span> Discovery frontier · simulated environment</div>
              <h2 class="card-title" style="font-size:18px;margin-top:8px">${s.untestedPct.toFixed(1)}% of the candidate universe has never been tested.</h2>
            </div>
            <span class="chip amber"><span class="ldot"></span>All data synthetic</span>
          </div>
          <div class="hero-kpis">
            <div class="hero-kpi">
              <div class="kpi-label">Candidate universe</div>
              <div class="kpi-num">${L.fmt.int(s.total)}</div>
              <div class="kpi-sub">12 material classes · composition, structure, performance</div>
            </div>
            <div class="hero-kpi">
              <div class="kpi-label">Experimentally probed</div>
              <div class="kpi-num">${L.fmt.int(s.tested)}<small>of ${L.fmt.int(s.total)}</small></div>
              <div class="kpi-sub">${L.fmt.int(s.experiments)} simulated runs · 12 labs</div>
            </div>
            <div class="hero-kpi">
              <div class="kpi-label">Evidence-consistent</div>
              <div class="kpi-num">${L.fmt.int(s.validated)}</div>
              <div class="delta">${L.icons.arrowUp}${(100 * s.validated / Math.max(1, s.tested)).toFixed(0)}% of probed candidates</div>
            </div>
            <div class="hero-kpi">
              <div class="kpi-label">Experimental spend</div>
              <div class="kpi-num">$${s.spendM.toFixed(1)}<small>M</small></div>
              <div class="kpi-sub">${(100 * s.spendM / s.budgetM).toFixed(0)}% of $950M annual R&amp;D budget</div>
            </div>
          </div>
          <div class="funnel">
            <div class="funnel-title">
              <span class="ft-label">Evidence funnel · simulated discovery progression</span>
              <span class="tiny dim">Validation = consistent in ≥ 2 independent runs</span>
            </div>
            <div class="funnel-bars">
              ${stages.map((st) => `
                <div class="funnel-row">
                  <div class="funnel-name"><span class="fn-dot" style="background:${st.color}"></span>${st.name}</div>
                  <div class="funnel-track"><div class="funnel-fill" style="width:${maxW(st.count)}%"></div></div>
                  <div class="funnel-val">${L.fmt.int(st.count)}</div>
                </div>`).join('')}
            </div>
          </div>
        </section>

        <aside class="card signal-card span-4" aria-label="Executive signal">
          <div class="eyebrow"><span class="idx">B</span> Executive signal · 30-second read</div>
          <h2 class="signal-title">Three moves for the <em>next 90 days.</em></h2>
          <div class="signal-list">
            <div class="signal-item">
              <div class="signal-num">1</div>
              <div class="si-text"><b>Run an 8-cycle autonomous campaign on ${ws[0].arch.short}.</b><span>${ws[0].nCandidates} nearby high-potential candidates, mean evidence ${ws[0].evidenceRuns.toFixed(1)} runs. Pilot budget $4.5M.</span></div>
            </div>
            <div class="signal-item">
              <div class="signal-num">2</div>
              <div class="si-text"><b>De-risk ${topLead.id} before the next stage gate.</b><span>${Math.round(topLead.energy)} Wh/kg · ${Math.round(topLead.cycle).toLocaleString()} cycles · ${topLeadComm.passCount}/6 EV Premium specs · ${L.fmt.usdB(topLeadComm.npv50)} risk-adjusted NPV.</span></div>
            </div>
            <div class="signal-item">
              <div class="signal-num">3</div>
              <div class="si-text"><b>Close the ${ws[2].arch.short} evidence gap.</b><span>${esc(ws[2].detail)}.</span></div>
            </div>
          </div>
          <div class="signal-cta">
            <div class="value-strip">
              <div>
                <div class="vs-num">${L.fmt.usdB(s.top5Npv)}</div>
                <div class="tiny dim" style="margin-top:4px">Top 5 standalone options*</div>
              </div>
              <div class="vs-label">Risk-adjusted<br>NPV, EV Premium<br><span style="opacity:.6">illustrative</span></div>
            </div>
            <button class="btn btn-primary" style="width:100%;margin-top:11px" data-action="open-brief">${L.icons.doc}<span>Read the 30-second brief</span></button>
            <div class="tiny dim" style="margin-top:8px;line-height:1.45">*Sum of standalone 10-year DCF options, not additive; probability-weighted. Model assumptions in Commercial Viability.</div>
          </div>
        </aside>

        <section class="card pad span-7" aria-label="Priority candidates">
          <div class="card-head">
            <div>
              <div class="eyebrow"><span class="idx">C</span> Priority candidates</div>
              <h2 class="card-title" style="margin-top:5px">Where the evidence and the upside line up</h2>
              <p class="card-sub">Ranked by discovery potential, experimental confidence and a validation bonus. Every candidate remains hypothetical.</p>
            </div>
            <button class="btn btn-ghost btn-sm" data-action="go-universe">Explore all ${L.fmt.int(s.total)} ${L.icons.arrow}</button>
          </div>
          <div class="cand-head-row">
            <span>#</span><span>Material · class · design</span><span>Energy</span><span class="cm-optional">Cycle life</span><span class="cm-hide">Cost</span><span>Score</span><span>Evidence</span>
          </div>
          <div class="cand-list">${leadRows}</div>
          <div class="note" style="margin-top:12px">Score = discovery potential × evidence confidence + validation bonus. Potential weights: energy 40%, cycle life 16%, cost 14%, sustainability 11%, fast charge 10%, manufacturability 5%, safety 4%.</div>
        </section>

        <section class="card pad span-5" aria-label="Experimental portfolio">
          <div class="card-head">
            <div>
              <div class="eyebrow"><span class="idx">D</span> Experimental portfolio</div>
              <h2 class="card-title" style="margin-top:5px">${L.fmt.usdM(s.spendM)} spent across 12 classes</h2>
            </div>
            <span class="chip">${L.fmt.int(s.experiments)} runs</span>
          </div>
          <div class="portfolio-summary">
            ${L.charts.donut(donutSegs, { size: 148, stroke: 15, centerTop: '$' + Math.round(roleTotal) + 'M', centerSub: 'simulated spend', aria: 'Spend by material role' })}
            <div class="ps-legend">
              ${Object.keys(roleSpend).map((k) => `<div class="ps-item"><span class="legend-dot" style="background:${roleColors[k]}"></span>${k}<b>$${roleSpend[k].toFixed(0)}M · ${Math.round(100 * roleSpend[k] / roleTotal)}%</b></div>`).join('')}
              <div class="note" style="margin-top:4px">Fully loaded simulated cost per run: <b>$${(avgCostK / 1000).toFixed(2)}M</b>.</div>
            </div>
          </div>
          <div class="divider"></div>
          <div class="section-head" style="margin-bottom:5px"><div class="sh-title">Spend by material class</div><div class="tiny dim">Click to filter universe</div></div>
          <div class="class-spend">
            ${topClasses.map((b) => `
              <div class="cs-row" data-class-filter="${esc(b.arch.id)}" role="button" tabindex="0">
                <div class="cs-name"><span class="cs-dot" style="background:${b.arch.color}"></span>${esc(b.arch.short)}</div>
                <div class="cs-track"><div class="cs-fill" style="width:${L.clamp(b.spendM / maxClassSpend * 100, 3, 100)}%;background:${b.arch.color}"></div></div>
                <div class="cs-val">$${b.spendM.toFixed(0)}M</div>
              </div>`).join('')}
          </div>
        </section>

        <section class="card pad span-5" aria-label="Unexplored regions">
          <div class="card-head">
            <div>
              <div class="eyebrow amber"><span class="idx">E</span> Unexplored high-potential regions</div>
              <h2 class="card-title" style="margin-top:5px">The whitespace is computable</h2>
              <p class="card-sub">Kernel-smoothed across the 3-D property manifold: high predicted potential, thin experimental evidence.</p>
            </div>
            <span class="chip amber">${ws.length} regions</span>
          </div>
          <div class="whitespace-list">
            ${ws.map((z) => `
              <div class="ws-item" data-zone="${esc(z.id)}" role="button" tabindex="0" aria-label="Explore ${esc(z.title)}">
                <div class="ws-ring"></div>
                <div class="ws-main">
                  <div class="ws-title">${esc(z.title)}</div>
                  <div class="ws-sub">${z.nCandidates} candidates nearby · mean evidence ${z.evidenceRuns.toFixed(1)} runs · confidence ${Math.round(z.confidence)}%</div>
                </div>
                <div class="ws-pot" title="Mean surrogate potential">${Math.round(z.meanPot)}</div>
              </div>`).join('')}
          </div>
          <div class="note" style="margin-top:12px">Region score blends surrogate potential, novelty, local evidence density and confidence. Click a region to open it in the 3-D universe.</div>
        </section>

        <section class="card pad span-4" aria-label="Research throughput">
          <div class="card-head tight">
            <div>
              <div class="eyebrow"><span class="idx">F</span> Research throughput</div>
              <h2 class="card-title" style="margin-top:5px">2.5 years of simulated history</h2>
            </div>
          </div>
          ${L.charts.lineChart([{ name: 'Cumulative experiments', color: '#9DF2C6', values: cumExp, fill: true, dots: false, width: 2.3 }], {
            width: 390, height: 178, labels: qLabels, yFmt: (v) => L.fmt.compact(v), legend: false, aria: 'Cumulative simulated experiments by quarter',
          })}
          <div class="kpi-strip-3">
            <div class="ks3"><div class="ks-val">${Math.round(avgCostK)}<small style="font-family:var(--sans);font-size:12px;color:var(--muted)">k</small></div><div class="ks-lab">Avg cost / run</div></div>
            <div class="ks3"><div class="ks-val">${(100 * s.validated / Math.max(1, s.tested)).toFixed(0)}%</div><div class="ks-lab">Validated / probed</div></div>
            <div class="ks3"><div class="ks-val">${s.pubs}</div><div class="ks-lab">Fictional papers</div></div>
          </div>
          <div class="note" style="margin-top:10px">Quarterly cadence from the synthetic historical program. Autonomous cycles add simulated experiments to the current ledger.</div>
        </section>

        <section class="card pad span-3" aria-label="Scientific confidence">
          <div class="card-head tight">
            <div>
              <div class="eyebrow"><span class="idx">G</span> Scientific confidence</div>
              <h2 class="card-title" style="margin-top:5px">Evidence, not vibes</h2>
            </div>
          </div>
          <div class="conf-ring-wrap">
            <div class="conf-ring">
              <svg viewBox="0 0 112 112" aria-hidden="true">
                <circle cx="56" cy="56" r="46" fill="none" stroke="rgba(157,242,198,.1)" stroke-width="7"/>
                <circle cx="56" cy="56" r="46" fill="none" stroke="url(#confGrad)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - conf / 100)).toFixed(2)}"/>
                <defs><linearGradient id="confGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6FD6F2"/><stop offset="1" stop-color="#D7FF7A"/></linearGradient></defs>
              </svg>
              <div class="cr-num"><b>${conf}</b><span>/ 100</span></div>
            </div>
            <div class="conf-legend">
              <div class="conf-leg"><span class="legend-dot" style="background:#9DF2C6"></span>Validated<b>${L.fmt.int(s.validated)}</b></div>
              <div class="conf-leg"><span class="legend-dot" style="background:#FF8E7A"></span>Contested<b>${L.fmt.int(s.contested)}</b></div>
              <div class="conf-leg"><span class="legend-dot" style="background:#6FD6F2"></span>Screened<b>${L.fmt.int(s.screened)}</b></div>
              <div class="conf-leg"><span class="legend-dot" style="background:#A06A64"></span>Underperforming<b>${L.fmt.int(s.under)}</b></div>
              <div class="conf-leg"><span class="legend-dot" style="background:#5E8E83"></span>Model only<b>${L.fmt.int(s.predicted)}</b></div>
            </div>
          </div>
          <div class="note" style="margin-top:14px">Portfolio confidence is evidence-weighted across the top 24 leads. Contested and underperforming candidates remain visible; they are never silently removed.</div>
        </section>
      </div>
    </div>`;
  };

  /* ============================================================
     VIEW 02 · MATERIALS UNIVERSE (signature 3D experience)
     ============================================================ */
  const FILTER_DEFAULTS = { energyMin: 150, cycleMin: 220, costMax: 146, sustainMin: 20, chargeMax: 58 };

  L.renderUniverse = function () {
    const st = L.state;
    if (!st.filters) st.filters = { classes: new Set(L.archetypes.map((a) => a.id)), ...FILTER_DEFAULTS, onlyValidated: false, query: '' };
    if (!st.uni) st.uni = { mode: 'universe', color: 'class', showPareto: true, showWhitespace: true, showLabels: true, autoRotate: true, sizeMode: 'potential', selectedId: st.selectedId || null };
    const uni = st.uni;
    return `<div class="universe-wrap" id="universeWrap">
      <canvas id="uniCanvas" class="uni-canvas" aria-label="Interactive 3D map of 10,000 hypothetical battery materials"></canvas>
      <div id="uniLabels" class="uni-labels" aria-hidden="true"></div>
      <div id="uniZones" class="uni-zones"></div>
      <div id="uniAxisLabels" class="uni-axis-labels" aria-hidden="true"></div>
      <div id="uniSelRing" class="sel-ring" aria-hidden="true"></div>

      <div class="uni-top glass">
        <div class="seg" id="uniModeSeg" role="tablist" aria-label="Visualization mode">
          <button class="${uni.mode === 'universe' ? 'active' : ''}" data-uni-mode="universe" role="tab">Materials universe</button>
          <button class="${uni.mode === 'property' ? 'active' : ''}" data-uni-mode="property" role="tab">Property axes</button>
        </div>
        <div class="seg" id="uniColorSeg" aria-label="Color mode">
          <button class="${uni.color === 'class' ? 'active' : ''}" data-uni-color="class">Class</button>
          <button class="${uni.color === 'potential' ? 'active' : ''}" data-uni-color="potential">Potential</button>
          <button class="${uni.color === 'status' ? 'active' : ''}" data-uni-color="status">Evidence</button>
        </div>
        <button class="pill" id="uniResetView" data-action="uni-reset-view" title="Reset camera">${L.icons.reset}<span>Reset view</span></button>
      </div>

      <aside class="uni-left glass" id="uniControls" aria-label="Universe filters">
        <div class="uni-panel-head">
          <div>
            <div class="eyebrow"><span class="idx">02</span> Materials universe</div>
            <div class="uni-shown"><b id="uniCount">10,000</b> of 10,000 shown</div>
          </div>
          <button class="btn btn-ghost btn-xs" id="uniCollapse" title="Collapse filters">${L.icons.filter}</button>
        </div>
        <div class="uni-panel-body">
          <div class="input-group">
            ${L.icons.search}
            <input class="input" id="uniSearch" type="search" placeholder="Find ID or formula…" autocomplete="off" spellcheck="false" aria-label="Search candidates">
          </div>
          <div class="uni-section-label">Material class</div>
          <div class="class-grid" id="uniClasses">
            ${L.archetypes.map((a) => {
              const on = st.filters.classes.has(a.id);
              return `<button class="class-chip ${on ? 'on' : ''}" data-class-toggle="${a.id}" style="--cc:${a.color}" aria-pressed="${on}">
                <span class="cc-dot" style="background:${a.color}"></span><span class="cc-name">${esc(a.short)}</span>
              </button>`;
            }).join('')}
          </div>
          <div class="uni-section-label">Performance envelope</div>
          <div class="uni-sliders">
            ${uniSlider('energyMin', 'Energy density ≥', st.filters.energyMin, 150, 510, 'Wh/kg', (v) => Math.round(v))}
            ${uniSlider('cycleMin', 'Cycle life ≥', st.filters.cycleMin, 220, 4500, 'cycles', (v) => Math.round(v).toLocaleString())}
            ${uniSlider('chargeMax', '10–80% charge ≤', st.filters.chargeMax, 11, 58, 'min', (v) => Number(v).toFixed(0))}
            ${uniSlider('costMax', 'Pack cost ≤', st.filters.costMax, 48, 146, '$/kWh', (v) => Math.round(v))}
            ${uniSlider('sustainMin', 'Sustainability ≥', st.filters.sustainMin, 20, 90, '/100', (v) => Math.round(v))}
          </div>
          <div class="uni-section-label">Perception layer</div>
          <div class="uni-toggles">
            ${uniToggle('onlyValidated', 'Validated only', st.filters.onlyValidated)}
            ${uniToggle('showPareto', 'Pareto frontier', uni.showPareto)}
            ${uniToggle('showWhitespace', 'Unexplored regions', uni.showWhitespace)}
            ${uniToggle('showLabels', 'Cluster labels', uni.showLabels)}
            ${uniToggle('sizeUncertainty', 'Size by uncertainty', uni.sizeMode === 'uncertainty')}
            ${uniToggle('autoRotate', 'Auto-rotate', uni.autoRotate)}
          </div>
          <button class="btn btn-ghost btn-sm" id="uniClear" style="width:100%;margin-top:10px">${L.icons.reset}<span>Reset all filters</span></button>
        </div>
      </aside>

      <aside class="uni-right glass" id="uniInspector" aria-live="polite"></aside>

      <div class="uni-bottom glass">
        <div class="uni-hint">${L.icons.cube}<span>Drag to rotate · Scroll to zoom · Click a point to inspect · Double-click to reset</span></div>
        <div class="uni-legend" id="uniLegend"></div>
      </div>
      <div class="uni-hover" id="uniHover"></div>
    </div>`;
  };

  function uniSlider(key, label, value, min, max, unit, fmt) {
    const pct = ((value - min) / (max - min)) * 100;
    return `<div class="slider-row uni-slider">
      <div class="sl-label">${label}</div><div class="sl-val"><span data-val="${key}">${fmt(value)}</span> <span class="unit">${unit}</span></div>
      <input type="range" min="${min}" max="${max}" step="1" value="${value}" data-uni-filter="${key}" style="--fill:${pct}%" aria-label="${label}">
    </div>`;
  }
  function uniToggle(key, label, on) {
    return `<div class="toggle-row"><span>${label}</span><button class="switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-uni-toggle="${key}" aria-label="${label}"></button></div>`;
  }

  L.initUniverse = function () {
    const st = L.state, uni = st.uni, f = st.filters;
    const wrap = document.getElementById('universeWrap');
    const canvas = document.getElementById('uniCanvas');
    const inspector = document.getElementById('uniInspector');
    const labelsEl = document.getElementById('uniLabels');
    const zonesEl = document.getElementById('uniZones');
    const axisEl = document.getElementById('uniAxisLabels');
    const selRing = document.getElementById('uniSelRing');
    const countEl = document.getElementById('uniCount');
    const legendEl = document.getElementById('uniLegend');
    if (!canvas || !wrap) return;

    if (!L.paretoIds) L.computePareto();
    let structure = null;
    let shownCount = 0;
    const shownByClass = {};
    const archCenters = {};
    L.archetypes.forEach((a) => { archCenters[a.id] = a.cluster; });

    // overlays: cluster labels
    labelsEl.innerHTML = L.archetypes.map((a) => `<div class="cluster-label" data-cl="${a.id}" style="--cc:${a.color}"><span class="cl-dot"></span><span>${esc(a.short)}</span></div>`).join('');
    // axis labels
    axisEl.innerHTML = `<div class="axis-label axis-x" data-axis="x">Energy density →</div><div class="axis-label axis-y" data-axis="y">Cycle life →</div><div class="axis-label axis-z" data-axis="z">Cost efficiency &amp; sustainability →</div>`;
    // zone markers
    zonesEl.innerHTML = L.whitespace.map((z) => `<button class="zone-anchor" data-zone-marker="${z.id}" title="${esc(z.title)}">
      <span class="za-ring"></span><span class="za-tag"><b>${z.id}</b> ${esc(z.arch.short)} · ${Math.round(z.meanPot)}</span></button>`).join('');

    const renderer = new L.UniverseRenderer(canvas, L.candidates, {
      mode: uni.mode, colorMode: uni.color, autoRotate: uni.autoRotate,
      onCamera: updateOverlays,
      onHover: (c, i) => {
        const dt = document.getElementById('uniHover');
        if (!c) { dt.classList.remove('show'); L.hideTooltip(); return; }
        dt.innerHTML = `<div class="uh-top"><span class="uh-id">${esc(c.id)}</span>${badge(c.status)}</div><div class="uh-form">${esc(c.formula)}</div><div class="uh-meta">${esc(c.shortClass)} · ${esc(c.descriptor)}</div><div class="uh-grid"><span>Energy <b>${Math.round(c.energy)} ± ${Math.round(c.energySigma)} Wh/kg</b></span><span>Cycle life <b>${Math.round(c.cycle).toLocaleString()} cycles</b></span><span>Pack cost <b>$${c.cost.toFixed(0)}/kWh</b></span><span>Confidence <b>${c.confidence}/100</b></span></div><div class="uh-hint">Click to inspect</div>`;
        dt.classList.add('show');
        const rect = wrap.getBoundingClientRect();
        const x = L.state._uniPointer ? L.state._uniPointer.x : 0, y = L.state._uniPointer ? L.state._uniPointer.y : 0;
        const tw = 288, th = 166;
        dt.style.left = L.clamp(x + 16, 12, rect.width - tw - 12) + 'px';
        dt.style.top = L.clamp(y + 14, 70, rect.height - th - 78) + 'px';
      },
      onSelect: (c) => selectUni(c ? c.id : null, true),
    });
    wrap.addEventListener('pointermove', (e) => { const r = wrap.getBoundingClientRect(); L.state._uniPointer = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    renderer.setSelected(uni.selectedId);
    L._uniRenderer = renderer;
    L._uniWrap = wrap;

    if (!L.paretoIds) L.computePareto();

    function updateLegend() {
      if (uni.color === 'class') {
        legendEl.innerHTML = `<span><i class="lg-ring validated"></i>Validated</span><span><i class="lg-ring pareto"></i>Pareto-optimal</span><span><i class="lg-dot predicted"></i>Predicted</span>`;
      } else if (uni.color === 'potential') {
        legendEl.innerHTML = `<span class="lg-scale"><i style="background:#2E6B63"></i><i style="background:#57BD9A"></i><i style="background:#B8F08C"></i><i style="background:#F4C56A"></i></span><span>Potential low → high</span><span><i class="lg-ring validated"></i>Validated</span>`;
      } else if (uni.color === 'status') {
        legendEl.innerHTML = `<span><i class="lg-dot" style="background:#9DF2C6"></i>Validated</span><span><i class="lg-dot" style="background:#6FD6F2"></i>Screened</span><span><i class="lg-dot" style="background:#FF8E7A"></i>Contested</span><span><i class="lg-dot" style="background:#5E8E83"></i>Model only</span>`;
      } else {
        legendEl.innerHTML = `<span><i class="lg-ring validated"></i>Validated</span><span><i class="lg-ring pareto"></i>Pareto-optimal</span>`;
      }
    }
    updateLegend();

    function updateFlags() {
      const flags = new Uint8Array(L.candidates.length);
      for (let i = 0; i < L.candidates.length; i++) {
        const c = L.candidates[i];
        let v = 0;
        if (c.status === 'Validated') v |= 1;
        if (uni.showPareto && L.paretoIds.has(c.id)) v |= 2;
        flags[i] = v;
      }
      renderer.setPareto(flags);
    }

    function applyFilters() {
      const q = (f.query || '').trim().toLowerCase();
      let count = 0; L.archetypes.forEach((a) => { shownByClass[a.id] = 0; });
      const pred = (c) => {
        if (!f.classes.has(c.classId)) return false;
        if (c.energy < f.energyMin || c.cycle < f.cycleMin || c.chargeMin > f.chargeMax || c.cost > f.costMax || c.sustainability < f.sustainMin) return false;
        if (f.onlyValidated && c.status !== 'Validated') return false;
        if (q && !(c.id.toLowerCase().includes(q) || c.formula.toLowerCase().includes(q) || c.shortClass.toLowerCase().includes(q))) return false;
        return true;
      };
      shownCount = renderer.setVisible((c) => { const ok = pred(c); if (ok) shownByClass[c.classId]++; return ok; });
      countEl.textContent = shownCount.toLocaleString();
      document.querySelectorAll('#uniLabels .cluster-label').forEach((el) => { el.classList.toggle('off', !shownByClass[el.dataset.cl]); });
      if (!uni.selectedId) renderInspector(null);
    }

    function updateOverlays(r) {
      if (!r) return;
      const showLabels = uni.showLabels && uni.mode === 'universe';
      const nodes = labelsEl.children;
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i]; const cid = el.dataset.cl; const p = r.projectWorld(archCenters[cid]);
        if (!p || !showLabels || el.classList.contains('off')) { el.style.opacity = 0; continue; }
        el.style.opacity = shownByClass[cid] ? '0.9' : '0';
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
      }
      if (axisEl) axisEl.classList.toggle('show', uni.mode === 'property');
      if (uni.mode === 'property' && uni.showLabels) {
        const ends = { x: [2.05, -1.9, -1.9], y: [-1.9, 2.05, -1.9], z: [-1.9, -1.9, 2.05] };
        axisEl.querySelectorAll('.axis-label').forEach((el) => {
          const p = r.projectWorld(ends[el.dataset.axis]);
          if (p) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
        });
      }
      // zones only in universe mode
      const zEls = zonesEl.children;
      for (let i = 0; i < zEls.length; i++) {
        const el = zEls[i]; const z = L.whitespace.find((x) => x.id === el.dataset.zoneMarker);
        const p = r.projectWorld(z.pos);
        const show = uni.showWhitespace && uni.mode === 'universe' && p;
        el.style.display = show ? 'flex' : 'none';
        if (show) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
      }
      // selection ring
      if (uni.selectedId) {
        const c = L.candidateById.get(uni.selectedId);
        const pos = uni.mode === 'property' ? c.p3 : c.u;
        const p = r.projectWorld(pos);
        if (p) { selRing.style.display = 'block'; selRing.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`; }
        else selRing.style.display = 'none';
      } else selRing.style.display = 'none';
    }

    function renderInspector(c) {
      if (structure) { L.unmountStructure(document.getElementById('uniStruct')); structure = null; }
      if (!c) {
        const visibleList = L.candidates.filter((x) => f.classes.has(x.classId));
        const visValidated = visibleList.filter((x) => x.status === 'Validated').length;
        const ws = L.whitespace[0];
        inspector.innerHTML = `<div class="uni-insp-overview">
          <div class="eyebrow"><span class="idx">INSPECT</span> ${shownCount.toLocaleString()} candidates in view</div>
          <h3 class="uni-insp-title">A map of what you <em>know</em> — and what you don't.</h3>
          <p class="uni-insp-copy">Each point is a hypothetical material. Position reflects composition, structure and predicted performance; colour encodes class, potential or evidence strength. Rings distinguish validated candidates from predictions.</p>
          <div class="uni-ov-stats">
            <div><b>${shownCount.toLocaleString()}</b><span>shown</span></div>
            <div><b>${visValidated.toLocaleString()}</b><span>validated</span></div>
            <div><b>${L.pareto.filter((x) => f.classes.has(x.classId)).length}</b><span>Pareto-optimal</span></div>
          </div>
          <div class="uni-legend-block">
            <div class="legend-line"><i class="lg-ring validated"></i><span><b>Validated</b> — simulated measurement consistent with prediction in ≥ 2 runs</span></div>
            <div class="legend-line"><i class="lg-ring pareto"></i><span><b>Pareto-optimal</b> — non-dominated on energy, cycle life, charge, cost &amp; sustainability</span></div>
            <div class="legend-line"><i class="lg-dot predicted"></i><span><b>Predicted</b> — surrogate output only; no experimental evidence yet</span></div>
            <div class="legend-line"><i class="lg-zone"></i><span><b>Unexplored region</b> — high predicted potential, low nearby evidence</span></div>
          </div>
          <div class="callout amber" style="margin-top:14px"><b>${ws.id} · ${esc(ws.title)}</b><br>${esc(ws.detail)}. <button class="link-btn" data-zone="${ws.id}">Explore region →</button></div>
          <div class="note" style="margin-top:12px">Click any point for its evidence profile. Use the filters to narrow 10,000 candidates to a testable set. All data are synthetic.</div>
        </div>`;
        return;
      }
      const comm = L.getCommercial(c, 'ev-premium');
      const priorPct = L.clamp(c.priorEnergy / 560 * 100, 0, 100);
      const postPct = L.clamp(c.energy / 560 * 100, 0, 100);
      inspector.innerHTML = `<div class="uni-insp-card">
        <div class="uni-insp-head">
          <div style="min-width:0">
            <div class="eyebrow" style="color:${c.color}"><span class="ldot" style="width:5px;height:5px;border-radius:50%;background:${c.color};display:inline-block"></span>${esc(c.shortClass)} · ${esc(c.role)}</div>
            <div class="uni-insp-id">${esc(c.id)}</div>
            <div class="uni-insp-formula">${esc(c.formula)}</div>
            <div class="uni-insp-desc">${esc(c.descriptor)}</div>
          </div>
          <button class="close-btn" data-action="uni-close-insp" title="Close inspector">${L.icons.close}</button>
        </div>
        <div class="flex gap-6 wrap" style="margin-top:10px">${badge(c.status)}<span class="chip">${c.obs.length ? c.obs.length + ' simulated runs' : 'No experimental evidence'}</span><span class="chip">${esc(c.structureType)}</span></div>
        <div class="uni-struct-wrap">
          <canvas id="uniStruct" class="uni-struct" aria-label="Illustrative structure of ${esc(c.formula)}"></canvas>
          <div class="struct-caption">Illustrative structure · drag to rotate</div>
        </div>
        <div class="uni-metrics">
          <div><span>Energy density</span><b>${Math.round(c.energy)} <small>± ${Math.round(c.energySigma)}</small></b><em>Wh/kg · posterior</em></div>
          <div><span>Cycle life</span><b>${Math.round(c.cycle).toLocaleString()} <small>± ${Math.round(c.cycleSigma)}</small></b><em>cycles to 80% SOH</em></div>
          <div><span>10–80% charge</span><b>${c.chargeMin.toFixed(1)}</b><em>minutes · pack level</em></div>
          <div><span>Projected pack cost</span><b>$${c.cost.toFixed(1)}</b><em>per kWh at scale</em></div>
        </div>
        <div class="uni-conf-row">
          <div class="flex between center"><span class="kpi-label">Evidence confidence</span><b class="mono" style="font-size:11px">${c.confidence} / 100</b></div>
          <div class="meter" style="margin-top:6px"><span style="width:${c.confidence}%;background:${L.ui.confTone(c.confidence)}"></span></div>
        </div>
        <div class="uni-prior">
          <div class="flex between center"><span class="kpi-label">Prior → posterior energy</span><span class="tiny dim">${c.priorEnergy.toFixed(0)} → ${c.energy.toFixed(0)} Wh/kg</span></div>
          <div class="prior-track">
            <span class="prior-zone" style="left:${L.clamp((c.priorEnergy - c.priorSigmaE) / 560 * 100, 0, 100)}%;width:${L.clamp(2 * c.priorSigmaE / 560 * 100, 2, 100)}%"></span>
            <span class="prior-zone post" style="left:${L.clamp((c.energy - c.energySigma) / 560 * 100, 0, 100)}%;width:${L.clamp(2 * c.energySigma / 560 * 100, 2, 100)}%"></span>
            <span class="prior-pin" style="left:${postPct}%"></span>
          </div>
          <div class="tiny dim" style="margin-top:5px">Bands show ±1σ. Experiments shrink uncertainty; they do not always move the mean.</div>
        </div>
        <div class="uni-comm-row">
          <div><span class="kpi-label">EV Premium fit</span><b>${comm.passCount} / ${comm.reqCount} specs</b></div>
          <div><span class="kpi-label">Risk-adjusted NPV</span><b>${L.fmt.usdB(comm.npv50)}</b></div>
        </div>
        <div class="flex gap-8" style="margin-top:14px">
          <button class="btn btn-primary btn-sm grow" data-candidate="${esc(c.id)}">Full profile ${L.icons.arrow}</button>
          <button class="btn btn-outline btn-sm" data-action="uni-open-lab">${L.icons.flask}<span>Lab</span></button>
        </div>
        <div class="note" style="margin-top:10px">NPV is illustrative, risk-adjusted and standalone. ${c.status === 'Predicted' ? 'This candidate has no experimental evidence yet.' : 'Posterior combines the surrogate prior with simulated observations.'}</div>
      </div>`;
      const cv = document.getElementById('uniStruct');
      if (cv) structure = L.mountStructure(cv, c, { scale: 0.43, auto: true });
    }

    function selectUni(id, fromCanvas) {
      uni.selectedId = id || null;
      st.selectedId = id || null;
      renderer.setSelected(id || null);
      renderInspector(id ? L.candidateById.get(id) : null);
      const c = id ? L.candidateById.get(id) : null;
      if (c && uni.mode === 'property') {
        // no automatic camera move
      }
    }

    function resetFiltersUI() {
      f.classes = new Set(L.archetypes.map((a) => a.id));
      Object.assign(f, FILTER_DEFAULTS);
      f.onlyValidated = false; f.query = '';
      const search = document.getElementById('uniSearch'); if (search) search.value = '';
      document.querySelectorAll('[data-class-toggle]').forEach((el) => { const on = true; el.classList.toggle('on', on); el.setAttribute('aria-pressed', 'true'); });
      document.querySelectorAll('[data-uni-filter]').forEach((inp) => {
        const key = inp.dataset.uniFilter; inp.value = f[key];
        const pct = ((f[key] - inp.min) / (inp.max - inp.min)) * 100; inp.style.setProperty('--fill', pct + '%');
        const v = document.querySelector(`[data-val="${key}"]`); if (v) v.textContent = formatFilterValue(key, f[key]);
      });
      document.querySelector('[data-uni-toggle="onlyValidated"]').classList.remove('on');
      applyFilters();
    }
    function formatFilterValue(key, v) {
      if (key === 'cycleMin') return Math.round(v).toLocaleString();
      if (key === 'chargeMax') return Number(v).toFixed(0);
      if (key === 'costMax') return Math.round(v);
      if (key === 'sustainMin') return Math.round(v);
      return Math.round(v);
    }
    function syncFilterUI() {
      document.querySelectorAll('[data-uni-filter]').forEach((inp) => {
        const key = inp.dataset.uniFilter; const val = f[key];
        inp.value = val; inp.style.setProperty('--fill', ((val - inp.min) / (inp.max - inp.min) * 100).toFixed(1) + '%');
        const v = document.querySelector(`[data-val="${key}"]`); if (v) v.textContent = formatFilterValue(key, val);
      });
    }

    // event delegation
    const onClick = (e) => {
      const t = e.target.closest('[data-uni-mode],[data-uni-color],[data-class-toggle],[data-uni-toggle],[data-zone-marker],[data-zone],[data-action]');
      if (!t) return;
      if (t.dataset.uniMode) {
        uni.mode = t.dataset.uniMode;
        document.querySelectorAll('[data-uni-mode]').forEach((b) => b.classList.toggle('active', b === t));
        renderer.setMode(uni.mode);
        updateOverlays(renderer);
        return;
      }
      if (t.dataset.uniColor) {
        uni.color = t.dataset.uniColor;
        document.querySelectorAll('[data-uni-color]').forEach((b) => b.classList.toggle('active', b === t));
        renderer.setColorMode(uni.color); updateLegend();
        return;
      }
      if (t.dataset.classToggle) {
        const id = t.dataset.classToggle;
        if (f.classes.has(id)) f.classes.delete(id); else f.classes.add(id);
        t.classList.toggle('on', f.classes.has(id)); t.setAttribute('aria-pressed', f.classes.has(id));
        applyFilters(); return;
      }
      if (t.dataset.uniToggle) {
        const key = t.dataset.uniToggle;
        if (key === 'showPareto') { uni.showPareto = !uni.showPareto; t.classList.toggle('on', uni.showPareto); updateFlags(); }
        else if (key === 'showWhitespace') { uni.showWhitespace = !uni.showWhitespace; t.classList.toggle('on', uni.showWhitespace); updateOverlays(renderer); }
        else if (key === 'showLabels') { uni.showLabels = !uni.showLabels; t.classList.toggle('on', uni.showLabels); updateOverlays(renderer); }
        else if (key === 'autoRotate') { uni.autoRotate = !uni.autoRotate; t.classList.toggle('on', uni.autoRotate); renderer.autoRotate = uni.autoRotate; }
        else if (key === 'sizeUncertainty') { uni.sizeMode = uni.sizeMode === 'uncertainty' ? 'potential' : 'uncertainty'; t.classList.toggle('on', uni.sizeMode === 'uncertainty'); renderer.setSizeMode(uni.sizeMode); }
        else if (key === 'onlyValidated') { f.onlyValidated = !f.onlyValidated; t.classList.toggle('on', f.onlyValidated); applyFilters(); }
        return;
      }
      if (t.dataset.zoneMarker || t.dataset.zone) {
        const z = L.whitespace.find((x) => x.id === (t.dataset.zoneMarker || t.dataset.zone));
        if (z) focusZone(z);
        return;
      }
      const act = t.dataset.action;
      if (act === 'uni-reset-view') { renderer.resetView(); }
      else if (act === 'uni-close-insp') { selectUni(null); }
      else if (act === 'uni-open-lab') { L.openLabFromCandidate(uni.selectedId); }
    };
    const onInput = (e) => {
      const t = e.target;
      if (t.id === 'uniSearch') { f.query = t.value; applyFilters(); return; }
      if (t.dataset && t.dataset.uniFilter) {
        const key = t.dataset.uniFilter; f[key] = parseFloat(t.value);
        t.style.setProperty('--fill', ((f[key] - t.min) / (t.max - t.min) * 100).toFixed(1) + '%');
        const v = document.querySelector(`[data-val="${key}"]`); if (v) v.textContent = formatFilterValue(key, f[key]);
        applyFilters();
      }
    };
    wrap.addEventListener('click', onClick);
    wrap.addEventListener('input', onInput);
    document.getElementById('uniClear').addEventListener('click', resetFiltersUI);
    const collapseBtn = document.getElementById('uniCollapse');
    if (collapseBtn) collapseBtn.addEventListener('click', () => {
      const panel = document.getElementById('uniControls');
      if (!panel) return;
      panel.classList.toggle('collapsed');
      collapseBtn.setAttribute('aria-expanded', String(!panel.classList.contains('collapsed')));
    });

    function focusZone(z) {
      // filter to dominant class and select the nearest high-potential candidate
      f.classes = new Set([z.dom]);
      document.querySelectorAll('[data-class-toggle]').forEach((el) => { const on = el.dataset.classToggle === z.dom; el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); });
      applyFilters();
      let best = null, bestScore = -1e9;
      L.candidates.forEach((c) => {
        if (c.classId !== z.dom) return;
        const d = Math.hypot(c.u[0] - z.pos[0], c.u[1] - z.pos[1], c.u[2] - z.pos[2]);
        const score = c.leadScore - d * 18;
        if (score > bestScore) { bestScore = score; best = c; }
      });
      if (best) selectUni(best.id, false);
      L.toast(`<b>${z.id}</b> focused · ${esc(z.arch.short)} region with ${z.nCandidates} candidates nearby and low experimental evidence.`, 'amber');
    }
    L._focusUniverseZone = focusZone;
    L._selectUniverseCandidate = selectUni;

    // initial state
    renderer.setMode(uni.mode);
    renderer.setColorMode(uni.color);
    if (uni.sizeMode !== 'potential') renderer.setSizeMode(uni.sizeMode);
    updateFlags();
    applyFilters();
    renderInspector(uni.selectedId ? L.candidateById.get(uni.selectedId) : null);
    if (uni.pendingZone) {
      const zid = uni.pendingZone; delete uni.pendingZone;
      setTimeout(() => { const z = L.whitespace.find((x) => x.id === zid); if (z) focusZone(z); }, 30);
    }

    L.currentCleanup = () => {
      if (structure) { L.unmountStructure(document.getElementById('uniStruct')); structure = null; }
      renderer.stop();
      if (renderer.observer) renderer.observer.disconnect();
      L._uniRenderer = null;
    };
  };
})();
