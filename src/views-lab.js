/* ============================================================
   LATTICE · View 04 — Virtual Materials Laboratory
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;

  const LINES = {
    conventional: { id: 'conventional', label: 'Conventional Li-ion line', minManuf: 62, note: 'existing slurry coating, calendering and formation' },
    solid: { id: 'solid', label: 'Solid-state dry-room line', minManuf: 44, note: 'dry-room handling, stack pressure and sintering' },
    flexible: { id: 'flexible', label: 'Flexible pilot line', minManuf: 26, note: 'low-volume pilot with non-standard processes' },
  };
  const LAB_ENVELOPE = {};
  const CLASS_MEDIAN = {};
  function ensureCache() {
    if (LAB_ENVELOPE.__done) return;
    LAB_ENVELOPE.__done = true;
    L.archetypes.forEach((a) => {
      const arr = L.candidates.filter((c) => c.classId === a.id);
      const env = {
        count: arr.length,
        maxEnergy: Math.max(...arr.map((c) => c.energy)),
        maxCycle: Math.max(...arr.map((c) => c.cycle)),
        minCost: Math.min(...arr.map((c) => c.cost)),
        maxSustain: Math.max(...arr.map((c) => c.sustainability)),
        maxPotential: Math.max(...arr.map((c) => c.potential)),
      };
      LAB_ENVELOPE[a.id] = env;
      const n = arr.length;
      const med = {};
      ['energy', 'cycle', 'chargeMin', 'cost', 'sustainability', 'manuf'].forEach((k) => {
        med[k] = arr.reduce((s, c) => s + c[k], 0) / n;
      });
      CLASS_MEDIAN[a.id] = med;
    });
  }
  function normMetric(k, v) {
    if (k === 'energy') return L.clamp((v - 150) / (520 - 150), 0, 1);
    if (k === 'cycle') return L.clamp((Math.log(v) - Math.log(300)) / (Math.log(6500) - Math.log(300)), 0, 1);
    if (k === 'chargeMin') return L.clamp((58 - v) / (58 - 11), 0, 1);
    if (k === 'cost') return L.clamp((146 - v) / (146 - 46), 0, 1);
    if (k === 'sustainability') return v / 100;
    if (k === 'manuf') return v / 100;
    return 0;
  }
  function evalBrief(m, t, line) {
    const items = [
      { key: 'energy', label: 'Energy density', target: t.energy, value: m.energy, unit: 'Wh/kg', dir: 'gte', weight: 0.30, fmt: (v) => Math.round(v) + ' Wh/kg' },
      { key: 'cycle', label: 'Cycle life', target: t.cycle, value: m.cycle, unit: 'cycles', dir: 'gte', weight: 0.22, fmt: (v) => Math.round(v).toLocaleString() + ' cycles' },
      { key: 'cost', label: 'Pack cost', target: t.cost, value: m.cost, unit: '$/kWh', dir: 'lte', weight: 0.19, fmt: (v) => '$' + v.toFixed(0) + '/kWh' },
      { key: 'chargeMin', label: '10–80% charge', target: t.chargeMin, value: m.chargeMin, unit: 'min', dir: 'lte', weight: 0.12, fmt: (v) => v.toFixed(0) + ' min' },
      { key: 'sustainability', label: 'Sustainability', target: t.sustain, value: m.sustainability, unit: '/100', dir: 'gte', weight: 0.09, fmt: (v) => Math.round(v) + '/100' },
      { key: 'manuf', label: 'Line compatibility', target: line.minManuf, value: m.manuf, unit: '/100', dir: 'gte', weight: 0.08, fmt: (v) => Math.round(v) + '/100' },
    ];
    let fitSum = 0, wSum = 0, pass = 0;
    items.forEach((it) => {
      it.pass = it.dir === 'gte' ? it.value >= it.target : it.value <= it.target;
      const ratio = it.dir === 'gte' ? it.value / it.target : it.target / it.value;
      it.sat = L.clamp(ratio, 0, 1.08) / 1.08;
      it.gap = it.dir === 'gte' ? it.value - it.target : it.target - it.value;
      it.pct = L.clamp(ratio * 100, 0, 115);
      if (it.pass) pass++;
      fitSum += it.sat * it.weight; wSum += it.weight;
    });
    return { items, pass, total: items.length, score: fitSum / wSum };
  }
  function designCostK(classId) {
    const role = L.archById[classId].role;
    return role === 'Cathode' ? 410 : role === 'Electrolyte' ? 345 : 325;
  }
  function queuePlan(m, t, fit) {
    const priorSigma = Math.max(8, m.energy * 0.048);
    const obsSigma = Math.max(7, m.energy * 0.045);
    const postSigma = 1 / Math.sqrt(1 / (priorSigma * priorSigma) + 1 / (obsSigma * obsSigma));
    const red = priorSigma - postSigma;
    const eig = Math.log2(priorSigma / postSigma) + 0.54;
    let runs = 1;
    let sig = postSigma;
    while (sig > t.uncertainty && runs < 8) {
      runs++;
      const denom = 1 / (priorSigma * priorSigma) + runs / (obsSigma * obsSigma);
      sig = 1 / Math.sqrt(denom);
    }
    const costK = designCostK(L.state.lab.classId);
    return { priorSigma, obsSigma, postSigma, red, eig, runs, finalSigma: sig, costK, withinUncertainty: sig <= t.uncertainty, budgetOk: t.budgetM * 1000 >= costK };
  }

  L.renderLab = function () {
    ensureCache();
    const st = L.state;
    if (!st.lab) st.lab = { classId: 'LRO', raw: null, dopantEl: 'Ta', coatingName: 'LiNbO₃', targets: { energy: 430, cycle: 1500, cost: 82, chargeMin: 22, sustain: 55, uncertainty: 28, budgetM: 4.0, line: 'conventional' }, queueSeq: 0, optimized: false };
    const lab = st.lab;
    if (lab.raw == null) { lab.raw = L.archById[lab.classId].levers.map((l) => l.def); }
    const arch = L.archById[lab.classId];
    const t = lab.targets;

    return `<div class="view lab-view">
      <div class="page-head">
        <div>
          <div class="eyebrow"><span class="idx">04</span> Virtual materials laboratory <span class="dim">/</span> Surrogate design space</div>
          <h1 class="display" style="font-size:46px;margin-top:10px">Design the <em>breakthrough.</em></h1>
          <p class="page-sub">Set a target profile, move the composition and process levers, and watch predicted performance, uncertainty and trade-offs respond. The model is a transparent surrogate, not a first-principles simulation.</p>
        </div>
        <div class="flex gap-8 center wrap">
          <button class="btn btn-outline" id="labReset">${L.icons.reset}<span>Reset design</span></button>
          <button class="btn btn-primary" id="labOptimize">${L.icons.target}<span>Optimize for brief</span></button>
        </div>
      </div>

      <div class="card lab-brief">
        <div class="lb-head">
          <div><div class="eyebrow amber"><span class="idx">BRIEF</span> Design targets &amp; constraints</div></div>
          <div class="tiny dim">Stored locally · applied live</div>
        </div>
        <div class="brief-grid">
          ${briefField('energy', 'Energy density ≥', t.energy, 300, 520, 'Wh/kg')}
          ${briefField('cycle', 'Cycle life ≥', t.cycle, 500, 5000, 'cycles')}
          ${briefField('cost', 'Pack cost ≤', t.cost, 50, 125, '$/kWh')}
          ${briefField('chargeMin', '10–80% charge ≤', t.chargeMin, 12, 45, 'min')}
          ${briefField('sustain', 'Sustainability ≥', t.sustain, 25, 90, '/100')}
          ${briefField('uncertainty', 'Acceptable uncertainty ±', t.uncertainty, 8, 60, 'Wh/kg')}
          ${briefField('budgetM', 'Validation budget', t.budgetM, 0.5, 12, '$M')}
          <div class="brief-field">
            <label for="labLine">Manufacturing line</label>
            <select id="labLine" class="input">
              ${Object.values(LINES).map((l) => `<option value="${l.id}" ${t.line === l.id ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="lab-grid">
        <section class="card pad lab-controls" aria-label="Design levers">
          <div class="eyebrow"><span class="idx">LEVERS</span> Composition &amp; process</div>
          <div style="margin-top:12px">
            <label class="kpi-label" for="labClass" style="display:block;margin-bottom:6px">Material class</label>
            <select id="labClass" class="input" style="width:100%">
              ${L.archetypes.map((a) => `<option value="${a.id}" ${a.id === lab.classId ? 'selected' : ''}>${esc(a.name)} · ${a.role}</option>`).join('')}
            </select>
            <p class="card-sub" id="labArchBlurb" style="margin-top:9px">${esc(arch.blurb)}</p>
          </div>
          <div class="divider"></div>
          <div id="labLevers">
            ${leverSlidersHTML(arch, lab.raw)}
          </div>
          <div class="callout" style="margin-top:14px"><b>Guardrail.</b> Levers are bounded to plausible ranges for the selected class. Nonlinear penalties are applied explicitly in the surrogate (for example, very high Ni lowers durability and safety).</div>
        </section>

        <section class="card pad lab-stage" aria-label="Predicted performance">
          <div class="lab-stage-head">
            <div style="min-width:0">
              <div class="eyebrow" id="labStageEyebrow"><span class="idx">VIRTUAL</span> ${esc(arch.short)} · ${esc(arch.role)}</div>
              <div class="lab-formula" id="labFormula">—</div>
              <div class="lab-desc" id="labDesc">—</div>
            </div>
            <div class="flex gap-6 wrap" id="labChips"></div>
          </div>
          <div class="lab-stage-grid">
            <div class="lab-struct-col">
              <canvas id="labStruct" class="lab-struct" aria-label="Illustrative structure of virtual design"></canvas>
              <div class="struct-caption">Illustrative structure · drag to rotate</div>
            </div>
            <div class="lab-metric-col" id="labMetrics"></div>
          </div>
          <div id="labFit"></div>
        </section>

        <section class="card pad lab-insight" aria-label="Trade-offs and validation plan">
          <div class="eyebrow"><span class="idx">READOUT</span> Predicted signature</div>
          <div id="labRadar" style="margin-top:4px"></div>
          <div id="labAlerts"></div>
          <div id="labPlan"></div>
          <div id="labNearby"></div>
        </section>
      </div>
    </div>`;
  };

  function briefField(key, label, val, min, max, unit) {
    return `<div class="brief-field">
      <label for="bt_${key}">${label}</label>
      <div class="bf-input"><input id="bt_${key}" type="number" class="input" data-brief="${key}" value="${val}" min="${min}" max="${max}" step="${key === 'budgetM' ? '0.5' : '5'}"><span>${unit}</span></div>
    </div>`;
  }
  function leverSlidersHTML(arch, raw) {
    return arch.levers.map((l, i) => {
      const val = raw[i];
      const pct = (val - l.min) / (l.max - l.min) * 100;
      const decimals = (l.max - l.min) <= 3 ? 2 : (l.max - l.min) <= 30 ? 1 : 0;
      return `<div class="slider-row lab-lever">
        <div class="sl-label">${esc(l.label)}</div>
        <div class="sl-val"><span data-lever-val="${l.id}">${formatLever(l, val)}</span></div>
        <input type="range" min="${l.min}" max="${l.max}" step="${l.max - l.min > 50 ? 1 : 0.01}" value="${val}" data-lever="${i}" data-lever-id="${l.id}" style="--fill:${pct}%" aria-label="${esc(l.label)}">
      </div>`;
    }).join('');
  }
  function formatLever(l, v) {
    const span = l.max - l.min;
    const d = span <= 3 ? 2 : span <= 30 ? 1 : 0;
    return Number(v).toFixed(d) + (l.unit ? ' ' + l.unit : '');
  }

  L.initLab = function () {
    ensureCache();
    const st = L.state, lab = st.lab, arch0 = L.archById[lab.classId];
    const canvas = document.getElementById('labStruct');
    let structure = L.mountStructure(canvas, virtualLike(lab, arch0), { scale: 0.45, auto: true });
    L.currentCleanup = () => { if (structure) { L.unmountStructure(canvas); structure = null; } };

    const root = document.querySelector('.lab-view');

    function virtualLike(labObj, arch) {
      const lv = L.leverObject(arch, labObj.raw);
      return { id: 'VIRTUAL', classId: arch.id, lv, dopantEl: labObj.dopantEl, coatingName: labObj.coatingName, coatingEl: labObj.coatingName.replace(/[^A-Za-z]/g, '').slice(0, 2) };
    }

    function design() {
      const arch = L.archById[lab.classId];
      const v = L.computeVirtual(lab.classId, lab.raw, lab.dopantEl, lab.coatingName);
      const line = LINES[lab.targets.line];
      const fit = evalBrief(v.metrics, lab.targets, line);
      return { arch, v, line, fit };
    }

    function guardrail(arch, env, t) {
      const problems = [];
      if (t.energy > env.maxEnergy * 1.015) problems.push({ key: 'energy', text: `Energy target ${t.energy} Wh/kg exceeds the highest simulated ${arch.short} value (${Math.round(env.maxEnergy)} Wh/kg). Reaching it requires a different chemistry or extrapolating beyond the validated surrogate envelope.` });
      if (t.cycle > env.maxCycle * 1.015) problems.push({ key: 'cycle', text: `Cycle-life target ${t.cycle.toLocaleString()} exceeds the class ceiling (${Math.round(env.maxCycle).toLocaleString()} cycles) in this synthetic universe.` });
      if (t.cost < env.minCost * 0.985) problems.push({ key: 'cost', text: `Pack-cost ceiling $${t.cost}/kWh is below the lowest simulated ${arch.short} cost ($${env.minCost.toFixed(0)}/kWh).` });
      if (problems.length === 0) {
        const cs = L.candidates.filter((c) => c.classId === arch.id);
        const meets = (c, skip) => {
          if (skip !== 'energy' && c.energy < t.energy) return false;
          if (skip !== 'cycle' && c.cycle < t.cycle) return false;
          if (skip !== 'cost' && c.cost > t.cost) return false;
          if (skip !== 'chargeMin' && c.chargeMin > t.chargeMin) return false;
          if (skip !== 'sustain' && c.sustainability < t.sustain) return false;
          return true;
        };
        const exact = cs.filter((c) => meets(c, null)).length;
        if (exact === 0) {
          const relax = {};
          ['cycle', 'cost', 'chargeMin', 'sustain'].forEach((k) => { relax[k] = cs.filter((c) => meets(c, k)).length; });
          const best = Object.keys(relax).sort((a, b) => relax[b] - relax[a])[0];
          const labels = { cycle: 'cycle life', cost: 'pack cost', chargeMin: 'fast-charge time', sustain: 'sustainability' };
          problems.push({ key: 'combo', text: `No ${arch.short} candidate in the synthetic universe satisfies all five property targets simultaneously. The binding constraint is ${labels[best]}: relaxing it alone unlocks ${relax[best]} candidates in this class.` });
        }
      }
      return problems;
    }

    function renderStage(d) {
      const { arch, v, line, fit } = d;
      const m = v.metrics;
      const t = lab.targets;
      const sigE = Math.max(8, m.energy * 0.048);
      const sigC = m.cycle * 0.092;
      document.getElementById('labStageEyebrow').innerHTML = `<span class="idx">VIRTUAL</span> ${esc(arch.short)} · ${esc(arch.role)}`;
      document.getElementById('labFormula').textContent = v.formula;
      document.getElementById('labDesc').textContent = v.descriptor + ' · ' + arch.structureType;
      document.getElementById('labChips').innerHTML = `<span class="chip amber">VIRTUAL DESIGN</span><span class="chip">${m.trl >= 5 ? 'TRL ' + m.trl + ' · scale-ready' : m.trl >= 4 ? 'TRL ' + m.trl + ' · pilot' : 'TRL ' + m.trl + ' · lab'}</span><span class="chip">${esc(arch.spaceGroup)}</span>`;

      const metricHTML = (label, val, unit, sig, target, pass, sub) => `
        <div class="lab-big-metric ${pass ? 'pass' : 'fail'}">
          <div class="kpi-label">${label}</div>
          <div class="lbm-val">${val}<small>${unit}</small></div>
          <div class="lbm-sub">${sig ? `±${sig} (1σ) · ` : ''}target ${target}</div>
          <div class="lbm-flag">${pass ? '✓ meets target' : '△ off target'}${sub ? ' · ' + sub : ''}</div>
        </div>`;
      const iEnergy = fit.items[0], iCycle = fit.items[1], iCost = fit.items[2], iCharge = fit.items[3];
      document.getElementById('labMetrics').innerHTML = `
        ${metricHTML('Energy density', Math.round(m.energy), 'Wh/kg', Math.round(sigE), t.energy + ' Wh/kg', iEnergy.pass, (iEnergy.gap >= 0 ? '+' : '') + iEnergy.gap.toFixed(0) + ' Wh/kg')}
        ${metricHTML('Cycle life', Math.round(m.cycle).toLocaleString(), 'cycles', Math.round(sigC).toLocaleString(), t.cycle.toLocaleString() + ' cycles', iCycle.pass, (iCycle.gap >= 0 ? '+' : '') + Math.round(iCycle.gap).toLocaleString() + ' cycles')}
        ${metricHTML('10–80% charge', m.chargeMin.toFixed(1), 'min', null, '≤ ' + t.chargeMin + ' min', iCharge.pass, (iCharge.gap >= 0 ? '+' : '') + iCharge.gap.toFixed(1) + ' min')}
        ${metricHTML('Projected pack cost', '$' + m.cost.toFixed(1), '/kWh', null, '≤ $' + t.cost, iCost.pass, (iCost.gap >= 0 ? '+' : '') + iCost.gap.toFixed(1) + ' $/kWh')}
        <div class="lab-mini-grid">
          <div><span>Sustainability</span><b>${Math.round(m.sustainability)}</b><em>/100</em></div>
          <div><span>Manufacturability</span><b>${Math.round(m.manuf)}</b><em>/100</em></div>
          <div><span>Safety index</span><b>${Math.round(m.safety)}</b><em>/100</em></div>
          <div><span>Discovery potential</span><b>${Math.round(v.potential)}</b><em>/100</em></div>
        </div>`;

      const env = LAB_ENVELOPE[arch.id];
      const problems = guardrail(arch, env, t);
      const guardColor = problems.length ? 'coral' : fit.pass >= 5 ? '' : 'amber';
      const guardIcon = problems.length ? '⛔' : fit.pass >= 5 ? '✓' : '△';
      document.getElementById('labFit').innerHTML = `
        <div class="lab-fit-head">
          <div><div class="kpi-label">Specification fit</div><div class="lab-fit-score">${fit.pass} <span>/ ${fit.total} targets met</span></div></div>
          <div class="lab-fit-meter"><div class="meter thick"><span style="width:${(fit.score * 100).toFixed(0)}%;background:${fit.score >= 0.9 ? 'var(--mint)' : fit.score >= 0.7 ? 'var(--amber)' : 'var(--coral)'}"></span></div><div class="tiny dim" style="margin-top:5px">Weighted fit ${(fit.score * 100).toFixed(0)}%</div></div>
        </div>
        <div class="lab-fit-list">
          ${fit.items.map((it) => `<div class="lfl-row ${it.pass ? 'pass' : 'fail'}">
            <span class="lfl-dot"></span><span class="lfl-name">${it.label}</span>
            <span class="lfl-val">${it.fmt(it.value)}</span><span class="lfl-target">target ${it.dir === 'gte' ? '≥' : '≤'} ${it.fmt(it.target)}</span>
            <div class="lfl-track"><span style="width:${Math.min(100, it.pct)}%;background:${it.pass ? 'var(--mint)' : 'var(--coral)'}"></span><i style="left:${Math.min(100, 100 / 1.08)}%"></i></div>
          </div>`).join('')}
        </div>
        <div class="callout ${guardColor}" style="margin-top:12px">
          <b>${guardIcon} ${problems.length ? 'Scientifically constrained brief' : fit.pass >= 5 ? 'Design meets the brief within the surrogate envelope' : 'Design is plausible; gaps remain against the brief'}.</b>
          ${problems.length ? `<ul class="guard-list">${problems.map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul>` : `<br>No physical ceiling is violated. ${fit.pass < fit.total ? 'The optimizer can search the class envelope for a closer match.' : 'Queue a validation run to reduce the remaining predictive uncertainty.'}`}
        </div>`;
    }

    function renderInsight(d) {
      const { arch, v, line, fit } = d;
      const m = v.metrics;
      const med = CLASS_MEDIAN[arch.id];
      const labels = ['Energy', 'Cycle life', 'Fast charge', 'Cost efficiency', 'Sustainability', 'Manufacturability'];
      const axes = ['energy', 'cycle', 'chargeMin', 'cost', 'sustainability', 'manuf'];
      const designVals = axes.map((k) => normMetric(k, m[k]));
      const medVals = axes.map((k) => normMetric(k, med[k]));
      const potVals = [0.75, 0.75, 0.75, 0.75, 0.75, 0.75];
      document.getElementById('labRadar').innerHTML = L.charts.radarChart(labels, [
        { name: 'This design', color: '#9DF2C6', values: designVals, fillOpacity: 0.16 },
        { name: `${arch.short} median`, color: '#7E9A90', values: medVals, dashed: true, fillOpacity: 0.04, width: 1.5 },
      ], { width: 322, height: 254 });

      // lever-driven trade-off narratives
      const alerts = [];
      const env = LAB_ENVELOPE[arch.id];
      const problems = guardrail(arch, env, lab.targets);
      arch.levers.forEach((l, i) => {
        const norm = (lab.raw[i] - l.min) / (l.max - l.min);
        if (norm > 0.86 || norm < 0.14) {
          const entries = Object.entries(l.eff).filter(([k]) => ['perf', 'durab', 'fast', 'cost', 'sustain', 'manuf', 'safety'].includes(k));
          const sorted = entries.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
          if (sorted.length >= 2) {
            const up = sorted[0], down = sorted[1];
            const arrow = norm > 0.86 ? 'High' : 'Low';
            alerts.push(`${arrow} <b>${esc(l.label.toLowerCase())}</b> ${norm > 0.86 ? 'lifts' : 'shifts'} ${traitName(up[0])} (${signedEffect(up[1])}) but trades ${traitName(down[0])} (${signedEffect(down[1])}).`);
          }
        }
      });
      if (arch.penalty && lab.classId === 'LRO' && L.leverObject(arch, lab.raw).ni > 0.87) alerts.unshift('Nickel is above the 0.87 penalty threshold: the surrogate applies an explicit durability, fast-charge and safety haircut.');
      if (alerts.length === 0) alerts.push(`Relative to the ${esc(arch.short)} median, this design leans into ${strongestTrait(designVals, labels)} and gives up ${weakestTrait(designVals, labels)}.`);
      const fitFail = fit.items.filter((it) => !it.pass).sort((a, b) => (b.weight * Math.max(0, -b.gap / Math.max(1, Math.abs(b.target)))) - (a.weight * Math.max(0, -a.gap / Math.max(1, Math.abs(a.target)))));
      if (fitFail.length) alerts.push(`<b>Binding gap:</b> ${fitFail[0].label} — ${fitFail[0].fmt(fitFail[0].value)} vs target ${fitFail[0].fmt(fitFail[0].target)} (${fitFail[0].gap < 0 ? '' : '+'}${fitFail[0].gap.toFixed(1)} ${fitFail[0].unit}).`);
      if (problems.length) alerts.push(`<b>Brief constrained:</b> ${esc(problems[0].text)}`);

      const plan = queuePlan(m, lab.targets, fit);
      document.getElementById('labAlerts').innerHTML = `<div class="lab-block"><div class="ds-title" style="margin-top:16px">TRADE-OFF ANALYSIS</div>${alerts.slice(0, 4).map((a) => `<div class="lab-alert">${a}</div>`).join('')}</div>`;

      document.getElementById('labPlan').innerHTML = `<div class="lab-block">
        <div class="ds-title" style="margin-top:16px">VALIDATION PLAN</div>
        <div class="lab-plan-card">
          <div class="lp-row"><span>Next experiment</span><b>${esc(arch.role === 'Cathode' ? 'Coin-cell formation + 300-cycle aging' : arch.role === 'Electrolyte' ? 'Pellet EIS + Li symmetric cycling' : 'Half-cell + pouch cycling')}</b></div>
          <div class="lp-row"><span>Estimated cost</span><b>$${(plan.costK / 1000).toFixed(2)}M</b></div>
          <div class="lp-row"><span>Prior uncertainty</span><b>±${Math.round(plan.priorSigma)} Wh/kg</b></div>
          <div class="lp-row"><span>After 1 run</span><b>±${Math.round(plan.postSigma)} Wh/kg</b></div>
          <div class="lp-row"><span>Expected information</span><b>≈ ${plan.eig.toFixed(2)} bits</b></div>
          <div class="lp-row"><span>Runs to hit ±${lab.targets.uncertainty} limit</span><b>${plan.withinUncertainty ? plan.runs + ' run' + (plan.runs > 1 ? 's' : '') : 'Not reachable within 8 runs'}</b></div>
          <div class="lp-row"><span>Budget</span><b>$${lab.targets.budgetM.toFixed(1)}M ${plan.budgetOk ? '· sufficient' : '· insufficient'}</b></div>
        </div>
        <div class="flex gap-8" style="margin-top:11px">
          <button class="btn btn-primary btn-sm grow" id="labQueue">${L.icons.plus}<span>Queue validation experiment</span></button>
        </div>
        <div class="note" style="margin-top:8px">Cost is a synthetic estimate. Uncertainty reduction assumes an independent measurement at ±${(plan.obsSigma / Math.max(1, m.energy) * 100).toFixed(1)}% energy noise and ±9.2% log cycle noise.</div>
      </div>`;

      // nearest synthetic candidates by target fit within same class
      const t = lab.targets;
      const near = L.candidates.filter((c) => c.classId === arch.id).map((c) => {
        const fitC = evalBrief(c, t, line).score;
        const potential = c.potential / 100;
        return { c, s: fitC * 0.8 + potential * 0.2 };
      }).sort((a, b) => b.s - a.s).slice(0, 3);
      document.getElementById('labNearby').innerHTML = `<div class="lab-block"><div class="ds-title" style="margin-top:16px">CLOSEST SYNTHETIC CANDIDATES</div>
        ${near.map(({ c, s }) => `<div class="lab-near-row">
          <button class="lab-near-main" data-lab-load="${esc(c.id)}" title="Load this candidate's lever recipe into the lab">
            <span class="legend-dot" style="background:${c.color}"></span><span><b>${esc(c.id)}</b><em>${esc(c.formula)}</em></span>
          </button>
          <span class="ln-val">${(s * 100).toFixed(0)}%</span>
          <button class="btn btn-ghost btn-xs" data-candidate="${esc(c.id)}" title="Open full profile">${L.icons.arrow}</button>
        </div>`).join('')}
      </div>`;

      document.getElementById('labQueue').addEventListener('click', () => queueDesign(d, plan));
    }

    function queueDesign(d, plan) {
      const { arch, v, fit } = d;
      if (!L.state.experiment) L.state.experiment = { weights: { eig: 40, cost: 25, value: 25, speed: 10 }, budget: 6.0, selected: new Set(), custom: [], auto: true, proposals: null };
      if (!L.state.experiment.custom) L.state.experiment.custom = [];
      lab.queueSeq = (lab.queueSeq || 0) + 1;
      const proposal = {
        id: 'LAB-' + String(lab.queueSeq).padStart(2, '0'),
        virtual: { classId: lab.classId, raw: lab.raw.slice(), dopantEl: lab.dopantEl, coatingName: lab.coatingName },
        label: v.formula, classId: arch.id, archColor: arch.color, role: arch.role,
        hypothesisId: null, candidateId: null, type: arch.role === 'Cathode' ? 'Coin-cell formation + 300-cycle aging' : arch.role === 'Electrolyte' ? 'Pellet EIS + Li symmetric cycling' : 'Half-cell + pouch cycling',
        costK: plan.costK, days: 24, eig: L.clamp(plan.eig, 0.4, 2.1), pSuccess: 0.55, strategicFit: L.clamp(Math.round(fit.score * 78 + v.potential * 0.22), 20, 98),
        rationale: `Virtual-lab design: ${v.descriptor}. Weighted brief fit ${(fit.score * 100).toFixed(0)}%; predicted energy ${Math.round(v.metrics.energy)} Wh/kg and ${Math.round(v.metrics.cycle)} cycles.`,
        virtualMetrics: v.metrics, virtualPotential: v.potential,
      };
      L.state.experiment.custom.push(proposal);
      L.state.experiment.proposals = null; // rebuild on next Experiment view
      L.state.experiment.auto = true;
      L.toast(`<b>${v.formula}</b> queued as ${proposal.id} · estimated $${(plan.costK / 1000).toFixed(2)}M, ≈ ${plan.eig.toFixed(2)} bits. Open Experiment Optimizer to include it in the portfolio.`, 'amber');
    }

    function updateLab(rebuildLevers) {
      const arch = L.archById[lab.classId];
      const d = design();
      if (structure) structure.setCandidate(virtualLike(lab, arch));
      if (rebuildLevers) {
        const wrap = document.getElementById('labLevers');
        wrap.innerHTML = leverSlidersHTML(arch, lab.raw);
        document.getElementById('labArchBlurb').textContent = arch.blurb;
      }
      renderStage(d);
      renderInsight(d);
    }

    // events
    root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.lever) {
        const idx = parseInt(t.dataset.lever, 10);
        lab.raw[idx] = parseFloat(t.value);
        lab.optimized = false;
        const l = L.archById[lab.classId].levers[idx];
        const pct = (lab.raw[idx] - l.min) / (l.max - l.min) * 100;
        t.style.setProperty('--fill', pct + '%');
        const v = root.querySelector(`[data-lever-val="${l.id}"]`); if (v) v.textContent = formatLever(l, lab.raw[idx]);
        updateLab(false);
      } else if (t.dataset.brief) {
        const key = t.dataset.brief;
        let val = parseFloat(t.value);
        if (Number.isNaN(val)) return;
        const lim = { energy: [300, 520], cycle: [500, 5000], cost: [50, 125], chargeMin: [12, 45], sustain: [25, 90], uncertainty: [8, 60], budgetM: [0.5, 12] }[key];
        val = L.clamp(val, lim[0], lim[1]);
        lab.targets[key] = val;
        updateLab(false);
      } else if (t.id === 'labLine') {
        lab.targets.line = t.value; updateLab(false);
      } else if (t.id === 'labClass') {
        lab.classId = t.value; lab.raw = L.archById[lab.classId].levers.map((l) => l.def);
        lab.dopantEl = L.archById[lab.classId].dopants[0]; lab.coatingName = L.archById[lab.classId].coatings[0];
        lab.optimized = false;
        updateLab(true);
      }
    });
    root.addEventListener('change', (e) => {
      if (e.target.id === 'labLine') { lab.targets.line = e.target.value; updateLab(false); }
      if (e.target.id === 'labClass') { /* input covers */ }
    });

    root.addEventListener('click', (e) => {
      const t = e.target.closest('#labOptimize,#labReset,#labQueue,[data-lab-load]');
      if (!t) return;
      if (t.id === 'labOptimize') {
        optimize();
      } else if (t.id === 'labReset') {
        const arch = L.archById[lab.classId];
        lab.raw = arch.levers.map((l) => l.def); lab.optimized = false;
        updateLab(true); L.toast('Design reset to class midpoints.');
      } else if (t.dataset.labLoad) {
        const c = L.candidateById.get(t.dataset.labLoad);
        if (!c) return;
        lab.classId = c.classId; lab.raw = c.leverRaw.slice(); lab.dopantEl = c.dopantEl; lab.coatingName = c.coatingName;
        document.getElementById('labClass').value = c.classId;
        updateLab(true);
        L.toast(`Loaded <b>${c.id}</b> lever recipe into the lab. Adjust it, optimize, or queue a validation run.`);
      }
    });

    function optimize() {
      const arch = L.archById[lab.classId];
      const t = lab.targets, line = LINES[t.line];
      const evalRaw = (raw) => {
        const v = L.computeVirtual(lab.classId, raw, lab.dopantEl, lab.coatingName);
        const fit = evalBrief(v.metrics, t, line);
        return { raw, v, fit, score: fit.score * 0.82 + v.potential / 100 * 0.18 };
      };
      const rng = L.mulberry32(1337 + L.hashString(lab.classId + JSON.stringify(t)));
      let best = evalRaw(lab.raw);
      for (let i = 0; i < 240; i++) {
        const raw = arch.levers.map((l) => l.min + rng() * (l.max - l.min));
        const cand = evalRaw(raw);
        if (cand.score > best.score) best = cand;
      }
      // coordinate refinement around the best sample
      let step = 0.16;
      for (let round = 0; round < 5; round++) {
        for (let i = 0; i < arch.levers.length; i++) {
          const l = arch.levers[i];
          for (const dir of [-1, 1]) {
            const raw = best.raw.slice();
            raw[i] = L.clamp(raw[i] + dir * (l.max - l.min) * step, l.min, l.max);
            const cand = evalRaw(raw);
            if (cand.score > best.score) best = cand;
          }
        }
        step *= 0.55;
      }
      lab.raw = best.raw;
      lab.optimized = true;
      updateLab(true);
      const arch2 = arch; const env = LAB_ENVELOPE[arch2.id];
      const problems = guardrail(arch2, env, t);
      if (problems.length) L.toast(`Optimizer found the closest <b>${arch2.short}</b> design, but the brief is constrained: ${problems[0].text}`, 'coral');
      else if (best.fit.pass >= best.fit.total) L.toast(`Optimizer met <b>${best.fit.pass}/${best.fit.total}</b> targets within the <b>${arch2.short}</b> envelope: ${Math.round(best.v.metrics.energy)} Wh/kg, ${Math.round(best.v.metrics.cycle).toLocaleString()} cycles.`);
      else L.toast(`Optimizer improved the design to <b>${best.fit.pass}/${best.fit.total}</b> targets met. ${best.fit.total - best.fit.pass} gap(s) remain inside this class.`, 'amber');
    }

    updateLab(false);
  };

  function traitName(k) {
    return { perf: 'performance', durab: 'durability', fast: 'fast-charge capability', cost: 'cost efficiency', sustain: 'sustainability', manuf: 'manufacturability', safety: 'safety' }[k] || k;
  }
  function signedEffect(v) { return (v > 0 ? '+' : '−') + Math.abs(v).toFixed(2); }
  function strongestTrait(vals, labels) { let ix = 0; vals.forEach((v, i) => { if (v > vals[ix]) ix = i; }); return labels[ix].toLowerCase(); }
  function weakestTrait(vals, labels) { let ix = 0; vals.forEach((v, i) => { if (v < vals[ix]) ix = i; }); return labels[ix].toLowerCase(); }
})();
