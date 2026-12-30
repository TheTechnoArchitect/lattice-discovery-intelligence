/* ============================================================
   LATTICE · hypotheses, fictional publications, graph, gaps
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const { clamp, round } = L;

  /* ---------- hypotheses (fictional, generated from synthetic patterns) ---------- */
  const HYPOTHESES = [
    {
      id: 'H-01', title: 'Tantalum co-doping stabilizes Ni-rich layered oxide cycling',
      statement: 'At Ni ≥ 0.82, 1.1–1.7 mol% Ta/W co-doping suppresses microcracking and extends cycle life beyond 1,600 cycles while retaining ≥ 430 Wh/kg.',
      classId: 'LRO', property: 'cycle', novelty: 78, plausibility: 67, impact: 93, testCostK: 410,
      tags: ['Dopant engineering', 'Cycle life'], testType: 'Coin-cell cycling + post-mortem',
      prediction: 'Coated, Ta-doped Ni-rich layered oxides at Ni 0.82–0.88 should hold ≥ 1,600 cycles at ≥ 430 Wh/kg.',
      match: (c) => c.lv.ni >= 0.82 && c.lv.dopant >= 1.1,
    },
    {
      id: 'H-02', title: 'Li₃PO₄ coating cuts voltage fade in Li-rich layered oxides',
      statement: 'A 0.6–1.8 wt% Li₃PO₄ coating on Li-rich layered oxides reduces voltage fade and lifts usable cycle life by ≥ 35% at essentially unchanged energy density.',
      classId: 'LRL', property: 'cycle', novelty: 70, plausibility: 58, impact: 88, testCostK: 395,
      tags: ['Interphase', 'Voltage fade'], testType: 'Galvanostatic cycling + dQ/dV',
      prediction: 'Coated Li-rich layered oxides should gain at least 300 usable cycles relative to uncoated equivalents in the same composition family.',
      match: (c) => c.lv.coating >= 0.6 && c.lv.dopant >= 0.8,
    },
    {
      id: 'H-03', title: 'Fluorine substitution unlocks Mn-rich disordered rocksalt cathodes',
      statement: 'Fluorine substitution at 0.12–0.20 per formula unit stabilizes Mn-rich disordered rocksalt cathodes above 420 Wh/kg without cobalt or nickel.',
      classId: 'DRX', property: 'energy', novelty: 86, plausibility: 49, impact: 91, testCostK: 455,
      tags: ['Cobalt-free', 'Anionic redox'], testType: 'Coin-cell formation + XRD',
      prediction: 'Fluorinated DRX candidates should combine ≥ 420 Wh/kg with ≥ 900 cycles and first-cycle efficiency above 82%.',
      match: (c) => c.lv.f >= 0.12,
    },
    {
      id: 'H-04', title: 'Low-indium halide electrolytes can meet cost and stability targets',
      statement: 'Halide solid electrolytes with ≤ 55% In substitution still achieve > 1 mS/cm conductivity and ≤ 4.3 V oxidative stability, reducing raw-material exposure.',
      classId: 'HAL', property: 'cost', novelty: 80, plausibility: 53, impact: 87, testCostK: 360,
      tags: ['Supply risk', 'Halide SE'], testType: 'Pellet conductivity + Li symmetric cycling',
      prediction: 'Low-indium halide compositions should hold ≥ 450 Wh/kg projected energy and ≥ 1,000 cycles at ≤ $105/kWh.',
      match: (c) => c.lv.in <= 0.55 && c.lv.dopant >= 0.5,
    },
    {
      id: 'H-05', title: 'Prelithiation unlocks durable SiOx/C anodes',
      statement: 'Prelithiation at 5–9% offsets first-cycle lithium loss in SiOx/C anodes and enables ≥ 1,100 cycles at 4.3 V without excessive swelling.',
      classId: 'SCA', property: 'cycle', novelty: 72, plausibility: 61, impact: 89, testCostK: 330,
      tags: ['Anode', 'First-cycle loss'], testType: 'Half-cell + pouch cycling',
      prediction: 'Prelithiated SiOx/C candidates should reach ≥ 1,100 cycles at ≥ 430 Wh/kg with ≥ 88% first-cycle efficiency.',
      match: (c) => c.lv.prelith >= 5,
    },
    {
      id: 'H-06', title: 'Bromide substitution raises argyrodite conductivity without killing stability',
      statement: 'Replacing 12–30% of Cl with Br in Li₆PS₅Cl raises ionic conductivity and rate capability without sacrificing interfacial stability beyond the 1,200-cycle target.',
      classId: 'SUL', property: 'chargeMin', novelty: 64, plausibility: 51, impact: 82, testCostK: 310,
      tags: ['Solid-state', 'Halide mixing'], testType: 'Pellet EIS + Li symmetric cycling',
      prediction: 'Br-substituted argyrodites should deliver ≥ 6 mS/cm and ≥ 1,200 full-cell cycles with limited interface impedance growth.',
      match: (c) => c.lv.halide >= 0.12,
    },
    {
      id: 'H-07', title: 'Ta-doped garnet with Li₃PO₄ interlayer enables low-pressure Li plating',
      statement: 'A 10–25 nm Li₃PO₄ interlayer on Ta-doped LLZO lowers interfacial resistance enough to plate 3 mAh/cm² at ≤ 1 MPa stack pressure.',
      classId: 'OXE', property: 'cycle', novelty: 74, plausibility: 57, impact: 84, testCostK: 345,
      tags: ['Garnet', 'Interface'], testType: 'Li symmetric cycling + EIS',
      prediction: 'Interlayer-modified garnet candidates should combine ≥ 1,200 cycles with ≥ 400 Wh/kg and stable voltage at 0.5 mA/cm².',
      match: (c) => c.lv.dopant >= 0.5 && c.lv.interlayer >= 10,
    },
    {
      id: 'H-08', title: 'Fe/Mn-rich sodium layered oxides can serve stationary storage below $60/kWh',
      statement: 'Fe/Mn-rich Na-ion layered oxides with low nickel content can meet 4,000-cycle stationary-storage life at a pack cost below $60/kWh.',
      classId: 'NAL', property: 'cost', novelty: 55, plausibility: 73, impact: 76, testCostK: 240,
      tags: ['Sodium-ion', 'Grid'], testType: 'Coin-cell cycling + cost teardown',
      prediction: 'Fe/Mn-rich Na-ion layered candidates should reach ≥ 4,000 cycles at ≤ $60/kWh and ≥ 200 Wh/kg.',
      match: (c) => c.lv.fe >= 0.3 && c.lv.ni <= 0.22,
    },
    {
      id: 'H-09', title: 'Nb doping gives Na-ion polyanions 10,000-cycle durability',
      statement: 'Nb/V co-doping in Na₃V₂(PO₄)₃/C raises electronic conductivity and enables 10,000 cycles at 10C with < 10% capacity loss.',
      classId: 'NPA', property: 'cycle', novelty: 62, plausibility: 69, impact: 74, testCostK: 230,
      tags: ['Sodium-ion', 'Ultra-long life'], testType: 'High-rate coin-cell cycling',
      prediction: 'Nb-doped Na-ion polyanion candidates should sustain ≥ 5,000 cycles at ≥ 200 Wh/kg with ≥ 10C rate capability.',
      match: (c) => c.lv.dopant >= 1.0,
    },
    {
      id: 'H-10', title: 'Mn-rich olivine retains rate capability with low-cost carbon networks',
      statement: 'Mn-rich olivine with 0.35–0.55 Mn and optimized carbon coating retains ≥ 90% capacity at 4C while cutting cost by ≥ 10% versus baseline LFP.',
      classId: 'OLV', property: 'chargeMin', novelty: 52, plausibility: 71, impact: 73, testCostK: 210,
      tags: ['Olivine', 'Cost'], testType: 'Rate-capability test',
      prediction: 'Mn-rich olivine candidates should deliver ≥ 250 Wh/kg at ≤ 30 min 10–80% charge and ≥ 3,000 cycles.',
      match: (c) => c.lv.mn >= 0.35,
    },
    {
      id: 'H-11', title: 'Single-crystal Ni-rich layered oxides justify coating cost',
      statement: 'Small-particle, coated Ni-rich layered oxides suppress particle cracking enough to extend cycle life beyond 1,800 cycles at 430 Wh/kg.',
      classId: 'LRO', property: 'cycle', novelty: 65, plausibility: 62, impact: 85, testCostK: 425,
      tags: ['Morphology', 'Coating'], testType: 'Pouch-cell cycling + cross-section SEM',
      prediction: 'Coated Ni-rich candidates with D50 ≤ 6 µm should deliver ≥ 1,800 cycles at ≥ 430 Wh/kg.',
      match: (c) => c.lv.coating >= 1.2 && c.lv.particle <= 6,
    },
    {
      id: 'H-12', title: 'Co-lean Ni-rich layered oxides can cut cost without losing energy',
      statement: 'Reducing cobalt below 4% in Ni-rich layered oxides while holding Ni ≥ 0.84 preserves ≥ 430 Wh/kg and lowers cost by ≥ 7%, provided coating and dopant levels are sufficient.',
      classId: 'LRO', property: 'cost', novelty: 60, plausibility: 55, impact: 81, testCostK: 380,
      tags: ['Cobalt reduction', 'Cost'], testType: 'Coin-cell formation + ICP-MS',
      prediction: 'Co-lean Ni-rich candidates should meet ≥ 430 Wh/kg, ≥ 1,400 cycles and ≤ $82/kWh.',
      match: (c) => c.lv.ni >= 0.84 && c.lv.co <= 0.04,
    },
  ];
  L.baseHypotheses = HYPOTHESES;
  L.extraHypotheses = [];

  L.allHypotheses = function () { return HYPOTHESES.concat(L.extraHypotheses); };

  L.hypEvidence = function (h) {
    let f = 0, a = 0, inc = 0, nCand = 0, tested = 0;
    for (let i = 0; i < L.candidates.length; i++) {
      const c = L.candidates[i];
      if (c.classId !== h.classId || !h.match(c)) continue;
      nCand++;
      if (c.obs.length) {
        tested++;
        c.obs.forEach((o) => {
          if (o.outcome === 'Below prediction') a++;
          else if (o.outcome === 'Inconclusive') inc++;
          else f++;
        });
      }
    }
    const total = f + a;
    let status = 'Untested';
    if (total > 0) {
      if (a >= 6 && a >= f * 0.18) status = 'Contested';
      else if (f >= 10 && f >= a * 2.2) status = 'Supported';
      else status = 'Active';
    }
    return { for: f, against: a, inconclusive: inc, candidates: nCand, tested, status, supportRatio: (f + 1) / (f + a + 2) };
  };

  L.linkedCandidates = function (h, n = 4) {
    return L.candidates.filter((c) => c.classId === h.classId && h.match(c))
      .sort((a, b) => b.leadScore - a.leadScore).slice(0, n);
  };

  L.hypPriority = function (h, w) {
    const ev = L.hypEvidence(h);
    const plaus = clamp(h.plausibility + (ev.supportRatio - 0.5) * 22, 5, 98);
    const costEff = clamp(100 - (h.testCostK - 150) / 4.2, 15, 100);
    const score = (h.impact * w.impact + plaus * w.plausibility + h.novelty * w.novelty + costEff * w.cost) / (w.impact + w.plausibility + w.novelty + w.cost);
    return { score: round(score, 1), plaus, ev, costEff, evidence: ev.for + ev.against };
  };

  /* ---------- fictional publications ---------- */
  const JOURNALS = [
    'Journal of Simulated Energy Materials', 'Computational Materials Frontiers (Fictional)',
    'Annals of Simulated Electrochemistry', 'Open Journal of Hypothetical Materials',
    'Novalith Internal Technical Report', 'Synthetic Solid-State Letters',
  ];
  const FIRST = ['A.', 'M.', 'L.', 'S.', 'J.', 'K.', 'R.', 'N.', 'E.', 'T.', 'P.', 'D.', 'H.', 'Y.'];
  const LAST = ['Ferreira', 'Okonkwo', 'Chen', 'Lindqvist', 'Raman', 'Sato', 'Alvarez', 'Novak', 'Mbeki', 'Kaur', 'Haddad', 'Weiss', 'Ito', 'Sorensen', 'Duarte', 'Zhang', 'Bauer', 'Mehta', 'Okafor', 'Silva'];
  const MECH = ['microcrack suppression', 'oxygen release', 'cation mixing', 'interfacial impedance growth', 'transition-metal dissolution', 'grain-boundary lithiation', 'lattice-oxygen redox', 'dendrite penetration', 'interphase growth', 'particle fracture', 'voltage hysteresis', 'surface reconstruction'];
  const TITLE_TEMPLATES = [
    (c, m) => `${m[0].toUpperCase() + m.slice(1)} in ${c.shortClass.toLowerCase()} candidates: a simulated structure–property study`,
    (c) => `Interfacial engineering of ${c.formula.split('·')[0].trim()} and its effect on retention`,
    (c) => `Reassessing the rate–life trade-off in ${c.shortClass.toLowerCase()} materials`,
    (c) => `Simulated pouch-cell behavior of ${c.id}: ${Math.round(c.energy)} Wh/kg and ${Math.round(c.cycle)} cycles`,
    (c) => `What limits ${c.shortClass.toLowerCase()} cathodes at high voltage? Evidence from synthetic characterization`,
    (c) => `A surrogate-model audit of ${c.dopantEl}-modified ${c.shortClass.toLowerCase()} compositions`,
    (c) => `Failure modes and recovery paths for ${c.formula.split('·')[0].trim()}`,
    (c) => `Coupled ionic and mechanical response in ${c.shortClass.toLowerCase()} electrodes`,
  ];
  const STANCES = ['supports', 'supports', 'supports', 'supports', 'supports', 'supports', 'neutral', 'neutral', 'contradicts', 'contradicts'];

  L.buildPublications = function () {
    const rng = L.mulberry32(884221);
    const pubs = [];
    const byClass = (id) => L.candidates.filter((c) => c.classId === id);
    const pick = (id, pred) => {
      const arr = byClass(id).filter(pred).sort((a, b) => b.leadScore - a.leadScore);
      return arr.length ? arr[0] : byClass(id).sort((a, b) => b.leadScore - a.leadScore)[0];
    };
    const authors = () => {
      const n = 2 + Math.floor(rng() * 3);
      const out = [];
      for (let i = 0; i < n; i++) out.push(L.pick(rng, FIRST) + ' ' + L.pick(rng, LAST));
      return out.join(', ');
    };

    const contrived = [
      { title: 'Tantalum co-doping extends cycle life in Ni-rich layered oxides at 1.5 mol%', finding: 'Across 14 simulated coin cells, 1.4–1.6 mol% Ta raised 1,000-cycle retention by 9.2 percentage points versus the undoped control.', stance: 'supports', hypothesisId: 'H-01', c: pick('LRO', (c) => c.lv.ni >= 0.82 && c.lv.dopant >= 1.1 && c.lv.dopant <= 1.7) },
      { title: 'Above 1.5 mol%, tantalum slows rate capability in Ni-rich layered oxides', finding: 'At 2.0 mol% Ta, simulated 4C capacity fell 21% relative to 1.0 mol% Ta, revealing a kinetic penalty at high dopant loading.', stance: 'contradicts', hypothesisId: 'H-01', c: pick('LRO', (c) => c.lv.dopant >= 1.9) },
      { title: 'Bromide substitution doubles ionic conductivity in argyrodite sulfides', finding: 'Replacing 20% of chloride with bromide raised simulated room-temperature conductivity to 7.8 mS/cm, with a modest activation-energy reduction.', stance: 'supports', hypothesisId: 'H-06', c: pick('SUL', (c) => c.lv.halide >= 0.2) },
      { title: 'Bromide-rich argyrodites accelerate interfacial corrosion at 4.3 V', finding: 'In a simulated 4.3 V hold, Br-rich pellets showed 2.3× higher interfacial resistance growth, conflicting with conductivity-only selection rules.', stance: 'contradicts', hypothesisId: 'H-06', c: pick('SUL', (c) => c.lv.halide >= 0.3) },
      { title: 'Fluorine substitution stabilizes manganese-rich disordered rocksalts', finding: 'Fluorinated DRX candidates retained 81% of initial capacity after 600 simulated cycles, compared with 64% for fluorine-free analogues.', stance: 'supports', hypothesisId: 'H-03', c: pick('DRX', (c) => c.lv.f >= 0.14) },
      { title: 'Fluorine lowers first-cycle Coulombic efficiency in Mn-rich DRX', finding: 'At fluorine content above 0.16 per formula unit, simulated first-cycle efficiency dropped below 78%, a trade-off absent from cycling-only screens.', stance: 'contradicts', hypothesisId: 'H-03', c: pick('DRX', (c) => c.lv.f >= 0.16) },
    ];

    contrived.forEach((p, i) => {
      const c = p.c;
      const exp = c.obs.slice(0, Math.min(3, c.obs.length)).map((o) => o.id).filter(Boolean);
      pubs.push({
        id: 'NVL-P-' + String(i + 1).padStart(3, '0'), title: p.title, journal: JOURNALS[i % JOURNALS.length],
        year: 2025 + (i % 2), authors: authors(), candidateId: c.id, experimentIds: exp, finding: p.finding,
        stance: p.stance, hypothesisId: p.hypothesisId, classId: c.classId, simulated: true, fictional: true,
        controversyId: i < 2 ? 'C-01' : i < 4 ? 'C-02' : 'C-03',
      });
    });

    const tested = L.candidates.filter((c) => c.obs.length >= 2).sort((a, b) => b.leadScore - a.leadScore).slice(0, 520);
    let n = 6;
    while (pubs.length < 150) {
      n++;
      const c = L.pick(rng, tested);
      const mech = L.pick(rng, MECH);
      const template = L.pick(rng, TITLE_TEMPLATES);
      const title = template(c, mech);
      const h = HYPOTHESES.find((h) => h.classId === c.classId);
      const stance = L.pick(rng, STANCES);
      const exp = L.shuffle(rng, c.obs).slice(0, 1 + Math.floor(rng() * 3)).map((o) => o.id);
      const dE = c.energy - c.priorEnergy;
      const signWord = stance === 'contradicts' ? 'did not reproduce' : stance === 'supports' ? 'was consistent with' : 'was compared against';
      const finding = `In a simulated ${L.pick(rng, ['coin-cell', 'pouch-cell', 'pellet', 'characterization'])} series, ${c.id} reached ${Math.round(c.energy)} Wh/kg and ${Math.round(c.cycle)} cycles; the result ${signWord} the surrogate prior (${dE >= 0 ? '+' : ''}${dE.toFixed(1)} Wh/kg).`;
      pubs.push({
        id: 'NVL-P-' + String(pubs.length + 1).padStart(3, '0'), title, journal: L.pick(rng, JOURNALS),
        year: 2024 + Math.floor(rng() * 3), authors: authors(), candidateId: c.id, experimentIds: exp,
        finding, stance, hypothesisId: h ? h.id : null, classId: c.classId, simulated: true, fictional: true, controversyId: null,
      });
    }
    L.publications = pubs;
    return pubs;
  };

  /* ---------- knowledge graph ---------- */
  const PROPS = [
    { id: 'energy', label: 'Energy density', short: 'Energy' },
    { id: 'cycle', label: 'Cycle life', short: 'Cycle life' },
    { id: 'chargeMin', label: 'Fast charge', short: 'Fast charge' },
    { id: 'cost', label: 'Cost', short: 'Cost' },
    { id: 'sustainability', label: 'Sustainability', short: 'Sustain.' },
    { id: 'manuf', label: 'Manufacturability', short: 'Manuf.' },
    { id: 'safety', label: 'Safety', short: 'Safety' },
  ];
  L.PROPS = PROPS;

  L.buildGraph = function () {
    const nodes = [], edges = [], nodeById = new Map();
    const addNode = (n) => { nodes.push(n); nodeById.set(n.id, n); return n; };
    let edgeId = 0;
    const addEdge = (s, t, type, weight = 1) => {
      if (!nodeById.has(s) || !nodeById.has(t)) return;
      edges.push({ id: 'e' + (++edgeId), source: s, target: t, type, weight });
    };

    L.archetypes.forEach((a) => addNode({
      id: 'class:' + a.id, type: 'class', label: a.short, sub: a.role, color: a.color, r: 15,
      meta: { classId: a.id },
    }));
    PROPS.forEach((p) => addNode({
      id: 'prop:' + p.id, type: 'property', label: p.short, sub: 'Property', color: '#8EA8A1', r: 8.5, meta: { prop: p.id },
    }));

    // hypothesis nodes (base + auto-synthesized)
    L.allHypotheses().forEach((h) => addNode({
      id: 'hyp:' + h.id, type: 'hypothesis', label: h.id, sub: h.title, color: h.auto ? '#F4C56A' : '#D7FF7A', r: h.auto ? 9.5 : 11,
      meta: { hypId: h.id, auto: !!h.auto },
    }));

    // material nodes: top 2 per class by lead score
    const mats = [];
    L.archetypes.forEach((a) => {
      const arr = L.candidates.filter((c) => c.classId === a.id).sort((x, y) => y.leadScore - x.leadScore).slice(0, 2);
      arr.forEach((c) => mats.push(c));
    });
    mats.forEach((c) => {
      addNode({ id: 'mat:' + c.id, type: 'material', label: c.id, sub: c.formula, color: c.color, r: 6.5 + (c.status === 'Validated' ? 2 : 0), meta: { candidateId: c.id } });
      addEdge('mat:' + c.id, 'class:' + c.classId, 'belongs', 1.2);
      // strongest two properties versus all-candidate percentiles
      const ranks = PROPS.map((p) => {
        const val = c[p.id];
        let better = 0;
        for (let i = 0; i < L.candidates.length; i += 20) {
          const cv = L.candidates[i][p.id];
          const good = p.id === 'chargeMin' || p.id === 'cost' ? cv < val : cv > val;
          if (good) better++;
        }
        return { p, score: better / Math.ceil(L.candidates.length / 20) };
      }).sort((a, b) => b.score - a.score);
      ranks.slice(0, 2).forEach((r) => addEdge('mat:' + c.id, 'prop:' + r.p.id, 'property', 0.6 + r.score));
    });

    // finding nodes: controversy pubs + 10 others linked to hypotheses
    const findings = L.publications.filter((p) => p.controversyId || (p.hypothesisId && p.stance !== 'neutral')).slice(0, 18);
    findings.forEach((p) => {
      addNode({ id: 'find:' + p.id, type: 'finding', label: p.id.replace('NVL-P-', 'P-'), sub: p.title, color: p.stance === 'contradicts' ? '#FF8E7A' : '#7FD7F0', r: 8, meta: { pubId: p.id, controversyId: p.controversyId } });
      addEdge('find:' + p.id, 'mat:' + p.candidateId, 'describes', 1);
      if (p.hypothesisId) addEdge('find:' + p.id, 'hyp:' + p.hypothesisId, p.stance === 'contradicts' ? 'contradicts' : 'supports', 1.3);
    });
    // conflict edges between controversy pairs
    L.publications.forEach((p) => {
      if (!p.controversyId) return;
      if (p.id === 'NVL-P-001') addEdge('find:NVL-P-001', 'find:NVL-P-002', 'conflict', 1.8);
      if (p.id === 'NVL-P-003') addEdge('find:NVL-P-003', 'find:NVL-P-004', 'conflict', 1.8);
      if (p.id === 'NVL-P-005') addEdge('find:NVL-P-005', 'find:NVL-P-006', 'conflict', 1.8);
    });

    // evidence nodes: 18 experiments across top materials
    const evs = [];
    mats.forEach((c) => {
      c.obs.slice(0, 2).forEach((o) => evs.push({ c, o }));
    });
    evs.slice(0, 20).forEach(({ c, o }) => {
      addNode({ id: 'ev:' + o.id, type: 'evidence', label: o.id, sub: o.type, color: o.outcome === 'Below prediction' ? '#FF8E7A' : o.outcome === 'Inconclusive' ? '#F4C56A' : '#9DF2C6', r: 5.4, meta: { expId: o.id, candidateId: c.id } });
      addEdge('ev:' + o.id, 'mat:' + c.id, 'measures', 0.9);
      const h = L.allHypotheses().find((h) => h.classId === c.classId && h.match(c));
      if (h) addEdge('ev:' + o.id, 'hyp:' + h.id, 'tests', 0.6);
    });

    // hypotheses to classes and properties
    L.allHypotheses().forEach((h) => {
      addEdge('hyp:' + h.id, 'class:' + h.classId, 'targets', 1.2);
      addEdge('hyp:' + h.id, 'prop:' + h.property, 'predicts', 1.0);
    });
    // class to dominant properties (illustrative)
    const links = { LRO: ['energy', 'safety'], LRL: ['energy', 'cycle'], SPN: ['chargeMin', 'safety'], DRX: ['energy', 'cost'], OLV: ['cycle', 'safety'], SUL: ['chargeMin', 'cost'], OXE: ['safety', 'manuf'], HAL: ['energy', 'cost'], SCA: ['energy', 'cycle'], LMA: ['energy', 'safety'], NAL: ['cost', 'sustainability'], NPA: ['cycle', 'sustainability'] };
    Object.keys(links).forEach((cid) => links[cid].forEach((pid) => addEdge('class:' + cid, 'prop:' + pid, 'property', 0.5)));

    L.graph = { nodes, edges, nodeById };
    return L.graph;
  };

  /* ---------- knowledge gaps + whitespace regions ---------- */
  L.computeWhitespace = function () {
    const cs = L.candidates;
    const step = Math.max(1, Math.floor(cs.length / 2600));
    const sample = [];
    for (let i = 0; i < cs.length; i += step) sample.push(cs[i]);
    const N = 11, lo = -2.0, hi = 2.0, h2 = 2 * 0.34 * 0.34;
    const cells = [];
    for (let ix = 0; ix < N; ix++) {
      for (let iy = 0; iy < N; iy++) {
        for (let iz = 0; iz < N; iz++) {
          const cx = lo + (hi - lo) * (ix + 0.5) / N;
          const cy = lo + (hi - lo) * (iy + 0.5) / N;
          const cz = lo + (hi - lo) * (iz + 0.5) / N;
          let sw = 0, spot = 0, sev = 0, sconf = 0, snov = 0, cnt = 0;
          const classW = {};
          for (let i = 0; i < sample.length; i++) {
            const c = sample[i];
            const dx = c.u[0] - cx, dy = c.u[1] - cy, dz = c.u[2] - cz;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > 0.55) continue;
            const w = Math.exp(-d2 / h2);
            sw += w;
            if (d2 < 0.20) cnt++;
            spot += w * c.potential;
            sev += w * Math.min(8, c.evidenceCount) / 8;
            sconf += w * c.confidence / 100;
            snov += w * c.novelty / 100;
            classW[c.classId] = (classW[c.classId] || 0) + w;
          }
          if (sw < 8 || cnt < 4) continue;
          const meanPot = spot / sw, meanEv = sev / sw, meanConf = sconf / sw, meanNov = snov / sw;
          const densityBonus = Math.max(0, 1 - sw / 95);
          const score = meanPot * 0.86 + meanNov * 14 - meanEv * 30 - meanConf * 24 + densityBonus * 8;
          let dom = 'LRO', best = -1;
          for (const k in classW) if (classW[k] > best) { best = classW[k]; dom = k; }
          cells.push({ pos: [cx, cy, cz], score, meanPot, meanEv, meanConf, meanNov, sw, cnt, dom, classShare: best / sw });
        }
      }
    }
    cells.sort((a, b) => b.score - a.score);
    const zones = [];
    const usedClasses = new Set();
    for (let i = 0; i < cells.length && zones.length < 4; i++) {
      const c = cells[i];
      if (usedClasses.has(c.dom)) continue;
      if (zones.every((z) => {
        const dx = z.pos[0] - c.pos[0], dy = z.pos[1] - c.pos[1], dz = z.pos[2] - c.pos[2];
        return Math.sqrt(dx * dx + dy * dy + dz * dz) > 1.1;
      })) { zones.push(c); usedClasses.add(c.dom); }
    }
    zones.forEach((z, i) => {
      const arch = L.archById[z.dom];
      z.id = 'WZ-' + String(i + 1).padStart(2, '0');
      z.arch = arch;
      z.title = `${arch.short} · low-evidence frontier`;
      z.detail = `${z.cnt} nearby candidates · mean potential ${z.meanPot.toFixed(0)} · mean evidence ${(z.meanEv * 8).toFixed(1)} runs`;
      z.nCandidates = z.cnt;
      z.evidenceRuns = z.meanEv * 8;
      z.confidence = z.meanConf * 100;
    });
    L.whitespace = zones;
    return zones;
  };

  L.computeGaps = function () {
    const stats = L.computeStats();
    const gaps = stats.byClass.map((b) => {
      const tested = b.count - L.candidates.filter((c) => c.classId === b.arch.id && c.obs.length === 0).length;
      const testPct = tested / b.count;
      const topPot = L.candidates.filter((c) => c.classId === b.arch.id).reduce((mx, c) => Math.max(mx, c.potential), 0);
      const gapScore = topPot * (1 - Math.min(1, testPct * 3.2)) + (b.arch.id === 'DRX' || b.arch.id === 'HAL' ? 8 : 0);
      return { classId: b.arch.id, arch: b.arch, count: b.count, tested, testPct, topPot, validated: b.validated, gapScore, whitespace: L.whitespace.find((z) => z.dom === b.arch.id) };
    }).sort((a, b) => b.gapScore - a.gapScore);
    return gaps;
  };

  /* ---------- discovery plays (closed-loop campaigns) ---------- */
  L.discoveryPlays = [
    {
      id: 'D-01', classId: 'DRX', hypothesisId: 'H-03', title: 'Fluorine-stabilized Mn-rich DRX',
      gap: (s) => `Only ${s.drxTested.toLocaleString()} of ${s.drxCount.toLocaleString()} Mn-rich DRX candidates have experimental evidence; mean posterior uncertainty remains ±${s.drxSigma} Wh/kg.`,
      plan: 'Fluorinated Mn-rich DRX at 0.12–0.20 F/f.u. can exceed 430 Wh/kg with ≥ 900 cycles.', minEnergy: 425, minCycle: 900,
      testType: 'Coin-cell formation + 600-cycle aging',
      criterion: '≥ 425 Wh/kg and ≥ 900 cycles',
    },
    {
      id: 'D-02', classId: 'HAL', hypothesisId: 'H-04', title: 'Low-indium halide electrolyte',
      gap: (s) => `Halide electrolytes carry the highest supply-risk exposure in the portfolio; ${s.halTested} candidates have been probed and only ${s.halValidated} are validated.`,
      plan: 'A low-indium halide composition can hold ≥ 460 Wh/kg and ≥ 1,000 cycles at ≤ $110/kWh.', minEnergy: 455, minCycle: 1000,
      testType: 'Pellet EIS + Li symmetric cycling',
      criterion: '≥ 455 Wh/kg and ≥ 1,000 cycles',
    },
    {
      id: 'D-03', classId: 'LRO', hypothesisId: 'H-01', title: 'Ta-stabilized Ni-rich layered oxide',
      gap: (s) => `Ni-rich layered oxides hold the largest energy upside; ${s.lroUntestedPct}% of the class remains untested and cycle-life uncertainty is ±${s.lroSigma} cycles.`,
      plan: 'Ta-doped, coated Ni-rich oxide at Ni ≥ 0.84 can hold ≥ 430 Wh/kg beyond 1,600 cycles.', minEnergy: 430, minCycle: 1600,
      testType: 'Pouch-cell cycling + cross-section SEM',
      criterion: '≥ 430 Wh/kg and ≥ 1,600 cycles',
    },
    {
      id: 'D-04', classId: 'SCA', hypothesisId: 'H-05', title: 'Prelithiated SiOx/C anode',
      gap: (s) => `SiOx/C anodes promise > 450 Wh/kg but first-cycle loss and swelling leave cycle life poorly constrained (±${s.scaSigma} cycles at the frontier).`,
      plan: '5–9% prelithiation enables ≥ 1,100 cycles at ≥ 430 Wh/kg without excessive swelling.', minEnergy: 430, minCycle: 1100,
      testType: 'Half-cell + pouch cycling',
      criterion: '≥ 430 Wh/kg and ≥ 1,100 cycles',
    },
    {
      id: 'D-05', classId: 'OXE', hypothesisId: 'H-07', title: 'Interlayer-modified garnet electrolyte',
      gap: (s) => `Garnet oxide electrolytes show ${s.oxeTested} tested candidates, but interfacial resistance at low stack pressure remains weakly evidenced.`,
      plan: 'A Li₃PO₄ interlayer on Ta-LLZO enables ≥ 400 Wh/kg and ≥ 1,200 cycles at ≤ 1 MPa.', minEnergy: 400, minCycle: 1200,
      testType: 'Li symmetric cycling + EIS',
      criterion: '≥ 400 Wh/kg and ≥ 1,200 cycles',
    },
    {
      id: 'D-06', classId: 'SUL', hypothesisId: 'H-06', title: 'Bromide-tuned argyrodite sulfide',
      gap: (s) => `Sulfide electrolytes lead conductivity but trail on stability: only ${s.sulValidated} validated candidates out of ${s.sulTested} tested.`,
      plan: 'Br-substituted Li₆PS₅Cl with additive reaches ≥ 430 Wh/kg and ≥ 1,200 cycles.', minEnergy: 430, minCycle: 1200,
      testType: 'Pellet EIS + Li symmetric cycling',
      criterion: '≥ 430 Wh/kg and ≥ 1,200 cycles',
    },
    {
      id: 'D-07', classId: 'NPA', hypothesisId: 'H-09', title: 'Nb-doped Na-ion polyanion for grid storage',
      gap: (s) => `Na-ion polyanions have low energy density but almost no evidence against the 5,000-cycle stationary-storage requirement.`,
      plan: 'Nb-doped Na₃V₂(PO₄)₃/C can sustain ≥ 5,000 cycles at ≥ 200 Wh/kg.', minEnergy: 200, minCycle: 5000,
      testType: 'High-rate coin-cell cycling',
      criterion: '≥ 200 Wh/kg and ≥ 5,000 cycles',
    },
    {
      id: 'D-08', classId: 'LRL', hypothesisId: 'H-02', title: 'Coated Li-rich layered oxide',
      gap: (s) => `Li-rich oxides hold the highest energy potential but voltage fade leaves cycle life uncertain (±${s.lrlSigma} cycles for the frontier).`,
      plan: 'Li₃PO₄-coated Li-rich oxide can hold ≥ 430 Wh/kg and ≥ 900 cycles.', minEnergy: 430, minCycle: 900,
      testType: 'Galvanostatic cycling + dQ/dV',
      criterion: '≥ 430 Wh/kg and ≥ 900 cycles',
    },
  ];

  L.buildPlayContext = function () {
    const cs = L.candidates;
    const by = (id) => cs.filter((c) => c.classId === id);
    const sigmaOf = (id) => {
      const arr = by(id).slice().sort((a, b) => b.leadScore - a.leadScore).slice(0, 12);
      return Math.round(arr.reduce((s, c) => s + c.energySigma, 0) / arr.length);
    };
    const cycSigmaOf = (id) => {
      const arr = by(id).slice().sort((a, b) => b.leadScore - a.leadScore).slice(0, 12);
      return Math.round(arr.reduce((s, c) => s + c.cycleSigma, 0) / arr.length);
    };
    const drx = by('DRX');
    return {
      drxCount: drx.length, drxTested: drx.filter((c) => c.obs.length).length, drxSigma: sigmaOf('DRX'),
      halTested: by('HAL').filter((c) => c.obs.length).length, halValidated: by('HAL').filter((c) => c.status === 'Validated').length,
      lroUntestedPct: Math.round(100 * (1 - by('LRO').filter((c) => c.obs.length).length / by('LRO').length)), lroSigma: cycSigmaOf('LRO'),
      scaSigma: cycSigmaOf('SCA'), oxeTested: by('OXE').filter((c) => c.obs.length).length,
      sulTested: by('SUL').filter((c) => c.obs.length).length, sulValidated: by('SUL').filter((c) => c.status === 'Validated').length,
      lrlSigma: cycSigmaOf('LRL'),
    };
  };

  /* ---------- adaptive hypothesis synthesis from evidence gaps ---------- */
  L.synthesizeHypotheses = function (count = 2) {
    const existingTitles = new Set(L.allHypotheses().map((h) => h.title));
    const ideas = [];
    L.archetypes.forEach((a) => {
      const arr = L.candidates.filter((c) => c.classId === a.id);
      const sorted = arr.slice().sort((x, y) => y.potential - x.potential);
      const top = sorted.slice(0, Math.max(25, Math.round(arr.length * 0.15)));
      a.levers.forEach((l) => {
        const vals = top.map((c) => c.lv[l.id]).sort((x, y) => x - y);
        const q = vals[Math.floor(vals.length * 0.62)];
        const subset = top.filter((c) => c.lv[l.id] >= q);
        if (subset.length < 4) return;
        const meanPot = subset.reduce((s, c) => s + c.potential, 0) / subset.length;
        const meanEv = subset.reduce((s, c) => s + c.evidenceCount, 0) / subset.length;
        const val = subset.reduce((s, c) => s + c.evidenceCount, 0) / subset.length;
        const novelty = clamp(Math.round(subset.reduce((s, c) => s + c.novelty, 0) / subset.length), 20, 96);
        const impact = clamp(Math.round(meanPot + 10), 30, 98);
        const plaus = clamp(Math.round(meanPot - 14 + (1 - Math.min(1, meanEv / 4)) * 14), 22, 92);
        if (meanEv > 3.2) return;
        ideas.push({ a, l, q, subset, meanPot, meanEv, novelty, impact, plaus });
      });
    });
    ideas.sort((x, y) => (y.meanPot * 1.4 + y.novelty * 0.25 - y.meanEv * 8) - (x.meanPot * 1.4 + x.novelty * 0.25 - x.meanEv * 8));
    const added = [];
    const seenClass = {};
    for (const idea of ideas) {
      if (added.length >= count) break;
      if (seenClass[idea.a.id]) continue;
      const title = `Upper-quartile ${idea.l.label.toLowerCase()} in ${idea.a.short.toLowerCase()}`;
      if (existingTitles.has(title)) continue;
      const qDisp = idea.q >= 1 ? idea.q.toFixed(1) : String(Math.round(idea.q * 100) / 100);
      const h = {
        id: 'H-A' + (L.extraHypotheses.length + 1), title,
        statement: `In ${idea.a.short.toLowerCase()}, raising ${idea.l.label.toLowerCase()} above ${qDisp}${idea.l.unit === 'mol%' || idea.l.unit === 'wt%' ? ' ' + idea.l.unit : ' ' + idea.l.unit} selects candidates with mean potential ${idea.meanPot.toFixed(0)} but only ${idea.meanEv.toFixed(1)} experimental runs per candidate.`,
        classId: idea.a.id, property: 'energy', novelty: idea.novelty, plausibility: idea.plaus,
        impact: idea.impact, testCostK: 260 + Math.round(idea.novelty * 1.8),
        tags: ['Auto-synthesized', 'Evidence gap'], testType: 'Tiered screening: formation → 300-cycle aging',
        prediction: `Candidates above ${qDisp} ${idea.l.unit || ''} should outperform the class median on discovery potential by ≥ 8 points at equivalent cost.`,
        match: (c) => c.classId === idea.a.id && c.lv[idea.l.id] >= idea.q,
        auto: true, gapRationale: `Mean evidence is ${idea.meanEv.toFixed(1)} runs versus ${ (arrMeanEv(idea.a.id)).toFixed(1) } class average.`,
      };
      L.extraHypotheses.push(h);
      existingTitles.add(title);
      added.push(h);
      seenClass[idea.a.id] = true;
    }
    return added;
  };

  function arrMeanEv(classId) {
    const arr = L.candidates.filter((c) => c.classId === classId);
    return arr.reduce((s, c) => s + c.evidenceCount, 0) / arr.length;
  }
})();
