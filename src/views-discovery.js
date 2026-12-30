/* ============================================================
   LATTICE · View 08 — Autonomous Discovery Center
   Simulated closed-loop research, staged and auditable.
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const DISC_LABS = ['Lab 01 · Cambridge, MA', 'Lab 02 · Kyoto', 'Lab 03 · Zürich', 'Lab 04 · Basel', 'Lab 05 · Seoul', 'Lab 06 · Bengaluru', 'Lab 07 · Munich', 'Lab 08 · Toronto', 'Lab 09 · Shanghai', 'Lab 10 · Grenoble', 'Lab 11 · Austin', 'Lab 12 · Stockholm'];
  const STEP_TITLES = [
    'Analyze existing evidence', 'Identify a knowledge gap', 'Formulate a testable hypothesis', 'Select the most informative experiment',
    'Request authorization', 'Simulate the experiment', 'Update estimates & uncertainty', 'Refine hypothesis & prioritize next',
  ];

  function ensureState() {
    const st = L.state;
    const prev = st.discovery || {};
    const d = Object.assign({
      cycle: 0, maxCycles: 8, budgetM: 4.5, spentM: 0, running: false, history: [], lastRun: null,
      nextBest: null, queue: [], usedCandidates: [], usedPlays: [], baseline: null, currentSteps: null,
    }, prev);
    d.usedCandidates = d.usedCandidates instanceof Set ? d.usedCandidates : new Set(d.usedCandidates || []);
    d.usedPlays = d.usedPlays instanceof Set ? d.usedPlays : new Set(d.usedPlays || []);
    if (!Array.isArray(d.queue)) d.queue = [];
    if (!d.baseline) {
      const s = L.computeStats();
      const supporting = Math.max(1, L.publications.filter((p) => p.stance === 'supports').length);
      d.baseline = { spendM: s.spendM, experiments: s.experiments, supporting };
    }
    st.discovery = d;
    if (!d.nextBest) d.nextBest = computeNextBest(d);
    return d;
  }

  function hypFor(play) { return L.baseHypotheses.find((h) => h.id === play.hypothesisId) || L.baseHypotheses.find((h) => h.classId === play.classId); }
  function expectedEig(c) {
    const obsE = Math.max(7, c.energy * 0.045), obsLog = 0.085;
    const rel = c.cycleSigma / Math.max(1, c.cycle);
    return L.round(0.5 * Math.log2(1 + (c.energySigma * c.energySigma) / (obsE * obsE)) + 0.5 * Math.log2(1 + (rel * rel) / (obsLog * obsLog)), 2);
  }
  function pickCandidate(play, used) {
    const hyp = hypFor(play);
    let arr = L.candidates.filter((c) => c.classId === play.classId && !used.has(c.id) && c.status !== 'Underperforming');
    if (!arr.length) arr = L.candidates.filter((c) => c.classId === play.classId && !used.has(c.id));
    if (!arr.length) return null;
    const matched = hyp ? arr.filter((c) => hyp.match(c)) : [];
    if (matched.length >= 3) arr = matched;
    const score = (c) => c.leadScore + c.energySigma * 0.15 - c.evidenceCount * 0.5 + (c.status === 'Predicted' ? 4 : 0) + (c.status === 'Contested' ? 5 : 0);
    return arr.slice().sort((a, b) => score(b) - score(a))[0];
  }
  function playCostK(play) { const h = hypFor(play); return h ? h.testCostK : 360; }
  function playDays(play) { const h = hypFor(play); return h && h.testType && h.testType.toLowerCase().includes('pouch') ? 42 : 28; }

  function computeNextBest(d) {
    // queued real-candidate proposals from Experiment Optimizer take precedence
    while (d.queue && d.queue.length) {
      const q = d.queue[0];
      const c = q.candidateId ? L.candidateById.get(q.candidateId) : null;
      if (!c || d.usedCandidates.has(c.id)) { d.queue.shift(); continue; }
      const play = L.discoveryPlays.find((p) => p.hypothesisId === q.hypothesisId) || L.discoveryPlays.find((p) => p.classId === q.classId) || L.discoveryPlays.find((p) => p.classId === c.classId);
      if (!play) { d.queue.shift(); continue; }
      return { playId: play.id, title: play.title, hypId: play.hypothesisId, hypTitle: (hypFor(play) || {}).title || '', candidateId: c.id, formula: c.formula, color: c.color, costK: q.costK, costM: q.costK / 1000, eig: q.eig || expectedEig(c), days: q.days || 28, queued: true, play };
    }
    const play = L.discoveryPlays.find((p) => !d.usedPlays.has(p.id));
    if (!play) return null;
    const c = pickCandidate(play, d.usedCandidates);
    if (!c) return null;
    const h = hypFor(play);
    return { playId: play.id, title: play.title, hypId: h ? h.id : null, hypTitle: h ? h.title : '', candidateId: c.id, formula: c.formula, color: c.color, costK: playCostK(play), costM: playCostK(play) / 1000, eig: expectedEig(c), days: playDays(play), queued: false, play };
  }

  function entropyGain(oE, oS, nE, nS, oC, oCS, nC, nCS) {
    const be = Math.max(0, 0.5 * Math.log2((oS * oS) / (nS * nS)));
    const oldRel = Math.max(1e-4, oCS / Math.max(1, oC)), newRel = Math.max(1e-4, nCS / Math.max(1, nC));
    const bc = Math.max(0, 0.5 * Math.log2((oldRel * oldRel) / (newRel * newRel)));
    return L.round(be + bc, 2);
  }

  function prepareRunCommit(d) {
    const preStats = L.computeStats();
    const remainingBefore = d.budgetM - d.spentM;
    let q = null, play = null, c = null;
    while (d.queue.length) {
      const cand = d.queue[0].candidateId ? L.candidateById.get(d.queue[0].candidateId) : null;
      if (!cand || d.usedCandidates.has(cand.id)) { d.queue.shift(); continue; }
      q = d.queue[0]; c = cand;
      play = L.discoveryPlays.find((p) => p.hypothesisId === q.hypothesisId) || L.discoveryPlays.find((p) => p.classId === q.classId) || L.discoveryPlays.find((p) => p.classId === c.classId);
      if (!play) play = { id: 'QUEUE', classId: c.classId, hypothesisId: q.hypothesisId, title: 'Queued experiment', testType: q.type, minEnergy: 400, minCycle: 1000, gap: () => `Queued from the Experiment Optimizer: ${c.id} was selected for its expected information per dollar.` };
      break;
    }
    if (!q) {
      play = L.discoveryPlays.find((p) => !d.usedPlays.has(p.id));
      if (!play) return { empty: true };
      c = pickCandidate(play, d.usedCandidates);
      if (!c) return { empty: true };
    }
    const hyp = hypFor(play);
    const costK = q ? q.costK : playCostK(play);
    const costM = costK / 1000;
    if (costM > remainingBefore + 1e-9) return { blocked: true, costM, remainingBefore, play, c };
    const gapText = play.gap ? play.gap(L.buildPlayContext()) : '';
    const testType = q ? q.type : (hyp ? hyp.testType : 'Tiered validation');
    const durationDays = q ? q.days || 28 : playDays(play);
    const lab = DISC_LABS[L.hashString(c.id + play.id + d.cycle) % DISC_LABS.length];
    const evBefore = hyp ? L.hypEvidence(hyp) : null;
    const oldE = c.energy, oldSig = c.energySigma, oldC = c.cycle, oldCSig = c.cycleSigma, oldStatus = c.status;
    const expected = expectedEig(c);
    const rng = L.mulberry32(L.hashString(c.id + '|' + d.cycle + '|' + play.id + '|campaign-v1'));
    const anomaly = rng() < 0.08 || d.cycle === 2; // seeded demo: cycle 3 exercises the QC-failure path
    const obsSigmaE = Math.max(7, c.trueEnergy * 0.045);
    const obsSigmaLog = 0.085;
    let obs = null, eObs = null, cObs = null, z = 0, outcomeRaw = 'Inconclusive', anomalyReason = '';
    if (anomaly) {
      anomalyReason = L.pick(rng, ['cell impedance exceeded the formation QC gate', 'separator puncture detected during winding', 'dry-room dew point excursion invalidated the run', 'pellet cracked under stack pressure']);
    } else {
      eObs = c.trueEnergy + L.randn(rng) * obsSigmaE;
      cObs = c.trueCycle * Math.exp(L.randn(rng) * obsSigmaLog);
      const zE = (eObs - c.priorEnergy) / Math.sqrt(c.priorSigmaE * c.priorSigmaE + obsSigmaE * obsSigmaE);
      const zC = (Math.log(cObs) - Math.log(c.priorCycle)) / Math.sqrt(c.priorSigmaLog * c.priorSigmaLog + obsSigmaLog * obsSigmaLog);
      z = 0.62 * zE + 0.38 * zC;
      outcomeRaw = L.outcomeFor(z);
      const date = new Date(2026, 11, 30 + (d.cycle * 18 + 12));
      obs = {
        id: 'NVL-E-A' + String(d.cycle + 1).padStart(2, '0'), candidateId: c.id,
        date: date.toISOString().slice(0, 10), lab, type: testType, costK, durationDays,
        energyObs: L.round(eObs, 1), cycleObs: Math.round(cObs / 10) * 10, energySigma: obsSigmaE, cycleSigmaLog: obsSigmaLog,
        z: L.round(z, 2), zEnergy: L.round(zE, 2), zCycle: L.round(zC, 2), outcome: outcomeRaw, simulated: true, campaign: true,
      };
    }
    const dateStr = new Date(2026, 11, 30 + (d.cycle * 18 + 12)).toISOString().slice(0, 10);
    // commit
    if (anomaly) {
      L.experiments.push({
        id: 'NVL-E-A' + String(d.cycle + 1).padStart(2, '0'), candidateId: c.id, date: dateStr, lab, type: testType, costK, durationDays,
        energyObs: oldE, cycleObs: oldC, energySigma: obsSigmaE, cycleSigmaLog: obsSigmaLog, z: 0, zEnergy: 0, zCycle: 0,
        outcome: 'Inconclusive', simulated: true, campaign: true, invalid: true, note: anomalyReason,
      });
    } else {
      c.obs.push(obs);
      L.recomputeCandidate(c);
      L.experiments.push(obs);
    }
    const newE = c.energy, newSig = c.energySigma, newC = c.cycle, newCSig = c.cycleSigma, newStatus = c.status;
    const eigBits = anomaly ? 0.0 : entropyGain(oldE, oldSig, newE, newSig, oldC, oldCSig, newC, newCSig);
    let resultLabel;
    if (anomaly) resultLabel = 'Inconclusive';
    else if (newE >= play.minEnergy && newC >= play.minCycle) resultLabel = 'Confirmed';
    else if ((newE >= play.minEnergy && newC >= play.minCycle * 0.80) || (newC >= play.minCycle && newE >= play.minEnergy * 0.95)) resultLabel = 'Partially supported';
    else resultLabel = 'Refuted';
    const evAfter = hyp ? L.hypEvidence(hyp) : null;
    // advance campaign state
    d.cycle += 1; d.spentM += costM;
    d.usedCandidates.add(c.id);
    if (play.id) d.usedPlays.add(play.id);
    if (q) d.queue = d.queue.filter((x) => x.id !== q.id);
    const next = computeNextBest(d);
    d.nextBest = next;
    const nextTitle = next ? next.title : 'campaign complete';
    const steps = [];
    steps.push({
      title: STEP_TITLES[0], state: 'done', run: true,
      text: `Analyzed ${L.fmt.int(preStats.experiments)} simulated runs, ${preStats.pubs} fictional publications and ${L.whitespace.length} evidence-sparse regions. Hypothesis evidence before this cycle: ${evBefore ? evBefore.for + ' supporting / ' + evBefore.against + ' conflicting runs' : 'not previously scored'}.`,
    });
    steps.push({
      title: STEP_TITLES[1], state: 'done', run: true,
      text: `<b>${esc(play.title)}.</b> ${esc(gapText)}`,
    });
    steps.push({
      title: STEP_TITLES[2], state: 'done', run: true,
      text: hyp ? `<b>${esc(hyp.id)} — ${esc(hyp.title)}.</b> Prediction: ${esc(hyp.prediction)}` : `Test the ${esc(c.shortClass)} frontier around ${esc(c.id)}.`,
    });
    steps.push({
      title: STEP_TITLES[3], state: 'done', run: true,
      text: `<b>${esc(c.id)}</b> (${esc(c.formula)}) · ${esc(testType)} · expected information <b>${expected.toFixed(2)} bits</b> · ${durationDays} days at ${esc(lab)}.${q ? ' Queued by the Experiment Optimizer.' : ''}`,
    });
    steps.push({
      title: STEP_TITLES[4], state: 'done', run: true,
      text: `Requested <b>$${costM.toFixed(2)}M</b> against <b>$${remainingBefore.toFixed(2)}M</b> remaining in the $${d.budgetM.toFixed(1)}M pilot. <b>Authorized</b> — inside the pre-approved envelope.`,
    });
    steps.push({
      title: STEP_TITLES[5], state: 'done', run: true,
      text: anomaly
        ? `<b>Inconclusive</b> — ${esc(anomalyReason)}. Cost of $${costM.toFixed(2)}M incurred; observation excluded from the posterior.`
        : `Observed <b>${eObs.toFixed(1)} Wh/kg</b> and <b>${Math.round(cObs).toLocaleString()} cycles</b> (z = ${z.toFixed(2)}σ vs prior). Hypothesis readout: <b>${esc(resultLabel)}</b>.`,
    });
    steps.push({
      title: STEP_TITLES[6], state: 'done', run: true,
      text: anomaly
        ? `No update: energy posterior remains <b>${oldE.toFixed(0)} ± ${oldSig.toFixed(0)} Wh/kg</b>; uncertainty unchanged. Sunk cost is recorded in the ledger.`
        : `Energy <b>${oldE.toFixed(0)} → ${newE.toFixed(0)} Wh/kg</b> (±${oldSig.toFixed(0)} → ±${newSig.toFixed(0)}); cycle life <b>${Math.round(oldC).toLocaleString()} → ${Math.round(newC).toLocaleString()}</b>. Status <b>${esc(oldStatus)} → ${esc(newStatus)}</b>. Information gained <b>${eigBits.toFixed(2)} bits</b>.`,
    });
    let refine;
    if (resultLabel === 'Confirmed') refine = `Hypothesis confidence rises (${evAfter ? evAfter.for + ' supporting vs ' + evAfter.against + ' conflicting' : 'positive'}). Advance <b>${esc(c.id)}</b> to a repeat run and shift the next gap to <b>${esc(nextTitle)}</b>.`;
    else if (resultLabel === 'Partially supported') refine = `Retain the hypothesis with a narrower claim: one criterion is met, not both. Next cycle moves to <b>${esc(nextTitle)}</b>.`;
    else if (resultLabel === 'Refuted') refine = `Hypothesis loses support (${evAfter ? evAfter.for + ' supporting vs ' + evAfter.against + ' conflicting' : 'negative'}). Retain <b>${esc(c.id)}</b> as a negative result; reallocate the next cycle to <b>${esc(nextTitle)}</b>.`;
    else refine = `Do not change the hypothesis on a failed run. Repeat the measurement with a tighter QC protocol before reallocating; next planned gap: <b>${esc(nextTitle)}</b>.`;
    steps.push({ title: STEP_TITLES[7], state: 'done', run: true, text: refine });

    const run = {
      cycle: d.cycle, playId: play.id, playTitle: play.title, hypothesisId: hyp ? hyp.id : null, hypothesisTitle: hyp ? hyp.title : '',
      candidateId: c.id, formula: c.formula, color: c.color, type: testType, lab, date: dateStr, costK, costM, expectedEig: expected, eigBits,
      outcome: resultLabel, obsOutcome: outcomeRaw, anomaly, oldE, newE, oldSig, newSig, oldC, newC, oldCSig, newCSig, oldStatus, newStatus,
      z, eObs, cObs, evBefore, evAfter, queued: !!q, gap: gapText, steps, nextBest: next,
    };
    d.history.push(run);
    d.lastRun = run;
    return run;
  }

  function previewSteps(d) {
    const nb = d.nextBest;
    if (d.lastRun && d.lastRun.steps) return d.lastRun.steps;
    if (!nb) return STEP_TITLES.map((t) => ({ title: t, state: 'pending', text: 'Campaign complete. Reset to run a new simulated campaign.' }));
    const play = nb.play; const hyp = hypFor(play);
    const ctx = L.buildPlayContext();
    return [
      { title: STEP_TITLES[0], state: 'preview', text: `Prior evidence base: ${L.fmt.int(d.baseline.experiments)} simulated runs, 150 fictional publications and ${L.whitespace.length} evidence-sparse regions.` },
      { title: STEP_TITLES[1], state: 'preview', text: `<b>${esc(play.title)}.</b> ${esc(play.gap ? play.gap(ctx) : '')}` },
      { title: STEP_TITLES[2], state: 'preview', text: hyp ? `<b>${esc(hyp.id)} — ${esc(hyp.title)}.</b> Click “Run next cycle” to formulate and test the prediction.` : 'A testable prediction will be formulated.' },
      { title: STEP_TITLES[3], state: 'preview', text: `Planned run: <b>${esc(nb.candidateId)}</b> (${esc(nb.formula)}) · ${esc(hyp ? hyp.testType : 'Tiered validation')} · expected ${nb.eig.toFixed(2)} bits.` },
      { title: STEP_TITLES[4], state: 'pending', text: `Awaiting authorization — will request <b>$${nb.costM.toFixed(2)}M</b> from the $${d.budgetM.toFixed(1)}M pilot budget.` },
      { title: STEP_TITLES[5], state: 'pending', text: 'Pending authorization. Outcomes may confirm, partially support, refute or be inconclusive.' },
      { title: STEP_TITLES[6], state: 'pending', text: 'Posterior energy, cycle life, uncertainty and evidence status will update here.' },
      { title: STEP_TITLES[7], state: 'pending', text: 'The next evidence gap and experiment will be selected from the updated posterior.' },
    ];
  }

  function stepsHTML(steps, hidePending) {
    const stateLabel = { pending: 'Pending', preview: 'Ready', active: 'Running', done: 'Done', blocked: 'Blocked' };
    return steps.map((s, i) => `
      <div class="disc-step ${s.state || 'pending'}" data-step="${i}">
        <div class="dstep-rail"><span class="dstep-num">${String(i + 1).padStart(2, '0')}</span></div>
        <div class="dstep-main">
          <div class="dstep-head"><span class="dstep-title">${esc(s.title)}</span><span class="dstep-status">${stateLabel[s.state] || 'Pending'}</span></div>
          <div class="dstep-text" data-step-text="${i}">${hidePending && s.state === 'pending' ? 'Awaiting previous step…' : s.text}</div>
        </div>
      </div>`).join('');
  }

  function outcomeBadge(outcome) {
    const cls = outcome === 'Confirmed' ? 'badge-validated' : outcome === 'Partially supported' ? 'badge-amber' : outcome === 'Refuted' ? 'badge-contested' : 'badge-predicted';
    return `<span class="badge ${cls}">${esc(outcome)}</span>`;
  }

  function comparisonData(d) {
    const b = d.baseline;
    const base = {
      cost: b.spendM / b.supporting, days: 286, exp: b.experiments / b.supporting,
      bits: 1.0, rate: b.supporting / b.spendM * 10, supporting: b.supporting,
    };
    const h = d.history;
    const counts = { Confirmed: 0, 'Partially supported': 0, Refuted: 0, Inconclusive: 0 };
    h.forEach((r) => { counts[r.outcome] = (counts[r.outcome] || 0) + 1; });
    const signals = counts.Confirmed + 0.55 * counts['Partially supported'];
    const eigSum = h.reduce((s, r) => s + r.eigBits, 0);
    const live = h.length > 0;
    let auto;
    if (live) {
      const spent = Math.max(1e-6, d.spentM);
      auto = {
        cycles: h.length, spent, signals, eigSum, days: h.length * 18,
        cost: signals > 0 ? spent / signals : null,
        daysPer: signals > 0 ? (h.length * 18) / signals : null,
        expPer: signals > 0 ? h.length / signals : null,
        bits: eigSum / spent,
        rate: signals / spent * 10,
      };
    } else {
      const avgCostM = L.baseHypotheses.reduce((s, x) => s + x.testCostK, 0) / L.baseHypotheses.length / 1000;
      const projSpent = avgCostM * 8, projSignals = 0.64 * 8, projEig = 1.1 * 8;
      auto = {
        cycles: 8, spent: projSpent, signals: projSignals, eigSum: projEig, days: 8 * 18,
        cost: projSpent / projSignals, daysPer: 8 * 18 / projSignals, expPer: 8 / projSignals,
        bits: projEig / projSpent, rate: projSignals / projSpent * 10, projected: true,
      };
    }
    const mult = (a, b, higherBetter = true) => {
      if (a == null || b == null || a <= 0) return null;
      return higherBetter ? a / b : b / a;
    };
    const out = {
      live, base, auto, counts, signals,
      rows: [
        { label: 'Cost per supported signal', auto: auto.cost, conv: base.cost, fmt: (v) => v == null ? '—' : '$' + v.toFixed(2) + 'M', mult: mult(auto.cost, base.cost, false), higherBetter: false },
        { label: 'Time per supported signal', auto: auto.daysPer, conv: base.days, fmt: (v) => v == null ? '—' : Math.round(v).toLocaleString() + ' days', mult: mult(auto.daysPer, base.days, false), higherBetter: false },
        { label: 'Experiments per supported signal', auto: auto.expPer, conv: base.exp, fmt: (v) => v == null ? '—' : v.toFixed(1), mult: mult(auto.expPer, base.exp, false), higherBetter: false },
        { label: 'Information per $1M', auto: auto.bits, conv: base.bits, fmt: (v) => v == null ? '—' : v.toFixed(2) + ' bits', mult: mult(auto.bits, base.bits, true), higherBetter: true },
        { label: 'Discovery rate · signals / $10M', auto: auto.rate, conv: base.rate, fmt: (v) => v == null ? '—' : v.toFixed(1), mult: mult(auto.rate, base.rate, true), higherBetter: true },
      ],
    };
    // chart
    if (live) {
      const cumEig = [0], cumCost = [0];
      h.forEach((r) => { cumEig.push(L.round(cumEig[cumEig.length - 1] + r.eigBits, 2)); cumCost.push(cumCost[cumCost.length - 1] + r.costM); });
      out.labels = ['Start'].concat(h.map((r) => 'C' + r.cycle));
      out.series = [
        { name: 'Autonomous · live', color: '#9DF2C6', values: cumEig, fill: true, dots: true, fillOpacity: 0.1 },
        { name: 'Conventional baseline', color: '#8EA8A1', values: cumCost.map((c) => L.round(c * base.bits, 2)), dashed: true, dots: false, width: 1.8 },
      ];
    } else {
      const labels = ['Start'], ce = [0], cc = [0];
      const avgCostM = auto.spent / 8;
      for (let i = 1; i <= 8; i++) { labels.push('C' + i); ce.push(L.round(i * 1.1, 2)); cc.push(L.round(i * avgCostM * base.bits, 2)); }
      out.labels = labels;
      out.series = [
        { name: 'Autonomous · projected', color: '#9DF2C6', values: ce, dashed: true, fill: true, fillOpacity: 0.07, dots: false },
        { name: 'Conventional baseline', color: '#8EA8A1', values: cc, dashed: true, dots: false, width: 1.8 },
      ];
    }
    return out;
  }

  L.renderDiscovery = function () {
    const d = ensureState();
    return `<div class="view disc-view">
      <div class="page-head">
        <div>
          <div class="eyebrow"><span class="idx">08</span> Autonomous discovery center <span class="dim">/</span> Closed-loop research</div>
          <h1 class="display" style="font-size:46px;margin-top:10px">The loop that <em>learns.</em></h1>
          <p class="page-sub">A simulated research cycle: read the evidence, name the gap, form a testable hypothesis, choose the most informative experiment, request budget, run it, update the posterior and re-rank what comes next. Failures and inconclusive runs stay in the record.</p>
        </div>
        <div class="flex gap-8 center wrap">
          <button class="btn btn-ghost" id="discReset">${L.icons.reset}<span>Reset campaign</span></button>
          <button class="btn btn-outline" id="discRun3">${L.icons.play}<span>Run 3 cycles</span></button>
          <button class="btn btn-primary" id="discRun">${L.icons.play}<span>Run next cycle</span></button>
        </div>
      </div>

      <div class="bento">
        <section class="card pad span-8 disc-loop-card" aria-label="Closed loop steps">
          <div class="card-head">
            <div><div class="eyebrow"><span class="idx">LOOP</span> Eight steps, one learning cycle</div><h2 class="card-title" style="margin-top:5px">From evidence to the next best experiment</h2></div>
            <div class="flex gap-8 center"><span class="chip" id="discCycleChip">CY 0 / 8</span><span class="chip amber"><span class="ldot"></span>Simulated 18-day cycle</span></div>
          </div>
          <div class="disc-steps" id="discSteps"></div>
        </section>

        <aside class="card pad span-4 disc-state-card" id="discState" aria-live="polite"></aside>

        <section class="card pad span-7 disc-ledger-card" aria-label="Evidence ledger">
          <div class="card-head">
            <div><div class="eyebrow"><span class="idx">LEDGER</span> Evidence from autonomous cycles</div><h2 class="card-title" style="margin-top:5px">Every run is recorded — including the ones that fail</h2></div>
            <span class="chip" id="discLedgerChip">No cycles yet</span>
          </div>
          <div id="discLedger"></div>
        </section>

        <section class="card pad span-5 disc-compare-card" aria-label="Comparison with conventional experimentation">
          <div class="card-head">
            <div><div class="eyebrow"><span class="idx">BENCHMARK</span> Autonomous vs conventional</div><h2 class="card-title" style="margin-top:5px">Same evidence base. Different learning rate.</h2></div>
            <span class="chip" id="discCompareChip">Projected</span>
          </div>
          <div id="discCompare"></div>
        </section>
      </div>
    </div>`;
  };

  L.initDiscovery = function () {
    const d = ensureState();
    const root = document.querySelector('.disc-view');
    if (!root) return;
    const stepsEl = document.getElementById('discSteps');
    const stateEl = document.getElementById('discState');
    const ledgerEl = document.getElementById('discLedger');
    const compareEl = document.getElementById('discCompare');

    function renderSteps(steps, hidePending) {
      stepsEl.innerHTML = stepsHTML(steps, hidePending);
    }
    function setStepState(i, state) {
      const el = stepsEl.querySelector(`[data-step="${i}"]`);
      if (!el) return;
      el.className = 'disc-step ' + state;
      const st = el.querySelector('.dstep-status');
      if (st) st.textContent = { pending: 'Pending', preview: 'Ready', active: 'Running', done: 'Done', blocked: 'Blocked' }[state] || state;
      const tx = el.querySelector(`[data-step-text="${i}"]`);
      const data = (d.steps && d.steps[i]) || (d.lastRun && d.lastRun.steps && d.lastRun.steps[i]);
      if (tx && data) tx.innerHTML = state === 'pending' ? 'Awaiting previous step…' : data.text;
    }
    function updateControls(running) {
      ['discRun', 'discRun3', 'discReset'].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = running || d.cycle >= d.maxCycles; });
      const b = document.getElementById('discRun');
      if (b) b.innerHTML = running ? `<span class="spin"></span><span>Running cycle…</span>` : `${L.icons.play}<span>${d.cycle >= d.maxCycles ? 'Campaign complete' : 'Run next cycle'}</span>`;
      const b3 = document.getElementById('discRun3');
      if (b3) b3.disabled = running || d.cycle >= d.maxCycles;
      const chip = document.getElementById('discCycleChip'); if (chip) chip.textContent = `CY ${d.cycle} / ${d.maxCycles}`;
    }

    function renderState() {
      const counts = { Confirmed: 0, 'Partially supported': 0, Refuted: 0, Inconclusive: 0 };
      d.history.forEach((r) => { counts[r.outcome] = (counts[r.outcome] || 0) + 1; });
      const eig = d.history.reduce((s, r) => s + r.eigBits, 0);
      const budgetPct = L.clamp(d.spentM / d.budgetM * 100, 0, 100);
      const nb = d.nextBest;
      const queueCost = d.queue.reduce((s, q) => s + q.costK, 0) / 1000;
      let nbHTML = '';
      if (!nb) {
        nbHTML = `<div class="callout"><b>Campaign complete.</b> All ${d.maxCycles} simulated cycles have run. Reset to start a new campaign; all posterior updates remain in the evidence ledger.</div>`;
      } else {
        const afford = nb.costM <= (d.budgetM - d.spentM) + 1e-9;
        nbHTML = `<div class="nb-card">
          <div class="flex between center"><div class="eyebrow"><span class="idx">NEXT BEST</span> ${nb.queued ? 'Queued by optimizer' : 'Autonomous plan'}</div><span class="chip">${nb.costM.toFixed(2)}M</span></div>
          <div class="nb-main"><span class="legend-dot" style="background:${nb.color}"></span><div><b>${esc(nb.candidateId)}</b><em>${esc(nb.formula)}</em></div></div>
          <div class="nb-meta">${esc((hypFor(nb.play) || {}).testType || 'Tiered validation')} · ${esc(nb.hypId || '')} · ≈ ${nb.eig.toFixed(2)} bits · ${nb.days} days</div>
          <div class="nb-foot"><span>${afford ? '✓ Inside remaining budget' : '△ Exceeds remaining budget'}</span><span>$${Math.max(0, d.budgetM - d.spentM).toFixed(2)}M left</span></div>
        </div>`;
      }
      stateEl.innerHTML = `
        <div class="eyebrow"><span class="idx">STATE</span> Simulated campaign</div>
        <div class="disc-state-top">
          <div><div class="kpi-label">Cycle</div><div class="disc-cycle-num">${String(d.cycle).padStart(2, '0')}<span>/ ${d.maxCycles}</span></div></div>
          <div class="disc-budget"><div class="flex between center"><span class="kpi-label">Pilot budget</span><b class="mono" style="font-size:11px">$${d.spentM.toFixed(2)}M / $${d.budgetM.toFixed(1)}M</b></div><div class="meter thick" style="margin-top:7px"><span style="width:${budgetPct}%;background:var(--mint)"></span></div><div class="tiny dim" style="margin-top:5px">$${(d.budgetM - d.spentM).toFixed(2)}M remaining · 18 simulated days per cycle</div></div>
        </div>
        <div class="disc-outcomes">
          <div><b style="color:var(--mint)">${counts.Confirmed}</b><span>Confirmed</span></div>
          <div><b style="color:var(--amber)">${counts['Partially supported']}</b><span>Partial</span></div>
          <div><b style="color:var(--coral)">${counts.Refuted}</b><span>Refuted</span></div>
          <div><b style="color:var(--violet)">${counts.Inconclusive}</b><span>Inconclusive</span></div>
        </div>
        <div class="disc-state-kpis">
          <div><span class="kpi-label">Information gained</span><b>${eig.toFixed(2)} <small>bits</small></b></div>
          <div><span class="kpi-label">Simulated time</span><b>${(d.history.length * 18)} <small>days</small></b></div>
        </div>
        <div class="disc-queue">${d.queue.length ? `<span class="chip amber"><span class="ldot"></span>Optimizer queue: ${d.queue.length} run${d.queue.length > 1 ? 's' : ''} · $${queueCost.toFixed(2)}M</span>` : `<span class="chip">Queue empty · autonomous plan active</span>`}</div>
        ${nbHTML}
        <div class="note" style="margin-top:12px">Each cycle is simulated in 18 days across the 12-lab network. A request that exceeds the remaining pilot budget is declined, not executed. Posterior updates use the same Bayesian precision-weighting as the historical programme. QC failures are modelled stochastically (base rate ~8%); the seeded demo campaign exercises one failure so the inconclusive path is visible.</div>`;
      updateControls(d.running);
    }

    function renderLedger() {
      const chip = document.getElementById('discLedgerChip');
      if (!d.history.length) {
        chip.textContent = 'No cycles yet';
        ledgerEl.innerHTML = `<div class="disc-empty">
          <div class="de-icon">${L.icons.loop}</div>
          <div><b>The loop is ready.</b><p>The evidence base already contains 2,500 simulated runs. Run a cycle to add an autonomous experiment, see the posterior update and watch the strategy move to the next gap.</p></div>
          <div class="de-steps"><span>01 Evidence</span><span>02 Gap</span><span>03 Hypothesis</span><span>04 Experiment</span><span>05 Authorization</span><span>06 Result</span><span>07 Posterior</span><span>08 Next</span></div>
        </div>`;
        return;
      }
      chip.textContent = `${d.history.length} cycle${d.history.length > 1 ? 's' : ''} recorded`;
      const rows = d.history.slice().reverse().map((r) => `
        <tr>
          <td><span class="disc-cy">C${String(r.cycle).padStart(2, '0')}</span><div class="tsub">${esc(r.date)}</div></td>
          <td><button class="ledger-cand" data-candidate="${esc(r.candidateId)}"><span class="legend-dot" style="background:${r.color}"></span><span><b>${esc(r.candidateId)}</b><em>${esc(r.hypothesisId || r.playTitle)}</em></span></button></td>
          <td>${outcomeBadge(r.outcome)}<div class="tsub">${r.anomaly ? 'QC failure' : (r.obsOutcome || '') + (r.z ? ' · z ' + r.z.toFixed(2) + 'σ' : '')}</div></td>
          <td><span class="mono">${Math.round(r.oldE)} → ${Math.round(r.newE)}</span><div class="tsub">±${Math.round(r.oldSig)} → ±${Math.round(r.newSig)} Wh/kg</div></td>
          <td><span class="mono">${Math.round(r.oldC).toLocaleString()} → ${Math.round(r.newC).toLocaleString()}</span><div class="tsub">${esc(r.oldStatus)} → ${esc(r.newStatus)}</div></td>
          <td class="num"><b class="mono">${r.eigBits.toFixed(2)}</b><div class="tsub">bits</div></td>
          <td class="num"><span class="mono">$${r.costM.toFixed(2)}M</span><div class="tsub">${esc((r.lab || '').split('·')[0].trim())}</div></td>
        </tr>`).join('');
      const last = d.history[d.history.length - 1];
      ledgerEl.innerHTML = `<div class="comm-table-wrap"><table class="data-table disc-table">
        <thead><tr><th>Cycle</th><th>Experiment · hypothesis</th><th>Readout</th><th>Energy posterior</th><th>Cycle posterior</th><th class="num">Info</th><th class="num">Cost</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
        <div class="disc-last-update">
          <div class="eyebrow"><span class="idx">LATEST</span> ${esc(last.candidateId)} · ${esc(last.playTitle)}</div>
          <div class="dlu-grid">
            <div><span class="kpi-label">Result</span><b>${esc(last.outcome)}</b></div>
            <div><span class="kpi-label">Energy move</span><b>${(last.newE - last.oldE >= 0 ? '+' : '') + (last.newE - last.oldE).toFixed(1)} Wh/kg</b></div>
            <div><span class="kpi-label">Uncertainty change</span><b>${(last.newSig - last.oldSig >= 0 ? '+' : '') + (last.newSig - last.oldSig).toFixed(1)} Wh/kg</b></div>
            <div><span class="kpi-label">Information</span><b>${last.eigBits.toFixed(2)} bits</b></div>
          </div>
          <div class="note" style="margin-top:8px">${esc(last.steps[7].text.replace(/<[^>]+>/g, ''))}</div>
        </div>`;
    }

    function renderCompare() {
      const c = comparisonData(d);
      const chip = document.getElementById('discCompareChip');
      chip.textContent = c.live ? `${c.auto.cycles} live cycles` : '8-cycle projection';
      const rows = c.rows.map((r) => {
        const m = r.mult;
        const mTxt = m == null ? '—' : (m >= 10 ? '>10×' : m.toFixed(1) + '×');
        const good = m != null && m > 1.05, bad = m != null && m < 0.95;
        return `<div class="cmp-row">
          <div class="cmp-label">${r.label}</div>
          <div class="cmp-val auto"><b>${r.fmt(r.auto)}</b><span>${c.live ? 'autonomous' : 'projected'}</span></div>
          <div class="cmp-val conv"><b>${r.fmt(r.conv)}</b><span>conventional</span></div>
          <div class="cmp-mult ${good ? 'better' : bad ? 'worse' : ''}">${mTxt}</div>
        </div>`;
      }).join('');
      compareEl.innerHTML = `
        <div class="cmp-head-row"><span></span><span>Autonomous</span><span>Conventional</span><span>${c.live ? 'Advantage' : 'Proj. advantage'}</span></div>
        <div class="cmp-rows">${rows}</div>
        <div class="ds-title" style="margin-top:14px">CUMULATIVE INFORMATION GAIN · BITS</div>
        ${L.charts.lineChart(c.series, { width: 380, height: 176, labels: c.labels, yFmt: (v) => v.toFixed(1), legend: true, aria: 'Cumulative information gain: autonomous versus conventional' })}
        <div class="callout amber" style="margin-top:10px"><b>${c.live ? 'Live vs modeled baseline.' : 'Projection, not a result.'}</b> ${c.live ? 'Autonomous figures use the simulated cycles above.' : 'Autonomous figures show an 8-cycle projection at 1.1 bits/cycle and average test cost; run a cycle to replace projection with live data.'} Conventional baselines: cost, experiments and discovery rate derived from the synthetic historical program (${c.base.supporting} supporting findings across $${d.baseline.spendM.toFixed(0)}M); 286 days per signal and 1.0 bit per $1M are modeled assumptions.</div>
        <div class="note" style="margin-top:8px">A supported signal = one confirmed hypothesis-level result or 0.55 of a partially supported result. All figures are synthetic; the comparison demonstrates the mechanism, not a validated productivity claim.</div>`;
    }

    function updateAll() {
      d.steps = previewSteps(d);
      renderSteps(d.steps, false);
      renderState(); renderLedger(); renderCompare();
    }

    async function animateSteps(run, hidePending = true) {
      d.steps = run.steps.map((s) => Object.assign({}, s, { state: 'pending' }));
      renderSteps(d.steps, hidePending);
      for (let i = 0; i < d.steps.length; i++) {
        d.steps[i].state = 'active';
        setStepState(i, 'active');
        await sleep(235);
        d.steps[i].state = 'done';
        setStepState(i, 'done');
        await sleep(35);
      }
    }

    async function runCycles(n, instant = false) {
      if (d.running) return;
      if (d.cycle >= d.maxCycles) { L.toast('Campaign complete. Reset to run a new simulated campaign.', 'amber'); return; }
      d.running = true;
      updateControls(true);
      let completed = 0;
      for (let k = 0; k < n && d.cycle < d.maxCycles; k++) {
        const run = prepareRunCommit(d);
        if (run.empty) { d.running = false; L.toast('No further eligible gaps in this campaign.', 'amber'); L.rerender(); return; }
        if (run.blocked) {
          d.running = false;
          L.toast(`Authorization declined: $${run.costM.toFixed(2)}M request exceeds the $${run.remainingBefore.toFixed(2)}M remaining budget. Reset or raise the pilot envelope.`, 'coral');
          L.rerender(); return;
        }
        completed++;
        if (!instant) {
          await animateSteps(run, true);
          if (n > 1) await sleep(180);
        }
      }
      d.running = false;
      const last = d.lastRun;
      if (completed && last) {
        const msg = last.anomaly ? `<b>Cycle ${last.cycle} inconclusive.</b> QC failure recorded; no posterior update.` : `<b>Cycle ${last.cycle} ${esc(last.outcome.toLowerCase())}.</b> ${esc(last.candidateId)} energy ${Math.round(last.oldE)} → ${Math.round(last.newE)} Wh/kg; +${last.eigBits.toFixed(2)} bits.`;
        L.toast(msg, last.outcome === 'Refuted' || last.outcome === 'Inconclusive' ? 'coral' : '');
      }
      L.rerender();
    }

    root.addEventListener('click', (e) => {
      const t = e.target.closest('#discRun,#discRun3,#discReset');
      if (!t) return;
      if (t.id === 'discRun') runCycles(1, false);
      else if (t.id === 'discRun3') runCycles(3, false);
      else if (t.id === 'discReset') {
        const q = d.queue.slice();
        L.state.discovery = null;
        ensureState();
        L.toast('Campaign reset. Historical evidence and all posterior updates remain; the autonomous ledger starts fresh.');
        L.rerender();
      }
    });

    updateAll();
    // expose for deterministic testing / external control
    L.runDiscovery = async (n = 1, instant = true) => {
      d.running = false;
      await runCycles(n, instant);
    };
  };
})();
