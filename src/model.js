/* ============================================================
   LATTICE · synthetic materials universe + surrogate model
   All data are simulated. No real materials, experiments or
   publications are represented.
   ============================================================ */
(function () {
  'use strict';
  const L = (window.Lattice = window.Lattice || {});
  const { clamp, lerp, round } = L;

  /* ---------- lever + archetype helpers ---------- */
  const lever = (id, label, unit, min, max, eff) => ({
    id, label, unit, min, max, def: round((min + max) / 2, 3), eff,
  });

  const A = [];

  /* 1 — Ni-rich layered oxide */
  A.push({
    id: 'LRO', name: 'Ni-rich layered oxide', short: 'Ni-rich layered', role: 'Cathode',
    color: '#9DF2C6', motif: 'layered', cluster: [-1.35, 0.95, 0.35],
    blurb: 'High-voltage, high-capacity layered cathodes. Energy scales with nickel; durability and safety do not.',
    base: { perf: 0.75, durab: 0.51, fast: 0.62, cost: 0.56, sustain: 0.45, manuf: 0.72, safety: 0.42, novelty: 0.42 },
    packFactor: 0.50, cap: [198, 247], volt: [3.72, 3.95],
    cycle: [500, 2500], charge: [14, 42], cost: [62, 102], sustain: [36, 72],
    density: [4.45, 4.85], tap: [2.6, 3.35], dopants: ['Ta', 'W', 'Nb', 'B', 'Mg', 'Ti'], coatings: ['LiNbO₃', 'Li₃PO₄', 'Al₂O₃', 'LiAlO₂'],
    structureType: 'Layered (α-NaFeO₂-type)', spaceGroup: 'R-3m', lattice: 'a = 2.87 Å · c = 14.2 Å',
    levers: [
      lever('ni', 'Nickel fraction', 'x', 0.55, 0.92, { perf: 0.30, durab: -0.16, fast: -0.04, cost: 0.07, sustain: -0.04, manuf: -0.03, safety: -0.20 }),
      lever('co', 'Cobalt fraction', 'x', 0, 0.15, { perf: 0.05, durab: 0.07, cost: -0.12, sustain: -0.12, safety: 0.04, manuf: -0.02 }),
      lever('dopant', 'Ta/W dopant', 'mol%', 0, 2.5, { durab: 0.18, safety: 0.13, cost: -0.09, manuf: -0.05, perf: -0.03 }),
      lever('coating', 'Surface coating', 'wt%', 0, 2.0, { durab: 0.14, safety: 0.08, cost: -0.07, manuf: -0.05, fast: 0.02 }),
      lever('temp', 'Calcination temperature', '°C', 720, 920, { perf: 0.08, manuf: 0.08, sustain: -0.08, durab: -0.04 }),
      lever('particle', 'D50 particle size', 'µm', 2, 12, { fast: -0.15, durab: 0.08, manuf: 0.06, perf: -0.04 }),
    ],
    sanitize(lv) { lv.co = Math.min(lv.co, Math.max(0, 1 - lv.ni - 0.06)); },
    penalty(lv, t) {
      if (lv.ni > 0.87) { const e = lv.ni - 0.87; t.durab -= e * 2.35; t.safety -= e * 2.0; t.fast -= e * 1.05; }
    },
    formula(lv) {
      const mn = (1 - lv.ni - lv.co) * 0.72, al = 1 - lv.ni - lv.co - mn;
      return `Li(Ni${lv.ni.toFixed(2)}Co${lv.co.toFixed(2)}Mn${mn.toFixed(2)}Al${Math.max(0, al).toFixed(2)})O2`;
    },
    descriptor(lv, c) {
      const coat = lv.coating < 0.25 ? 'uncoated' : `${c.coatingName} ${lv.coating.toFixed(1)} wt%`;
      return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${coat} · ${Math.round(lv.temp)}°C`;
    },
    elements(lv, c) {
      const mn = (1 - lv.ni - lv.co) * 0.72, al = Math.max(0, 1 - lv.ni - lv.co - mn);
      return [['Li', 0.065], ['Ni', 0.04 + lv.ni * 0.32], ['Co', 0.008 + lv.co * 0.36], ['Mn', 0.01 + mn * 0.34], ['Al', 0.01 + al * 0.34], ['O', 0.42], [c.dopantEl, 0.004 + lv.dopant * 0.006]];
    },
  });

  /* 2 — Li-rich layered oxide */
  A.push({
    id: 'LRL', name: 'Li-rich layered oxide', short: 'Li-rich layered', role: 'Cathode',
    color: '#D7FF7A', motif: 'layered', cluster: [-1.62, 1.38, -0.55],
    blurb: 'Anionic redox adds capacity beyond nickel chemistry, but voltage fade and poor first-cycle efficiency remain the tax.',
    base: { perf: 0.83, durab: 0.36, fast: 0.50, cost: 0.44, sustain: 0.48, manuf: 0.54, safety: 0.40, novelty: 0.58 },
    packFactor: 0.43, cap: [245, 305], volt: [3.55, 3.74],
    cycle: [280, 1500], charge: [18, 48], cost: [72, 118], sustain: [36, 70],
    density: [4.1, 4.55], tap: [2.2, 3.0], dopants: ['Ta', 'Nb', 'Mg', 'Al'], coatings: ['Li₃PO₄', 'LiNbO₃', 'Al₂O₃'],
    structureType: 'Li-rich layered / monoclinic composite', spaceGroup: 'C2/m + R-3m', lattice: 'a = 2.86 Å · c = 14.3 Å',
    levers: [
      lever('mn', 'Manganese fraction', 'x', 0.45, 0.66, { perf: 0.12, durab: -0.15, cost: 0.08, sustain: 0.07, manuf: -0.03, safety: -0.06 }),
      lever('ni', 'Nickel fraction', 'x', 0.10, 0.25, { perf: 0.12, durab: -0.05, cost: -0.05, sustain: -0.03 }),
      lever('dopant', 'Ta/Nb dopant', 'mol%', 0, 2.2, { durab: 0.19, safety: 0.10, cost: -0.08, manuf: -0.05, perf: -0.02 }),
      lever('coating', 'Surface coating', 'wt%', 0, 2.2, { durab: 0.18, safety: 0.08, cost: -0.08, manuf: -0.04 }),
      lever('temp', 'Calcination temperature', '°C', 760, 940, { perf: 0.08, manuf: 0.07, sustain: -0.06, durab: -0.04 }),
      lever('particle', 'D50 particle size', 'µm', 2, 12, { fast: -0.14, durab: 0.08, manuf: 0.05, perf: -0.03 }),
    ],
    penalty(lv, t) { if (lv.mn > 0.60) { t.durab -= (lv.mn - 0.60) * 2.1; t.safety -= (lv.mn - 0.60) * 1.3; } },
    formula(lv) {
      const co = Math.max(0.04, 0.94 - lv.mn - lv.ni);
      return `Li1.18Mn${lv.mn.toFixed(2)}Ni${lv.ni.toFixed(2)}Co${co.toFixed(2)}O2`;
    },
    descriptor(lv, c) {
      const coat = lv.coating < 0.25 ? 'uncoated' : `${c.coatingName} ${lv.coating.toFixed(1)} wt%`;
      return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${coat} · ${Math.round(lv.temp)}°C`;
    },
    elements(lv, c) {
      const co = Math.max(0.04, 0.94 - lv.mn - lv.ni);
      return [['Li', 0.07], ['Mn', 0.02 + lv.mn * 0.32], ['Ni', 0.01 + lv.ni * 0.31], ['Co', 0.005 + co * 0.33], ['O', 0.42], [c.dopantEl, 0.005 + lv.dopant * 0.006]];
    },
  });

  /* 3 — Spinel oxide */
  A.push({
    id: 'SPN', name: 'Spinel oxide', short: 'Spinel', role: 'Cathode',
    color: '#6FD6F2', motif: 'spinel', cluster: [0.88, 0.55, 0.68],
    blurb: 'Three-dimensional diffusion channels give excellent rate capability; energy density is the compromise.',
    base: { perf: 0.52, durab: 0.67, fast: 0.82, cost: 0.64, sustain: 0.55, manuf: 0.74, safety: 0.50, novelty: 0.38 },
    packFactor: 0.49, cap: [125, 158], volt: [3.95, 4.18],
    cycle: [550, 2600], charge: [12, 38], cost: [62, 98], sustain: [40, 74],
    density: [4.0, 4.4], tap: [2.1, 2.9], dopants: ['Ni', 'Al', 'Ti', 'Mg'], coatings: ['Li₃PO₄', 'Al₂O₃', 'LiAlO₂'],
    structureType: 'Spinel', spaceGroup: 'Fd-3m', lattice: 'a = 8.21 Å',
    levers: [
      lever('ni', 'Nickel fraction', 'x', 0, 0.30, { perf: 0.13, durab: 0.05, cost: -0.10, sustain: -0.06, fast: 0.03 }),
      lever('dopant', 'Dopant', 'mol%', 0, 2.5, { durab: 0.15, safety: 0.08, cost: -0.07, manuf: -0.04 }),
      lever('coating', 'Surface coating', 'wt%', 0, 1.8, { durab: 0.10, safety: 0.08, cost: -0.06, manuf: -0.04 }),
      lever('temp', 'Calcination temperature', '°C', 620, 820, { perf: 0.10, manuf: 0.08, sustain: -0.03, durab: -0.03 }),
      lever('particle', 'D50 particle size', 'µm', 2, 14, { fast: -0.16, durab: 0.08, manuf: 0.06, perf: -0.03 }),
    ],
    formula(lv) { return `LiMn${(2 - lv.ni - 0.04).toFixed(2)}Ni${lv.ni.toFixed(2)}Al0.04O4`; },
    descriptor(lv, c) {
      const coat = lv.coating < 0.25 ? 'uncoated' : `${c.coatingName} ${lv.coating.toFixed(1)} wt%`;
      return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${coat} · ${Math.round(lv.temp)}°C`;
    },
    elements(lv, c) {
      return [['Li', 0.05], ['Mn', 0.04 + (2 - lv.ni - 0.04) * 0.16], ['Ni', 0.005 + lv.ni * 0.32], ['Al', 0.015], ['O', 0.43], [c.dopantEl, 0.004 + lv.dopant * 0.005]];
    },
  });

  /* 4 — Disordered rocksalt */
  A.push({
    id: 'DRX', name: 'Disordered rocksalt', short: 'Disordered rocksalt', role: 'Cathode',
    color: '#B5A2FF', motif: 'rocksalt', cluster: [-1.18, 0.12, -1.28],
    blurb: 'A cation-disordered lattice opens manganese-rich, cobalt-free compositions. Activation and voltage hysteresis are the constraints.',
    base: { perf: 0.80, durab: 0.42, fast: 0.52, cost: 0.55, sustain: 0.52, manuf: 0.44, safety: 0.48, novelty: 0.74 },
    packFactor: 0.44, cap: [230, 292], volt: [3.55, 3.86],
    cycle: [320, 2100], charge: [18, 50], cost: [66, 112], sustain: [38, 70],
    density: [3.65, 4.15], tap: [2.0, 2.8], dopants: ['Nb', 'Ta', 'Mo', 'V'], coatings: ['Li₃PO₄', 'Al₂O₃', 'LiNbO₃'],
    structureType: 'Cation-disordered rocksalt', spaceGroup: 'Fm-3m', lattice: 'a = 4.14 Å',
    levers: [
      lever('mn', 'Manganese fraction', 'x', 0.35, 0.65, { perf: 0.10, durab: -0.10, cost: 0.10, sustain: 0.07, safety: -0.04 }),
      lever('ti', 'Titanium fraction', 'x', 0.08, 0.30, { perf: 0.06, durab: 0.12, cost: 0.02, manuf: 0.04 }),
      lever('f', 'Fluorine fraction', 'x', 0, 0.25, { perf: 0.10, durab: 0.07, fast: 0.08, safety: -0.03, cost: -0.03 }),
      lever('dopant', 'Nb/Ta dopant', 'mol%', 0, 2.2, { durab: 0.15, safety: 0.08, cost: -0.07, manuf: -0.04 }),
      lever('temp', 'Calcination temperature', '°C', 850, 1050, { perf: 0.09, manuf: 0.08, sustain: -0.09, durab: -0.03 }),
    ],
    penalty(lv, t) { if (lv.f > 0.19) { t.durab -= (lv.f - 0.19) * 1.9; t.safety -= (lv.f - 0.19) * 1.4; } },
    formula(lv) { return `Li1.20Mn${lv.mn.toFixed(2)}Ti${lv.ti.toFixed(2)}O${(2 - lv.f).toFixed(2)}F${lv.f.toFixed(2)}`; },
    descriptor(lv, c) { return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${Math.round(lv.temp)}°C · F/O ${ (lv.f / 2).toFixed(2) }`; },
    elements(lv, c) {
      return [['Li', 0.075], ['Mn', 0.02 + lv.mn * 0.33], ['Ti', 0.01 + lv.ti * 0.36], ['O', 0.39 - lv.f * 0.06], ['F', 0.008 + lv.f * 0.12], [c.dopantEl, 0.004 + lv.dopant * 0.005]];
    },
  });

  /* 5 — Olivine polyanion */
  A.push({
    id: 'OLV', name: 'Olivine polyanion', short: 'Olivine', role: 'Cathode',
    color: '#F4C56A', motif: 'olivine', cluster: [1.55, -0.35, 0.15],
    blurb: 'Strong P–O bonds buy safety and cycle life. Manganese substitution raises voltage; carbon and particle engineering govern rate.',
    base: { perf: 0.45, durab: 0.88, fast: 0.64, cost: 0.82, sustain: 0.78, manuf: 0.80, safety: 0.82, novelty: 0.26 },
    packFactor: 0.45, cap: [150, 178], volt: [3.35, 3.58],
    cycle: [1500, 6500], charge: [16, 44], cost: [52, 84], sustain: [55, 88],
    density: [3.5, 3.72], tap: [1.9, 2.6], dopants: ['Mg', 'Ti', 'V', 'Nb'], coatings: ['Carbon', 'Li₃PO₄'],
    structureType: 'Olivine', spaceGroup: 'Pnma', lattice: 'a = 10.3 Å · b = 6.0 Å · c = 4.7 Å',
    levers: [
      lever('mn', 'Manganese fraction', 'x', 0, 0.70, { perf: 0.17, durab: -0.05, cost: 0.05, sustain: 0.02, fast: -0.04 }),
      lever('dopant', 'Dopant', 'mol%', 0, 3.0, { durab: 0.12, safety: 0.06, cost: -0.06, fast: 0.06, manuf: -0.04 }),
      lever('carbon', 'Carbon coating', 'wt%', 0.5, 4.5, { fast: 0.20, perf: 0.06, cost: -0.07, sustain: -0.06, manuf: 0.02 }),
      lever('temp', 'Calcination temperature', '°C', 600, 760, { perf: 0.07, manuf: 0.08, sustain: -0.04, durab: -0.02 }),
      lever('particle', 'D50 particle size', 'µm', 1.5, 9, { fast: -0.11, durab: 0.05, manuf: 0.04, perf: -0.02 }),
    ],
    penalty(lv, t) { if (lv.carbon < 1.2) t.fast -= (1.2 - lv.carbon) * 0.18; },
    formula(lv) { return `LiFe${(1 - lv.mn - 0.02).toFixed(2)}Mn${lv.mn.toFixed(2)}${lv.dopant > 0 ? '' : ''}PO4`; },
    descriptor(lv, c) { return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${lv.carbon.toFixed(1)} wt% C · ${Math.round(lv.temp)}°C`; },
    elements(lv, c) {
      return [['Li', 0.04], ['Fe', 0.02 + (1 - lv.mn - 0.02) * 0.30], ['Mn', 0.005 + lv.mn * 0.31], ['P', 0.17], ['O', 0.40], ['C', 0.015 + lv.carbon * 0.012], [c.dopantEl, 0.003 + lv.dopant * 0.004]];
    },
  });

  /* 6 — Sulfide solid electrolyte */
  A.push({
    id: 'SUL', name: 'Sulfide solid electrolyte', short: 'Sulfide SE', role: 'Electrolyte',
    color: '#FF8E7A', motif: 'argyrodite', cluster: [-0.28, -0.90, 1.16],
    blurb: 'Soft lattice yields ceramic-class ionic conductivity at room temperature. Moisture sensitivity and interfacial stability are the tax.',
    base: { perf: 0.80, durab: 0.44, fast: 0.72, cost: 0.36, sustain: 0.30, manuf: 0.34, safety: 0.34, novelty: 0.56 },
    energyDirect: [345, 502], cond: [1.2, 12.0], cycle: [450, 1900], charge: [12, 36], cost: [78, 136], sustain: [24, 58],
    density: [1.85, 2.15], tap: [0.9, 1.35], dopants: ['O', 'Se'], coatings: ['Li₃PO₄', 'Li₂O'],
    structureType: 'Argyrodite', spaceGroup: 'F-43m', lattice: 'a = 9.86 Å',
    levers: [
      lever('halide', 'Bromide fraction (Cl→Br)', 'x', 0, 0.45, { perf: 0.05, fast: 0.14, durab: 0.07, cost: -0.07, safety: -0.10, sustain: -0.03 }),
      lever('additive', 'Li₃PO₄ additive', 'wt%', 0, 3.0, { durab: 0.14, safety: 0.10, cost: -0.07, manuf: -0.03 }),
      lever('anneal', 'Annealing temperature', '°C', 450, 600, { perf: 0.08, fast: 0.08, manuf: 0.06, durab: -0.04, sustain: -0.04 }),
      lever('pressure', 'Pellet pressing pressure', 'MPa', 200, 500, { fast: 0.10, durab: 0.07, manuf: -0.12, cost: -0.05 }),
      lever('excessLi', 'Excess lithium', 'mol', 0, 0.30, { perf: 0.06, fast: 0.08, safety: -0.08, manuf: -0.02 }),
    ],
    penalty(lv, t) { if (lv.halide > 0.34) { t.safety -= (lv.halide - 0.34) * 1.8; t.durab -= (lv.halide - 0.34) * 1.0; } },
    formula(lv) { return `Li6PS5Cl${(1 - lv.halide).toFixed(2)}Br${lv.halide.toFixed(2)}`; },
    descriptor(lv, c) { return `Br ${(lv.halide * 100).toFixed(0)}% of halide · ${lv.additive.toFixed(1)} wt% Li₃PO₄ · ${Math.round(lv.anneal)}°C`; },
    elements(lv) {
      return [['Li', 0.065], ['P', 0.12], ['S', 0.37], ['Cl', 0.135 * (1 - lv.halide)], ['Br', 0.24 * lv.halide], ['O', 0.015 + lv.additive * 0.01]];
    },
  });

  /* 7 — Oxide solid electrolyte */
  A.push({
    id: 'OXE', name: 'Oxide solid electrolyte', short: 'Oxide SE', role: 'Electrolyte',
    color: '#7FA8FF', motif: 'garnet', cluster: [-1.48, -0.55, -0.66],
    blurb: 'Garnet oxides offer stability at high voltage, but grain boundaries and interfacial resistance limit power.',
    base: { perf: 0.60, durab: 0.66, fast: 0.46, cost: 0.42, sustain: 0.56, manuf: 0.54, safety: 0.82, novelty: 0.46 },
    energyDirect: [315, 452], cond: [0.15, 1.8], cycle: [500, 1800], charge: [20, 52], cost: [70, 118], sustain: [42, 74],
    density: [4.9, 5.35], tap: [2.4, 3.2], dopants: ['Ta', 'Nb'], coatings: ['Li₃PO₄', 'LiAlO₂'],
    structureType: 'Garnet', spaceGroup: 'Ia-3d', lattice: 'a = 12.91 Å',
    levers: [
      lever('dopant', 'Ta substitution', 'x', 0.2, 0.8, { perf: 0.08, fast: 0.14, durab: 0.08, cost: -0.06, safety: 0.02, manuf: -0.02 }),
      lever('sinter', 'Sintering temperature', '°C', 1050, 1250, { perf: 0.07, durab: 0.09, manuf: 0.05, sustain: -0.08, cost: -0.04 }),
      lever('liExcess', 'Excess Li₂CO₃', '%', 0, 20, { fast: 0.08, durab: 0.05, cost: -0.04, safety: -0.03, manuf: -0.03 }),
      lever('grain', 'Grain size', 'µm', 0.5, 5, { fast: -0.10, durab: 0.05, manuf: 0.05, safety: 0.03 }),
      lever('interlayer', 'Li₃PO₄ interlayer', 'nm', 0, 30, { durab: 0.15, safety: 0.08, cost: -0.06, fast: 0.04, manuf: -0.03 }),
    ],
    penalty(lv, t) { if (lv.liExcess > 15) t.safety -= (lv.liExcess - 15) * 0.012; },
    formula(lv) { return `Li${(6.5 - (lv.dopant - 0.5) * 0.8).toFixed(1)}La3Zr${(2 - lv.dopant).toFixed(2)}Ta${lv.dopant.toFixed(2)}O12`; },
    descriptor(lv, c) { return `Ta ${lv.dopant.toFixed(2)} · ${lv.interlayer.toFixed(0)} nm Li₃PO₄ · ${Math.round(lv.sinter)}°C`; },
    elements(lv) {
      return [['Li', 0.055], ['La', 0.32], ['Zr', 0.21 - lv.dopant * 0.06], ['Ta', 0.02 + lv.dopant * 0.16], ['O', 0.35], ['P', 0.004 + lv.interlayer * 0.0004]];
    },
  });

  /* 8 — Halide solid electrolyte */
  A.push({
    id: 'HAL', name: 'Halide solid electrolyte', short: 'Halide SE', role: 'Electrolyte',
    color: '#F6A6E8', motif: 'halide', cluster: [0.26, 1.28, -1.14],
    blurb: 'High-voltage oxidative stability and good ductility. Indium and yttrium content drive cost and supply exposure.',
    base: { perf: 0.82, durab: 0.54, fast: 0.66, cost: 0.34, sustain: 0.36, manuf: 0.46, safety: 0.52, novelty: 0.68 },
    energyDirect: [350, 498], cond: [0.45, 3.8], cycle: [550, 2100], charge: [14, 40], cost: [82, 142], sustain: [30, 64],
    density: [2.6, 3.15], tap: [1.2, 1.8], dopants: ['Y', 'Zr', 'Sc'], coatings: ['Li₃PO₄', 'Li₂O'],
    structureType: 'Halide spinel / trigonal', spaceGroup: 'R-3m / P-3m1', lattice: 'a = 6.62 Å',
    levers: [
      lever('in', 'Indium fraction', 'x', 0.20, 1.0, { perf: 0.09, durab: 0.08, fast: 0.08, cost: -0.18, sustain: -0.07, safety: 0.02 }),
      lever('dopant', 'Y/Zr co-dopant', 'mol%', 0, 2.5, { durab: 0.12, fast: 0.06, cost: 0.02, manuf: -0.03 }),
      lever('anneal', 'Annealing temperature', '°C', 380, 560, { perf: 0.08, fast: 0.08, manuf: 0.07, sustain: -0.05, durab: -0.02 }),
      lever('additive', 'Li₂O additive', 'wt%', 0, 2.5, { durab: 0.09, safety: 0.07, cost: -0.04, manuf: -0.02 }),
      lever('milling', 'Ball-mill time', 'h', 2, 20, { fast: 0.09, perf: 0.04, manuf: -0.09, cost: -0.04 }),
    ],
    penalty(lv, t) { if (lv.in < 0.35) { t.durab -= (0.35 - lv.in) * 0.75; t.safety -= (0.35 - lv.in) * 0.85; } },
    formula(lv) { return `Li3In${lv.in.toFixed(2)}Y${(1 - lv.in).toFixed(2)}Cl6`; },
    descriptor(lv, c) { return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${lv.additive.toFixed(1)} wt% Li₂O · ${Math.round(lv.anneal)}°C`; },
    elements(lv, c) {
      return [['Li', 0.075], ['In', 0.08 + lv.in * 0.40], ['Y', 0.02 + (1 - lv.in) * 0.31], ['Cl', 0.39], [c.dopantEl, 0.003 + lv.dopant * 0.005]];
    },
  });

  /* 9 — Silicon–carbon anode */
  A.push({
    id: 'SCA', name: 'Silicon–carbon anode', short: 'Si–C anode', role: 'Anode',
    color: '#8FE3A8', motif: 'composite', cluster: [1.26, -1.02, 1.06],
    blurb: 'Silicon offers a large lithium storage capacity; swelling, first-cycle loss and particle fracture set the practical ceiling.',
    base: { perf: 0.80, durab: 0.47, fast: 0.66, cost: 0.62, sustain: 0.60, manuf: 0.62, safety: 0.46, novelty: 0.46 },
    energyDirect: [312, 474], cap: [450, 1200], cycle: [420, 1900], charge: [14, 42], cost: [56, 100], sustain: [45, 80],
    density: [2.05, 2.45], tap: [0.85, 1.35], dopants: ['Mg', 'Li'], coatings: ['Carbon', 'Al₂O₃'],
    structureType: 'Amorphous SiOx in carbon matrix', spaceGroup: 'Amorphous', lattice: 'short-range order · d ≈ 3.1 Å',
    levers: [
      lever('si', 'SiOx stoichiometry x', 'x', 0.4, 1.5, { perf: 0.22, durab: -0.16, cost: 0.04, fast: -0.04, sustain: -0.02 }),
      lever('carbon', 'Carbon matrix', 'wt%', 2, 12, { fast: 0.12, durab: 0.10, cost: -0.04, sustain: 0.04, manuf: 0.02 }),
      lever('prelith', 'Prelithiation', '%', 0, 12, { durab: 0.15, perf: 0.05, cost: -0.12, manuf: -0.03, safety: 0.03 }),
      lever('particle', 'D50 particle size', 'µm', 2, 15, { fast: -0.13, durab: 0.08, manuf: 0.06, perf: -0.02 }),
      lever('binder', 'CMC/SBR binder', 'wt%', 0, 5, { durab: 0.06, manuf: 0.03, fast: 0.03, cost: -0.03 }),
    ],
    penalty(lv, t) { if (lv.si > 1.15) t.durab -= (lv.si - 1.15) * 0.78; if (lv.prelith > 9) t.safety -= (lv.prelith - 9) * 0.03; },
    formula(lv) { return `SiOx/C · x = ${lv.si.toFixed(2)}`; },
    descriptor(lv, c) { return `${lv.carbon.toFixed(1)} wt% C · ${lv.prelith.toFixed(0)}% prelithiation · ${Math.round(lv.particle)} µm`; },
    elements(lv) {
      return [['Si', 0.05 + lv.si * 0.28], ['O', 0.08 + lv.si * 0.16], ['C', 0.14 + lv.carbon * 0.035], ['Li', 0.003 + lv.prelith * 0.008]];
    },
  });

  /* 10 — Lithium-metal anode */
  A.push({
    id: 'LMA', name: 'Lithium-metal anode', short: 'Li-metal anode', role: 'Anode',
    color: '#E8E4D0', motif: 'planar', cluster: [-0.66, -0.16, -1.56],
    blurb: 'The highest-energy anode is also the hardest to stabilize. Stack pressure, interphase design and areal capacity define feasibility.',
    base: { perf: 0.90, durab: 0.34, fast: 0.70, cost: 0.54, sustain: 0.48, manuf: 0.38, safety: 0.20, novelty: 0.72 },
    energyDirect: [385, 530], cap: [3200, 3860], cycle: [280, 1300], charge: [12, 34], cost: [60, 108], sustain: [38, 72],
    density: [0.53, 0.62], tap: [0.45, 0.55], dopants: ['Ag', 'Zn', 'Mg'], coatings: ['LiF', 'Li₃N', 'Li₂O', 'Al₂O₃'],
    structureType: 'Planar Li metal with engineered interphase', spaceGroup: 'BCC Li · interface', lattice: 'a = 3.51 Å (Li metal)',
    levers: [
      lever('stack', 'Stack pressure', 'MPa', 0.2, 2.0, { fast: 0.06, durab: 0.12, manuf: -0.10, cost: -0.05 }),
      lever('interlayer', 'Interphase layer', 'nm', 0, 40, { durab: 0.15, safety: 0.13, cost: -0.08, fast: 0.04, manuf: -0.03 }),
      lever('alloy', 'Li–Ag alloy', 'at%', 0, 15, { perf: 0.05, durab: 0.09, safety: 0.08, cost: -0.12, sustain: -0.05 }),
      lever('areal', 'Areal capacity', 'mAh/cm²', 2, 6, { perf: 0.10, fast: -0.09, durab: -0.05, safety: -0.08 }),
      lever('separator', 'Ceramic separator', '', 0, 1, { durab: 0.09, safety: 0.12, cost: -0.07, fast: -0.04, manuf: -0.04 }),
    ],
    penalty(lv, t) { if (lv.stack < 0.6) t.durab -= (0.6 - lv.stack) * 0.45; if (lv.interlayer < 8) t.safety -= (8 - lv.interlayer) * 0.015; },
    formula(lv, c) { return `Li metal · ${lv.interlayer.toFixed(0)} nm ${c.coatingName} · ${lv.stack.toFixed(1)} MPa`; },
    descriptor(lv) { return `${lv.alloy.toFixed(1)} at% Ag · ${lv.areal.toFixed(1)} mAh/cm² areal · ${lv.separator > 0.5 ? 'ceramic separator' : 'polymer separator'}`; },
    elements(lv, c) {
      return [['Li', 0.55], [c.coatingEl || 'F', 0.02 + lv.interlayer * 0.004], ['Ag', 0.002 + lv.alloy * 0.02], ['Ni', 0.16], ['C', 0.06], ['O', 0.05]];
    },
  });

  /* 11 — Sodium-ion layered oxide */
  A.push({
    id: 'NAL', name: 'Sodium-ion layered oxide', short: 'Na-ion layered', role: 'Cathode',
    color: '#5FC9C0', motif: 'layered', cluster: [1.86, 0.86, -0.66],
    blurb: 'Abundant sodium and iron chemistry offer cost and supply resilience. Energy density is structurally capped below lithium analogues.',
    base: { perf: 0.50, durab: 0.76, fast: 0.58, cost: 0.80, sustain: 0.74, manuf: 0.68, safety: 0.64, novelty: 0.48 },
    packFactor: 0.44, cap: [145, 192], volt: [3.0, 3.32],
    cycle: [800, 5500], charge: [18, 48], cost: [48, 82], sustain: [52, 86],
    density: [4.0, 4.45], tap: [2.2, 3.0], dopants: ['Mg', 'Ti', 'Cu', 'Li'], coatings: ['Al₂O₃', 'Li₃PO₄'],
    structureType: 'P2/O3 layered sodium oxide', spaceGroup: 'P63/mmc', lattice: 'a = 2.95 Å · c = 16.1 Å',
    levers: [
      lever('ni', 'Nickel fraction', 'x', 0, 0.40, { perf: 0.14, durab: -0.05, cost: -0.05, sustain: -0.04 }),
      lever('fe', 'Iron fraction', 'x', 0.10, 0.50, { perf: 0.04, durab: 0.06, cost: 0.09, sustain: 0.07 }),
      lever('mn', 'Manganese fraction', 'x', 0.10, 0.50, { perf: 0.07, durab: 0.06, cost: 0.07, sustain: 0.05 }),
      lever('dopant', 'Dopant', 'mol%', 0, 2.5, { durab: 0.13, safety: 0.08, cost: -0.07, fast: 0.04, manuf: -0.03 }),
      lever('temp', 'Calcination temperature', '°C', 800, 980, { perf: 0.08, manuf: 0.08, sustain: -0.08, durab: -0.03 }),
    ],
    sanitize(lv) { lv.mn = Math.min(lv.mn, Math.max(0.08, 1 - lv.ni - lv.fe - 0.04)); },
    formula(lv) { return `NaNi${lv.ni.toFixed(2)}Fe${lv.fe.toFixed(2)}Mn${lv.mn.toFixed(2)}O2`; },
    descriptor(lv, c) { return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${Math.round(lv.temp)}°C · P2/O3`; },
    elements(lv, c) {
      return [['Na', 0.10], ['Ni', 0.008 + lv.ni * 0.31], ['Fe', 0.01 + lv.fe * 0.30], ['Mn', 0.01 + lv.mn * 0.31], ['O', 0.41], [c.dopantEl, 0.004 + lv.dopant * 0.005]];
    },
  });

  /* 12 — Sodium-ion polyanion */
  A.push({
    id: 'NPA', name: 'Sodium-ion polyanion', short: 'Na-ion polyanion', role: 'Cathode',
    color: '#C7B56B', motif: 'polyanion', cluster: [1.88, -0.55, 0.78],
    blurb: 'Open frameworks deliver exceptional cycle life and rate capability for stationary storage, with modest energy density.',
    base: { perf: 0.42, durab: 0.90, fast: 0.80, cost: 0.80, sustain: 0.80, manuf: 0.64, safety: 0.78, novelty: 0.52 },
    packFactor: 0.45, cap: [120, 152], volt: [3.3, 3.62],
    cycle: [900, 7000], charge: [14, 40], cost: [50, 86], sustain: [56, 88],
    density: [3.1, 3.45], tap: [1.7, 2.3], dopants: ['Nb', 'V', 'Fe', 'Al'], coatings: ['Carbon', 'Li₃PO₄'],
    structureType: 'NASICON-type polyanion', spaceGroup: 'R-3c', lattice: 'a = 8.72 Å · c = 21.8 Å',
    levers: [
      lever('dopant', 'Nb/V co-dopant', 'mol%', 0, 2.5, { durab: 0.12, fast: 0.10, cost: -0.06, manuf: -0.03 }),
      lever('carbon', 'Carbon coating', 'wt%', 1, 8, { fast: 0.18, perf: 0.06, cost: -0.05, sustain: -0.04, manuf: 0.02 }),
      lever('temp', 'Calcination temperature', '°C', 650, 850, { perf: 0.08, manuf: 0.07, sustain: -0.05, durab: -0.02 }),
      lever('particle', 'D50 particle size', 'µm', 1, 8, { fast: -0.12, durab: 0.06, manuf: 0.04, perf: -0.02 }),
      lever('naExcess', 'Sodium excess', '%', 0, 10, { perf: 0.06, fast: 0.05, durab: 0.04, cost: -0.03, safety: -0.03 }),
    ],
    penalty(lv, t) { if (lv.carbon < 2) t.fast -= (2 - lv.carbon) * 0.08; },
    formula(lv) {
      const nb = Math.min(0.45, lv.dopant * 0.14);
      return `Na3V${(2 - nb).toFixed(2)}${lv.dopant > 0 ? 'Nb' : ''}${nb.toFixed(2)}(PO4)3/C`;
    },
    descriptor(lv, c) { return `${c.dopantEl} ${lv.dopant.toFixed(1)} mol% · ${lv.carbon.toFixed(1)} wt% C · ${Math.round(lv.temp)}°C`; },
    elements(lv, c) {
      return [['Na', 0.12], ['V', 0.11 - lv.dopant * 0.02], [c.dopantEl, 0.004 + lv.dopant * 0.015], ['P', 0.16], ['O', 0.42], ['C', 0.02 + lv.carbon * 0.012]];
    },
  });

  L.archetypes = A;
  L.archById = Object.fromEntries(A.map((a) => [a.id, a]));

  const CRITICALITY = { Li: 54, Ni: 61, Co: 86, Mn: 34, Al: 18, O: 8, P: 30, Fe: 20, S: 24, Cl: 18, Br: 38, La: 74, Zr: 52, Ta: 80, In: 90, Y: 78, Si: 16, C: 12, N: 14, F: 46, Na: 14, V: 48, Nb: 60, Ag: 64, W: 82, B: 24, Mg: 22, Ti: 42, Cu: 40, Zn: 32, Se: 36, Mo: 58 };
  L.criticality = CRITICALITY;

  /* ---------- surrogate trait model ---------- */
  function leverObject(arch, rawValues) {
    const lv = {};
    arch.levers.forEach((l, i) => { lv[l.id] = rawValues[i]; });
    if (arch.sanitize) arch.sanitize(lv);
    return lv;
  }
  L.leverObject = leverObject;

  function computeTraits(arch, rawValues, jitter) {
    const t = Object.assign({}, arch.base);
    arch.levers.forEach((l, i) => {
      const norm = clamp((rawValues[i] - l.min) / (l.max - l.min), 0, 1);
      const delta = (norm - 0.5) * 2;
      for (const k in l.eff) t[k] += delta * l.eff[k];
    });
    const lv = leverObject(arch, rawValues);
    if (arch.penalty) arch.penalty(lv, t);
    if (jitter) for (const k in jitter) t[k] += jitter[k];
    for (const k in t) t[k] = clamp(t[k], 0.02, 0.985);
    return t;
  }
  L.computeTraits = computeTraits;

  function computeMetrics(arch, t) {
    const m = {};
    if (arch.energyDirect) {
      m.energy = lerp(arch.energyDirect[0], arch.energyDirect[1], t.perf);
    } else {
      m.capacity = lerp(arch.cap[0], arch.cap[1], t.perf);
      m.voltage = lerp(arch.volt[0], arch.volt[1], clamp(0.62 * t.perf + 0.38 * t.novelty, 0, 1));
      m.energy = m.capacity * m.voltage * arch.packFactor;
    }
    if (arch.cap && arch.energyDirect) m.capacity = lerp(arch.cap[0], arch.cap[1], t.perf);
    if (arch.cond) m.conductivity = lerp(arch.cond[0], arch.cond[1], Math.pow(t.fast, 1.18));
    m.cycle = Math.exp(lerp(Math.log(arch.cycle[0]), Math.log(arch.cycle[1]), t.durab));
    m.chargeMin = lerp(arch.charge[0], arch.charge[1], 1 - t.fast);
    m.cost = lerp(arch.cost[0], arch.cost[1], 1 - t.cost);
    m.sustainability = lerp(arch.sustain[0], arch.sustain[1], t.sustain);
    m.safety = 16 + 80 * t.safety;
    m.manuf = 10 + 88 * t.manuf;
    m.trl = clamp(Math.round(2 + 4.2 * t.manuf), 2, 6);
    m.novelty = clamp(16 + 70 * t.novelty + (1 - t.manuf) * 8, 5, 99);
    m.density = lerp(arch.density[0], arch.density[1], clamp((t.perf + t.manuf) / 2, 0, 1));
    m.tapDensity = lerp(arch.tap[0], arch.tap[1], clamp(t.manuf * 0.7 + t.perf * 0.3, 0, 1));
    m.surfaceArea = clamp(3.2 + 26 * (1 - t.manuf) * (0.55 + t.fast * 0.65), 2, 38);
    m.energy = clamp(m.energy, 150, 560);
    m.cycle = clamp(m.cycle, 220, 7200);
    m.chargeMin = clamp(m.chargeMin, 11, 58);
    m.cost = clamp(m.cost, 46, 146);
    m.sustainability = clamp(m.sustainability, 20, 90);
    return m;
  }
  L.computeMetrics = computeMetrics;

  function potentialOf(m) {
    const en = clamp((m.energy - 150) / (560 - 150), 0, 1);
    // durability value saturates beyond 4,500 cycles; long-life Na-ion / olivine do not dominate the whole portfolio
    const cy = clamp((Math.log(m.cycle) - Math.log(300)) / (Math.log(4500) - Math.log(300)), 0, 1);
    const ch = clamp((60 - m.chargeMin) / (60 - 11), 0, 1);
    const co = clamp((146 - m.cost) / (146 - 46), 0, 1);
    const su = clamp((m.sustainability - 20) / 70, 0, 1);
    const ma = m.manuf / 100;
    const sf = m.safety / 100;
    return 100 * (0.40 * en + 0.16 * cy + 0.10 * ch + 0.14 * co + 0.11 * su + 0.05 * ma + 0.04 * sf);
  }
  L.potentialOf = potentialOf;

  L.roundMetrics = function (m) {
    const r = Object.assign({}, m);
    r.energy = round(r.energy, 1);
    r.cycle = Math.round(r.cycle / 10) * 10;
    r.chargeMin = round(r.chargeMin, 1);
    r.cost = round(r.cost, 1);
    r.sustainability = Math.round(r.sustainability);
    r.safety = Math.round(r.safety);
    r.manuf = Math.round(r.manuf);
    r.novelty = Math.round(r.novelty);
    if (r.capacity != null) r.capacity = round(r.capacity, 0);
    if (r.voltage != null) r.voltage = round(r.voltage, 2);
    if (r.conductivity != null) r.conductivity = round(r.conductivity, 2);
    r.density = round(r.density, 2);
    r.tapDensity = round(r.tapDensity, 2);
    r.surfaceArea = round(r.surfaceArea, 1);
    return r;
  };

  /* ---------- candidate utilities ---------- */
  function makeDescriptorForVirtual(arch, raw, dopantEl, coatingName) {
    const lv = leverObject(arch, raw);
    return arch.descriptor(lv, { dopantEl, coatingName });
  }
  L.makeDescriptorForVirtual = makeDescriptorForVirtual;

  L.computeVirtual = function (classId, rawValues, dopantEl, coatingName) {
    const arch = L.archById[classId];
    const lv = leverObject(arch, rawValues);
    const raw = arch.levers.map((l) => lv[l.id]);
    const t = computeTraits(arch, raw, null);
    const m = L.roundMetrics(computeMetrics(arch, t));
    return {
      traits: t, metrics: m, potential: potentialOf(m),
      formula: arch.formula(lv, { dopantEl, coatingName }),
      descriptor: arch.descriptor(lv, { dopantEl, coatingName }),
    };
  };

  /* ---------- historical experiment design ---------- */
  const LABS = [
    'Lab 01 · Cambridge, MA', 'Lab 02 · Kyoto', 'Lab 03 · Zürich', 'Lab 04 · Basel',
    'Lab 05 · Seoul', 'Lab 06 · Bengaluru', 'Lab 07 · Munich', 'Lab 08 · Toronto',
    'Lab 09 · Shanghai', 'Lab 10 · Grenoble', 'Lab 11 · Austin', 'Lab 12 · Stockholm',
  ];
  const EXP_TYPES = {
    Cathode: [
      ['Coin-cell formation', 46, 95, 10, 18], ['Galvanostatic cycling', 62, 118, 21, 35],
      ['Rate-capability test', 54, 104, 14, 24], ['Rietveld XRD', 48, 82, 7, 12],
      ['Cryo-TEM interface study', 128, 196, 18, 30], ['Pouch-cell validation', 280, 460, 35, 55],
    ],
    Anode: [
      ['Coin-cell half-cell', 52, 96, 12, 20], ['First-cycle efficiency', 58, 112, 16, 26],
      ['In-situ dilatometry', 92, 150, 18, 28], ['Pouch-cell cycling', 300, 470, 36, 56],
      ['Cryo-TEM interface study', 126, 190, 18, 30],
    ],
    Electrolyte: [
      ['Pellet ionic conductivity', 42, 78, 8, 14], ['Critical current density', 64, 112, 14, 24],
      ['Li symmetric cycling', 72, 128, 18, 30], ['XPS interface analysis', 86, 138, 10, 16],
      ['Pouch-cell validation', 290, 470, 36, 56],
    ],
  };
  const OUTCOMES = ['Consistent', 'Consistent', 'Consistent', 'Consistent', 'Above prediction', 'Above prediction', 'Inconclusive', 'Inconclusive', 'Below prediction'];

  function outcomeFor(z) {
    if (z >= 0.95) return 'Above prediction';
    if (z <= -1.0) return 'Below prediction';
    if (Math.abs(z) <= 0.58) return 'Consistent';
    return 'Inconclusive';
  }

  L.outcomeFor = outcomeFor;

  L.recomputeCandidate = function (c) {
    const priorE = c.priorEnergy, sigE = c.priorSigmaE;
    const logPriorC = Math.log(c.priorCycle), sigLogPrior = c.priorSigmaLog;
    let eNum = priorE / (sigE * sigE), eDen = 1 / (sigE * sigE);
    let cNum = logPriorC / (sigLogPrior * sigLogPrior), cDen = 1 / (sigLogPrior * sigLogPrior);
    c.obs.forEach((o) => {
      const se = o.energySigma || 0.045 * c.trueEnergy;
      const sc = o.cycleSigmaLog || 0.085;
      eNum += o.energyObs / (se * se); eDen += 1 / (se * se);
      cNum += Math.log(o.cycleObs) / (sc * sc); cDen += 1 / (sc * sc);
    });
    c.energy = eNum / eDen;
    c.energySigma = Math.sqrt(1 / eDen);
    c.cycle = Math.exp(cNum / cDen);
    c.cycleSigma = c.cycle * (Math.exp(Math.sqrt(1 / cDen)) - 1);
    c.evidenceCount = c.obs.length;
    const n = c.obs.length;
    let status;
    if (n === 0) status = 'Predicted';
    else {
      const zs = c.obs.map((o) => o.z);
      const meanZ = zs.reduce((a, b) => a + b, 0) / n;
      const below = c.obs.filter((o) => o.outcome === 'Below prediction').length;
      const positive = c.obs.filter((o) => o.outcome === 'Consistent' || o.outcome === 'Above prediction').length;
      const allConsistent = c.obs.filter((o) => o.outcome === 'Consistent').length;
      if (below > 0 && positive > 0) status = 'Contested';
      else if (below > 0 && positive === 0) status = 'Underperforming';
      else if (meanZ < -0.72) status = 'Underperforming';
      else if ((n >= 3 && positive >= Math.max(2, Math.ceil(n * 0.62))) || (n === 2 && allConsistent === 2)) status = 'Validated';
      else status = 'Screened';
    }
    c.status = status;
    const conf = 100 * (0.52 * (1 - c.energySigma / c.priorSigmaE) + 0.48 * (1 - Math.exp(-n / 2.2)));
    c.confidence = clamp(Math.round(conf - (status === 'Contested' ? 18 : 0) - (status === 'Underperforming' ? 8 : 0)), 0, 98);
    c.potential = round(potentialOf({ energy: c.energy, cycle: c.cycle, chargeMin: c.chargeMin, cost: c.cost, sustainability: c.sustainability, manuf: c.manuf, safety: c.safety }), 1);
    c.leadScore = round(c.potential * (0.86 + 0.14 * c.confidence / 100) + (status === 'Validated' ? 4.5 : 0) - (status === 'Underperforming' ? 12 : 0) - (status === 'Contested' ? 5 : 0), 2);
  };

  /* ---------- main universe generation ---------- */
  L.buildUniverse = function () {
    const rng = L.mulberry32(20261230);
    const counts = { LRO: 1900, LRL: 900, SPN: 700, DRX: 800, OLV: 900, SUL: 800, OXE: 650, HAL: 450, SCA: 900, LMA: 550, NAL: 750, NPA: 700 };
    const candidates = [];
    let idx = 0;

    A.forEach((arch) => {
      for (let k = 0; k < counts[arch.id]; k++) {
        idx++;
        const frontier = rng() < 0.22; // explore promising regions more densely, while keeping the broad random universe
        let raw = arch.levers.map((l) => {
          const eff = l.eff;
          const benefit = 1.2 * (eff.perf || 0) + 1.0 * (eff.durab || 0) + 0.7 * (eff.cost || 0) + 0.5 * (eff.sustain || 0) + 0.4 * (eff.fast || 0) - 0.15 * (eff.manuf || 0) - 0.15 * (eff.safety || 0);
          let u;
          if (!frontier) u = (rng() + rng() + rng()) / 3;
          else if (benefit > 0.02) u = 1 - (rng() + rng()) / 2;
          else if (benefit < -0.02) u = (rng() + rng()) / 2;
          else u = rng();
          return l.min + (l.max - l.min) * u;
        });
        let lv = leverObject(arch, raw);
        // write sanitized lever values back so composition, formula and traits agree
        raw = arch.levers.map((l) => lv[l.id]);
        const dopantEl = L.pick(rng, arch.dopants || ['Ta']);
        const coatingName = L.pick(rng, arch.coatings || ['Li₃PO₄']);
        const priorTraits = computeTraits(arch, raw, null);
        const priorMetrics = L.roundMetrics(computeMetrics(arch, priorTraits));
        // latent model error: mostly well-behaved, with a heavy-tailed minority that the surrogate misses
        const scale = rng() < 0.26 ? 1.95 : 0.92;
        const jitter = { perf: L.randn(rng) * 0.075 * scale, durab: L.randn(rng) * 0.085 * scale, fast: L.randn(rng) * 0.06 * scale, cost: L.randn(rng) * 0.05 * scale, sustain: L.randn(rng) * 0.045 * scale, manuf: L.randn(rng) * 0.045 * scale, safety: L.randn(rng) * 0.05 * scale, novelty: L.randn(rng) * 0.05 };
        const trueTraits = computeTraits(arch, raw, jitter);
        const trueMetrics = L.roundMetrics(computeMetrics(arch, trueTraits));
        const elementsRaw = arch.elements(lv, { dopantEl, coatingName });
        const totalE = elementsRaw.reduce((s, e) => s + e[1], 0);
        const elements = elementsRaw.map(([el, f]) => ({ el, frac: f / totalE }));
        const supplyRisk = elements.reduce((s, e) => s + (CRITICALITY[e.el] || 30) * e.frac, 0);
        const c = {
          idx, id: 'NVL-' + String(1000 + idx * 7 + (idx % 97)).padStart(5, '0'),
          classId: arch.id, className: arch.name, shortClass: arch.short, role: arch.role, color: arch.color,
          motif: arch.motif, structureType: arch.structureType, spaceGroup: arch.spaceGroup, lattice: arch.lattice,
          formula: arch.formula(lv, { dopantEl, coatingName }),
          descriptor: arch.descriptor(lv, { dopantEl, coatingName }),
          dopantEl, coatingName, coatingEl: coatingName.replace(/[^A-Za-z]/g, '').slice(0, 2),
          leverRaw: raw.slice(), lv,
          priorTraits, trueTraits, priorMetrics, trueMetrics,
          priorEnergy: priorMetrics.energy, trueEnergy: trueMetrics.energy,
          priorCycle: priorMetrics.cycle, trueCycle: trueMetrics.cycle,
          priorSigmaE: Math.max(8, priorMetrics.energy * 0.048),
          priorSigmaLog: 0.092,
          // posterior fields start at prior
          energy: priorMetrics.energy, cycle: priorMetrics.cycle,
          energySigma: Math.max(8, priorMetrics.energy * 0.048), cycleSigma: 0,
          chargeMin: priorMetrics.chargeMin, cost: priorMetrics.cost, sustainability: priorMetrics.sustainability,
          safety: priorMetrics.safety, manuf: priorMetrics.manuf, novelty: priorMetrics.novelty, trl: priorMetrics.trl,
          capacity: priorMetrics.capacity, voltage: priorMetrics.voltage, conductivity: priorMetrics.conductivity,
          density: priorMetrics.density, tapDensity: priorMetrics.tapDensity, surfaceArea: priorMetrics.surfaceArea,
          elements, supplyRisk: round(supplyRisk, 0),
          obs: [], evidenceCount: 0, status: 'Predicted', confidence: 0,
        };
        c.cycleSigma = c.cycle * (Math.exp(c.priorSigmaLog) - 1);
        c.potential = round(potentialOf(c.priorMetrics), 1);
        c.leadScore = round(c.potential * 0.86, 2);
        // 3D universe position: cluster centroid + trait-driven offsets + small jitter
        const t = priorTraits;
        c.u = [
          arch.cluster[0] + (t.perf - 0.5) * 0.86 + (t.fast - 0.5) * 0.32 + (rng() - 0.5) * 0.26,
          arch.cluster[1] + (t.durab - 0.5) * 0.84 + (t.safety - 0.5) * 0.26 + (rng() - 0.5) * 0.26,
          arch.cluster[2] + (t.cost - 0.5) * 0.62 + (t.sustain - 0.5) * 0.40 + (rng() - 0.5) * 0.26,
        ];
        // literal property axes position
        const nx = clamp((c.energy - 180) / (560 - 180), 0, 1);
        const ny = clamp((Math.log(c.cycle) - Math.log(250)) / (Math.log(7200) - Math.log(250)), 0, 1);
        const nz = clamp((c.sustainability / 100) * 0.55 + clamp((140 - c.cost) / 90, 0, 1) * 0.45, 0, 1);
        c.p3 = [nx * 3.5 - 1.75, ny * 3.5 - 1.75, nz * 3.5 - 1.75];
        candidates.push(c);
      }
    });

    L.candidates = candidates;
    L.candidateById = new Map(candidates.map((c) => [c.id, c]));

    /* ----- select 640 experimentally probed candidates (stratified across classes) and allocate 2,500 experiments ----- */
    const totalTarget = 640;
    const allocations = {};
    let allocSum = 0;
    A.forEach((a) => { allocations[a.id] = Math.max(20, Math.round(totalTarget * counts[a.id] / 10000)); allocSum += allocations[a.id]; });
    let allocDiff = totalTarget - allocSum;
    let ai = 0;
    while (allocDiff !== 0) {
      const id = A[ai % A.length].id;
      if (allocDiff > 0) { allocations[id]++; allocDiff--; }
      else if (allocations[id] > 20) { allocations[id]--; allocDiff++; }
      ai++;
    }
    const tested = [];
    A.forEach((a) => {
      const arr = candidates.filter((c) => c.classId === a.id).map((c) => ({
        c,
        key: Math.pow(c.potential / 100, 2.6) * 1.7 + c.novelty / 260 + rng() * 0.55,
      })).sort((x, y) => y.key - x.key);
      arr.slice(0, allocations[a.id]).forEach((r) => tested.push(r.c));
    });
    const expCounts = new Map(tested.map((c) => [c.id, 1]));
    const pickWeights = tested.map((c) => Math.pow(c.potential / 100, 2.1) + 0.35 + c.novelty / 260);
    let remaining = 2500 - tested.length;
    let guard = 0;
    while (remaining > 0 && guard < 100000) {
      guard++;
      const c = L.weightedPick(rng, tested, pickWeights.map((w, i) => (expCounts.get(tested[i].id) >= 7 ? 0 : w)));
      expCounts.set(c.id, expCounts.get(c.id) + 1);
      remaining--;
    }

    const experiments = [];
    const start = new Date(2024, 0, 15).getTime();
    const spanDays = Math.floor((new Date(2026, 11, 12).getTime() - start) / 86400000);
    tested.forEach((c) => {
      const n = expCounts.get(c.id) || 1;
      for (let j = 0; j < n; j++) {
        const types = EXP_TYPES[c.role] || EXP_TYPES.Cathode;
        const type = L.pick(rng, types);
        const costK = round(lerp(type[1], type[2], rng()), 0);
        const days = Math.round(lerp(type[3], type[4], rng()));
        const obsSigmaE = c.trueEnergy * 0.045;
        const obsSigmaClog = 0.085;
        const eObs = c.trueEnergy + L.randn(rng) * obsSigmaE;
        const cObs = c.trueCycle * Math.exp(L.randn(rng) * obsSigmaClog);
        const zE = (eObs - c.priorEnergy) / Math.sqrt(c.priorSigmaE * c.priorSigmaE + obsSigmaE * obsSigmaE);
        const zC = (Math.log(cObs) - Math.log(c.priorCycle)) / Math.sqrt(c.priorSigmaLog * c.priorSigmaLog + obsSigmaClog * obsSigmaClog);
        const z = 0.62 * zE + 0.38 * zC;
        const dateMs = start + Math.floor(rng() * spanDays) * 86400000;
        const obs = {
          id: null, candidateId: c.id, date: new Date(dateMs).toISOString().slice(0, 10),
          lab: L.pick(rng, LABS), type: type[0], costK, durationDays: days,
          energyObs: round(eObs, 1), cycleObs: Math.round(cObs / 10) * 10,
          energySigma: obsSigmaE, cycleSigmaLog: obsSigmaClog,
          z: round(z, 2), zEnergy: round(zE, 2), zCycle: round(zC, 2),
          outcome: outcomeFor(z), simulated: true,
        };
        c.obs.push(obs);
        experiments.push(obs);
      }
    });
    experiments.sort((a, b) => (a.date < b.date ? -1 : 1));
    experiments.forEach((e, i) => { e.id = 'NVL-E-' + String(i + 1).padStart(4, '0'); });
    // ensure deterministic display order of each candidate's observations by date
    candidates.forEach((c) => c.obs.sort((a, b) => (a.date < b.date ? -1 : 1)));
    candidates.forEach((c) => { if (c.obs.length) L.recomputeCandidate(c); });

    L.experiments = experiments;
    L.rankedTested = tested;
    return candidates;
  };

  /* ---------- commercial model ---------- */
  L.segments = [
    {
      id: 'ev-premium', name: 'EV · Premium', short: 'EV Premium', price: 118, scaleGWh: 18,
      note: 'High-energy cells for premium electric vehicles. Performance outweighs unit cost.',
      reqs: [
        { key: 'energy', label: 'Energy density', target: 400, unit: 'Wh/kg', dir: 'gte', weight: 0.28 },
        { key: 'cycle', label: 'Cycle life', target: 1200, unit: 'cycles', dir: 'gte', weight: 0.19 },
        { key: 'chargeMin', label: '10–80% charge', target: 18, unit: 'min', dir: 'lte', weight: 0.13 },
        { key: 'cost', label: 'Pack cost', target: 85, unit: '$/kWh', dir: 'lte', weight: 0.18 },
        { key: 'sustainability', label: 'Sustainability', target: 60, unit: '/100', dir: 'gte', weight: 0.11 },
        { key: 'trl', label: 'Maturity', target: 4, unit: 'TRL', dir: 'gte', weight: 0.11 },
      ],
    },
    {
      id: 'ev-mass', name: 'EV · Mass market', short: 'Mass EV', price: 96, scaleGWh: 30,
      note: 'Cost, durability and supply resilience dominate. Energy density is sufficient, not maximal.',
      reqs: [
        { key: 'energy', label: 'Energy density', target: 330, unit: 'Wh/kg', dir: 'gte', weight: 0.21 },
        { key: 'cycle', label: 'Cycle life', target: 1800, unit: 'cycles', dir: 'gte', weight: 0.23 },
        { key: 'chargeMin', label: '10–80% charge', target: 22, unit: 'min', dir: 'lte', weight: 0.11 },
        { key: 'cost', label: 'Pack cost', target: 70, unit: '$/kWh', dir: 'lte', weight: 0.22 },
        { key: 'sustainability', label: 'Sustainability', target: 65, unit: '/100', dir: 'gte', weight: 0.13 },
        { key: 'trl', label: 'Maturity', target: 5, unit: 'TRL', dir: 'gte', weight: 0.10 },
      ],
    },
    {
      id: 'grid', name: 'Stationary storage', short: 'Grid', price: 72, scaleGWh: 20,
      note: 'Cycle life and levelized cost are decisive. Sodium-ion and polyanion chemistries can win here.',
      reqs: [
        { key: 'energy', label: 'Energy density', target: 180, unit: 'Wh/kg', dir: 'gte', weight: 0.10 },
        { key: 'cycle', label: 'Cycle life', target: 5000, unit: 'cycles', dir: 'gte', weight: 0.31 },
        { key: 'chargeMin', label: '10–80% charge', target: 45, unit: 'min', dir: 'lte', weight: 0.06 },
        { key: 'cost', label: 'Pack cost', target: 56, unit: '$/kWh', dir: 'lte', weight: 0.27 },
        { key: 'sustainability', label: 'Sustainability', target: 70, unit: '/100', dir: 'gte', weight: 0.17 },
        { key: 'trl', label: 'Maturity', target: 5, unit: 'TRL', dir: 'gte', weight: 0.09 },
      ],
    },
    {
      id: 'evtol', name: 'eVTOL · Defense', short: 'eVTOL', price: 190, scaleGWh: 2.2,
      note: 'Power-to-weight is paramount. High price tolerance, low volume, stringent safety.',
      reqs: [
        { key: 'energy', label: 'Energy density', target: 440, unit: 'Wh/kg', dir: 'gte', weight: 0.34 },
        { key: 'cycle', label: 'Cycle life', target: 800, unit: 'cycles', dir: 'gte', weight: 0.14 },
        { key: 'chargeMin', label: '10–80% charge', target: 15, unit: 'min', dir: 'lte', weight: 0.19 },
        { key: 'cost', label: 'Pack cost', target: 120, unit: '$/kWh', dir: 'lte', weight: 0.08 },
        { key: 'sustainability', label: 'Sustainability', target: 50, unit: '/100', dir: 'gte', weight: 0.07 },
        { key: 'trl', label: 'Maturity', target: 3, unit: 'TRL', dir: 'gte', weight: 0.18 },
      ],
    },
    {
      id: 'consumer', name: 'Consumer electronics', short: 'Consumer', price: 112, scaleGWh: 6,
      note: 'Energy density and fast charge at moderate durability. Mature manufacturing is required.',
      reqs: [
        { key: 'energy', label: 'Energy density', target: 380, unit: 'Wh/kg', dir: 'gte', weight: 0.30 },
        { key: 'cycle', label: 'Cycle life', target: 800, unit: 'cycles', dir: 'gte', weight: 0.15 },
        { key: 'chargeMin', label: '10–80% charge', target: 25, unit: 'min', dir: 'lte', weight: 0.17 },
        { key: 'cost', label: 'Pack cost', target: 95, unit: '$/kWh', dir: 'lte', weight: 0.12 },
        { key: 'sustainability', label: 'Sustainability', target: 55, unit: '/100', dir: 'gte', weight: 0.08 },
        { key: 'trl', label: 'Maturity', target: 5, unit: 'TRL', dir: 'gte', weight: 0.18 },
      ],
    },
  ];
  L.segmentById = Object.fromEntries(L.segments.map((s) => [s.id, s]));

  L.getCommercial = function (c, segId) {
    const seg = L.segmentById[segId] || L.segments[0];
    let fitW = 0, fitSum = 0, passCount = 0;
    const checks = seg.reqs.map((r) => {
      const v = c[r.key];
      const pass = r.dir === 'gte' ? v >= r.target : v <= r.target;
      const ratio = r.dir === 'gte' ? v / r.target : r.target / v;
      const sat = clamp(ratio, 0, 1.1) / 1.1;
      if (pass) passCount++;
      fitW += r.weight;
      fitSum += sat * r.weight;
      let gap;
      if (r.dir === 'gte') gap = v - r.target;
      else gap = r.target - v;
      return { key: r.key, label: r.label, target: r.target, unit: r.unit, dir: r.dir, value: v, pass, ratio, gap };
    });
    const fit = fitSum / fitW;
    const price = seg.price;
    const margin = Math.max(3, price - c.cost);
    const marginRatio = margin / price;
    const econScore = clamp(marginRatio * 2.5, 0, 1);
    const supplyRisk = c.supplyRisk;
    const commercialScore = 100 * (0.42 * fit + 0.17 * c.manuf / 100 + 0.14 * (1 - supplyRisk / 100) + 0.13 * econScore + 0.14 * c.confidence / 100);
    const years = 6.7, discount = 0.68;
    const capex = seg.scaleGWh * 28; // $M per GWh
    const grossValue = margin * seg.scaleGWh * 1e6 * years * discount;
    const preRisk = (grossValue - capex * 0.35 * 1e6) / 1e9;
    const pos = clamp(0.12 + 0.28 * (c.confidence / 100) + 0.18 * fit + 0.10 * (c.manuf / 100) + 0.07 * (1 - supplyRisk / 100), 0.07, 0.84);
    const npv50 = Math.max(0.02, preRisk) * pos;
    const unc = 0.35 + 0.30 * (1 - c.confidence / 100);
    const npv10 = Math.max(0.01, npv50 * (1 - unc * 0.62));
    const npv90 = npv50 * (1 + unc * 0.9);
    const co2e = 20 + 80 * (1 - c.sustainability / 100);
    const timeToSOP = Math.max(1.2, 4.6 - c.trl * 0.38 - (c.confidence / 100) * 0.4 + (c.role === 'Electrolyte' ? 0.5 : 0));
    const rawShare = clamp(0.40 + 0.16 * supplyRisk / 100, 0.38, 0.62);
    const costStack = [
      { label: 'Raw materials', value: c.cost * rawShare },
      { label: 'Processing', value: c.cost * 0.22 },
      { label: 'Cell manufacturing', value: c.cost * 0.20 },
      { label: 'Logistics & overhead', value: c.cost * Math.max(0.02, 1 - rawShare - 0.42) },
    ];
    return {
      segId: seg.id, fit, checks, passCount, reqCount: seg.reqs.length, commercialScore: round(commercialScore, 1),
      margin: round(margin, 1), marginPct: marginRatio, price, scaleGWh: seg.scaleGWh, capexM: capex,
      pos, npv50, npv10, npv90, co2e, timeToSOP, costStack, supplyRisk, econScore,
    };
  };

  L.computePareto = function () {
    // ε-Pareto frontier across five competing objectives:
    // energy ↑, cycle life ↑, 10–80% charge time ↓, pack cost ↓, sustainability ↑.
    // Objectives are rounded to practical resolution to suppress near-duplicate points.
    const eps = { energy: 18, logCycle: 0.18, charge: 3, cost: 4, sustain: 4 };
    const q = (c) => ({
      energy: Math.floor(c.energy / eps.energy),
      cycle: Math.floor(Math.log(c.cycle) / eps.logCycle),
      charge: Math.floor(c.chargeMin / eps.charge),
      cost: Math.floor(c.cost / eps.cost),
      sustain: Math.floor(c.sustainability / eps.sustain),
    });
    const arr = L.candidates.map((c) => ({ c, q: q(c) })).sort((a, b) => b.q.energy - a.q.energy || b.q.cycle - a.q.cycle);
    const front = [];
    for (let k = 0; k < arr.length; k++) {
      const x = arr[k];
      let dominated = false;
      for (let j = 0; j < front.length; j++) {
        const y = front[j];
        if (y.q.energy >= x.q.energy && y.q.cycle >= x.q.cycle && y.q.charge <= x.q.charge && y.q.cost <= x.q.cost && y.q.sustain >= x.q.sustain) { dominated = true; break; }
      }
      if (!dominated) front.push(x);
    }
    L.pareto = front.map((x) => x.c);
    L.paretoIds = new Set(L.pareto.map((c) => c.id));
    return L.pareto;
  };

  L.computeStats = function () {
    const cs = L.candidates;
    const exp = L.experiments;
    let validated = 0, contested = 0, under = 0, screened = 0, predicted = 0, tested = 0;
    cs.forEach((c) => {
      if (c.obs.length) tested++;
      if (c.status === 'Validated') validated++;
      else if (c.status === 'Contested') contested++;
      else if (c.status === 'Underperforming') under++;
      else if (c.status === 'Screened') screened++;
      else predicted++;
    });
    const spendM = exp.reduce((s, e) => s + e.costK, 0) / 1000;
    const leads = cs.filter((c) => c.status !== 'Underperforming' && c.status !== 'Contested')
      .slice().sort((a, b) => b.leadScore - a.leadScore).slice(0, 24);
    const conf = leads.reduce((s, c) => s + c.confidence, 0) / leads.length;
    const top5Npv = leads.slice(0, 5).reduce((s, c) => s + L.getCommercial(c, 'ev-premium').npv50, 0);
    const top10Npv = leads.slice(0, 10).reduce((s, c) => s + L.getCommercial(c, 'ev-premium').npv50, 0);
    // class portfolio
    const byClass = A.map((a) => {
      const arr = cs.filter((c) => c.classId === a.id);
      const exps = exp.filter((e) => L.candidateById.get(e.candidateId).classId === a.id);
      const spend = exps.reduce((s, e) => s + e.costK, 0) / 1000;
      const val = arr.filter((c) => c.status === 'Validated').length;
      const top = arr.slice().sort((x, y) => y.leadScore - x.leadScore)[0];
      return { arch: a, count: arr.length, expCount: exps.length, spendM: spend, validated: val, top };
    });
    return {
      total: cs.length, tested, untestedPct: 100 * (1 - tested / cs.length), validated, contested, under, screened, predicted,
      experiments: exp.length, spendM, budgetM: 950, pubs: L.publications.length, leads, confidence: conf, top5Npv, top10Npv, byClass,
    };
  };
})();
