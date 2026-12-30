/* ============================================================
   LATTICE · core utilities
   ============================================================ */
(function () {
  'use strict';
  const L = (window.Lattice = window.Lattice || {});

  L.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  L.lerp = (a, b, t) => a + (b - a) * t;
  L.round = (v, d = 0) => {
    const p = Math.pow(10, d);
    return Math.round(v * p) / p;
  };

  L.hashString = function (str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  L.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  L.randn = function (rng) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  };

  L.pick = function (rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  };

  L.weightedPick = function (rng, arr, weights) {
    let total = 0;
    for (let i = 0; i < weights.length; i++) total += Math.max(0, weights[i]);
    let r = rng() * total;
    for (let i = 0; i < arr.length; i++) {
      r -= Math.max(0, weights[i]);
      if (r <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  };

  L.shuffle = function (rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  L.escapeHTML = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  /* ---------- formatting ---------- */
  L.fmt = {
    int: (v) => Math.round(v).toLocaleString('en-US'),
    num: (v, d = 1) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }),
    signed: (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d),
    pct: (v, d = 0) => (v * 100).toFixed(d) + '%',
    usdM: (v) => '$' + (v >= 1000 ? (v / 1000).toFixed(2) + 'B' : v.toFixed(1) + 'M'),
    usdB: (v) => '$' + v.toFixed(2) + 'B',
    usdK: (v) => '$' + Math.round(v) + 'k',
    compact: (v) => {
      if (v >= 1e9) return (v / 1e9).toFixed(1) + 'B';
      if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
      if (v >= 1e3) return (v / 1e3).toFixed(1) + 'k';
      return String(Math.round(v));
    },
  };

  /* ---------- tiny SVG icon set (line icons, 24 viewBox) ---------- */
  const ic = (paths) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

  L.icons = {
    command: ic('<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v4.1M12 16.5v4.1M3.4 12h4.1M16.5 12h4.1"/><circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/>'),
    universe: ic('<circle cx="12" cy="12" r="2.2"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(-28 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(34 12 12)"/><circle cx="19.6" cy="7.8" r="1.1" fill="currentColor" stroke="none"/>'),
    graph: ic('<circle cx="5" cy="7" r="2.2"/><circle cx="18.5" cy="5.5" r="2"/><circle cx="12" cy="12.5" r="2.4"/><circle cx="5.5" cy="18" r="2"/><circle cx="19" cy="18" r="2.2"/><path d="M7.1 6.7l7.1-1M6.2 8.7l4.2 2.5M10.6 14.1l-3.4 2.7M14.2 13.2l3.3 3.5M16.7 6.1l-3.1 4.5M13.7 14.2l3.6 2.7"/>'),
    flask: ic('<path d="M9 3h6M10 3v6.2L4.9 18.4A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.8-2.6L14 9.2V3"/><path d="M7.4 15.2h9.2"/><circle cx="11" cy="18" r=".9" fill="currentColor" stroke="none"/>'),
    hypothesis: ic('<path d="M12 3a6.3 6.3 0 0 0-4.2 11l.9.8V18h6.6v-3.2l.9-.8A6.3 6.3 0 0 0 12 3Z"/><path d="M9.4 21h5.2M9.8 15.5h4.4"/><path d="M10 8.2a2.4 2.4 0 0 1 3.7-.6"/>'),
    experiment: ic('<path d="M4 19V5M4 19h16"/><path d="M7.5 15.5l3.3-3.6 2.6 2 3.1-4.4 2.5 2.3"/><circle cx="7.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="16.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"/>'),
    commercial: ic('<path d="M4 20V9.5M9.3 20V4M14.7 20v-8.2M20 20V7.2"/><path d="M3 20h18"/>'),
    loop: ic('<path d="M20 7.5A8.4 8.4 0 0 0 5.2 6.2L3.5 8.2M4 16.5a8.4 8.4 0 0 0 14.8 1.3l1.7-2"/><path d="M3.5 4v4.2h4.2M20.5 20v-4.2h-4.2"/>'),
    search: ic('<circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.7 15.7L21 21"/>'),
    arrow: ic('<path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5"/>'),
    arrowUp: ic('<path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/>'),
    chevron: ic('<path d="M9 5.5L15.5 12 9 18.5"/>'),
    close: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
    layers: ic('<path d="M12 3.5l9 4.6-9 4.6-9-4.6 9-4.6Z"/><path d="M3 12.2l9 4.6 9-4.6M3 16.2l9 4.6 9-4.6"/>'),
    spark: ic('<path d="M12 2.8l1.9 5.5 5.6 1.9-5.6 1.9L12 17.6l-1.9-5.5-5.6-1.9 5.6-1.9L12 2.8Z"/><path d="M19 16.2l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z"/>'),
    target: ic('<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/>'),
    info: ic('<circle cx="12" cy="12" r="8.8"/><path d="M12 10.5v6M12 7.2v.2"/>'),
    check: ic('<path d="M5 12.5l4.6 4.6L19 6.8"/>'),
    reset: ic('<path d="M4.5 8.5A8 8 0 1 1 4 14"/><path d="M4.5 3.8v4.7h4.7"/>'),
    play: ic('<path d="M8 5.2v13.6L19 12 8 5.2Z"/>'),
    pause: ic('<path d="M8 5v14M16 5v14"/>'),
    cube: ic('<path d="M12 2.8l8 4.5v9.4l-8 4.5-8-4.5V7.3l8-4.5Z"/><path d="M4 7.3l8 4.5 8-4.5M12 11.8v9.4"/>'),
    doc: ic('<path d="M6 2.8h8l4 4V21H6V2.8Z"/><path d="M14 2.8v4h4M8.5 11.5h7M8.5 15h7M8.5 18.2h4.5"/>'),
    print: ic('<path d="M7 8V3h10v5M7 17H4V9h16v8h-3"/><path d="M7 14h10v7H7v-7Z"/>'),
    grid: ic('<rect x="4" y="4" width="6.3" height="6.3" rx="1"/><rect x="13.7" y="4" width="6.3" height="6.3" rx="1"/><rect x="4" y="13.7" width="6.3" height="6.3" rx="1"/><rect x="13.7" y="13.7" width="6.3" height="6.3" rx="1"/>'),
    plus: ic('<path d="M12 5v14M5 12h14"/>'),
    filter: ic('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  };
})();
