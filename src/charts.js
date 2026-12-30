/* ============================================================
   LATTICE · lightweight SVG chart primitives (no libraries)
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;

  function pathFrom(values, x, y) {
    return values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  }

  function sparkline(values, opts = {}) {
    const w = opts.w || 120, h = opts.h || 36, pad = 3;
    const min = opts.min != null ? opts.min : Math.min(...values);
    const max = opts.max != null ? opts.max : Math.max(...values);
    const span = max - min || 1;
    const x = (i) => pad + i / Math.max(1, values.length - 1) * (w - pad * 2);
    const y = (v) => h - pad - (v - min) / span * (h - pad * 2);
    const col = opts.color || '#9DF2C6';
    const d = pathFrom(values, x, y);
    const area = `${d} L${x(values.length - 1).toFixed(1)},${h - pad} L${x(0).toFixed(1)},${h - pad} Z`;
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      ${opts.fill !== false ? `<path d="${area}" fill="${col}" opacity=".12"/>` : ''}
      <path d="${d}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${x(values.length - 1).toFixed(1)}" cy="${y(values[values.length - 1]).toFixed(1)}" r="2.4" fill="${col}"/>
    </svg>`;
  }

  function lineChart(series, opts = {}) {
    const w = opts.width || 560, h = opts.height || 230;
    const m = { l: 44, r: 18, t: 18, b: 30 };
    const labels = opts.labels || [];
    const all = series.reduce((a, s) => a.concat(s.values), []);
    let yMin = opts.yMin != null ? opts.yMin : Math.min(...all);
    let yMax = opts.yMax != null ? opts.yMax : Math.max(...all);
    if (yMin > 0 && yMin < yMax * 0.5) yMin = 0;
    const pad = (yMax - yMin || 1) * 0.12;
    yMax += pad; if (yMin !== 0) yMin -= pad * 0.4;
    const n = Math.max(...series.map((s) => s.values.length));
    const x = (i) => m.l + (n <= 1 ? 0 : i / (n - 1)) * (w - m.l - m.r);
    const y = (v) => m.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (h - m.t - m.b);
    const ticks = 4;
    let grid = '';
    for (let i = 0; i <= ticks; i++) {
      const v = yMin + (yMax - yMin) * i / ticks;
      const yy = y(v);
      grid += `<line x1="${m.l}" x2="${w - m.r}" y1="${yy}" y2="${yy}" stroke="rgba(157,242,198,.09)" stroke-width="1"/>`;
      grid += `<text x="${m.l - 8}" y="${yy + 3.5}" text-anchor="end" class="ch-tick">${opts.yFmt ? opts.yFmt(v) : Math.round(v)}</text>`;
    }
    if (opts.yLabel) grid += `<text x="10" y="${m.t - 6}" class="ch-axis-label">${opts.yLabel}</text>`;
    labels.forEach((lb, i) => {
      if (labels.length > 8 && i % 2 === 1 && i !== labels.length - 1) return;
      grid += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" class="ch-tick">${lb}</text>`;
    });
    let paths = '';
    series.forEach((s) => {
      const d = s.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
      if (s.fill) {
        const area = `${d} L${x(s.values.length - 1).toFixed(1)},${y(yMin).toFixed(1)} L${x(0).toFixed(1)},${y(yMin).toFixed(1)} Z`;
        paths += `<path d="${area}" fill="${s.color}" opacity="${s.fillOpacity || 0.1}"/>`;
      }
      paths += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.2}" stroke-linecap="round" stroke-linejoin="round" ${s.dashed ? 'stroke-dasharray="5 5"' : ''}/>`;
      s.values.forEach((v, i) => {
        if (s.dots === false || s.values.length > 14) return;
        paths += `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${s.dotR || 3}" fill="#071512" stroke="${s.color}" stroke-width="1.8"/>`;
      });
      const last = s.values.length - 1;
      if (s.endLabel) paths += `<text x="${x(last) + 7}" y="${y(s.values[last]) + 3}" class="ch-endlabel" fill="${s.color}">${s.endLabel}</text>`;
    });
    let legend = '';
    if (opts.legend !== false) {
      let lx = m.l;
      series.forEach((s) => {
        legend += `<line x1="${lx}" x2="${lx + 16}" y1="${h - 2}" y2="${h - 2}" stroke="${s.color}" stroke-width="2.4" ${s.dashed ? 'stroke-dasharray="4 4"' : ''}/><text x="${lx + 22}" y="${h + 2}" class="ch-legend">${s.name}</text>`;
        lx += 32 + s.name.length * 6.2;
      });
    }
    return `<svg class="chart-svg" viewBox="0 0 ${w} ${h + (opts.legend !== false ? 12 : 0)}" role="img" aria-label="${L.escapeHTML(opts.aria || 'Line chart')}">
      ${grid}${paths}${legend}
    </svg>`;
  }

  function radarChart(labels, series, opts = {}) {
    const w = opts.width || 330, h = opts.height || 280;
    const cx = w / 2, cy = h / 2 + 2, R = Math.min(w, h) * 0.33;
    const n = labels.length;
    const angle = (i) => -Math.PI / 2 + i * Math.PI * 2 / n;
    const pt = (i, r) => [cx + Math.cos(angle(i)) * R * r, cy + Math.sin(angle(i)) * R * r];
    let out = '';
    for (let ring = 1; ring <= 4; ring++) {
      const pts = labels.map((_, i) => pt(i, ring / 4).map((v) => v.toFixed(1)).join(',')).join(' ');
      out += `<polygon points="${pts}" fill="none" stroke="rgba(157,242,198,${ring === 4 ? 0.16 : 0.08})" stroke-width="1"/>`;
    }
    labels.forEach((lb, i) => {
      const p = pt(i, 1);
      out += `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="rgba(157,242,198,.08)" stroke-width="1"/>`;
      const lp = pt(i, 1.17);
      const anchor = lp[0] < cx - 2 ? 'end' : lp[0] > cx + 2 ? 'start' : 'middle';
      out += `<text x="${lp[0].toFixed(1)}" y="${(lp[1] + 3).toFixed(1)}" text-anchor="${anchor}" class="ch-radar-label">${lb}</text>`;
    });
    series.forEach((s) => {
      const pts = s.values.map((v, i) => pt(i, L.clamp(v, 0, 1.05)).map((x) => x.toFixed(1)).join(',')).join(' ');
      out += `<polygon points="${pts}" fill="${s.color}" fill-opacity="${s.fillOpacity != null ? s.fillOpacity : 0.13}" stroke="${s.color}" stroke-width="${s.width || 2}" stroke-linejoin="round" ${s.dashed ? 'stroke-dasharray="4 4"' : ''}/>`;
      s.values.forEach((v, i) => {
        const p = pt(i, L.clamp(v, 0, 1.05));
        out += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.7" fill="${s.color}"/>`;
      });
    });
    if (opts.legend !== false) {
      let lx = 14;
      series.forEach((s) => {
        out += `<line x1="${lx}" x2="${lx + 14}" y1="${h - 5}" y2="${h - 5}" stroke="${s.color}" stroke-width="2.2"/><text x="${lx + 19}" y="${h - 2}" class="ch-legend">${s.name}</text>`;
        lx += 32 + s.name.length * 5.8;
      });
    }
    return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${L.escapeHTML(opts.aria || 'Radar chart')}">${out}</svg>`;
  }

  function donut(segments, opts = {}) {
    const size = opts.size || 168, cx = size / 2, cy = size / 2, r = size * 0.36, sw = opts.stroke || size * 0.115;
    const total = segments.reduce((s, x) => s + x.value, 0) || 1;
    const C = 2 * Math.PI * r;
    let off = 0, arcs = '';
    segments.forEach((s) => {
      const frac = s.value / total;
      const len = frac * C;
      arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${sw}" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" stroke-linecap="${opts.gap ? 'round' : 'butt'}"/>`;
      off += len;
    });
    const center = opts.centerTop != null ? `<text x="${cx}" y="${cy + 1}" text-anchor="middle" class="ch-donut-num">${opts.centerTop}</text><text x="${cx}" y="${cy + 19}" text-anchor="middle" class="ch-donut-sub">${opts.centerSub || ''}</text>` : '';
    return `<svg class="chart-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${L.escapeHTML(opts.aria || 'Donut chart')}">${arcs}${center}</svg>`;
  }

  function barsH(items, opts = {}) {
    // items: {label, value, color, display}
    const max = opts.max || Math.max(...items.map((i) => i.value), 1);
    return `<div class="hbar-list">${items.map((i) => `
      <div class="hbar-row">
        <div class="hbar-label">${i.label}</div>
        <div class="hbar-track"><span style="width:${L.clamp(i.value / max * 100, 1.5, 100)}%;background:${i.color || '#9DF2C6'}"></span></div>
        <div class="hbar-val">${i.display != null ? i.display : Math.round(i.value)}</div>
      </div>`).join('')}</div>`;
  }

  L.charts = { sparkline, lineChart, radarChart, donut, barsH, pathFrom };
})();
