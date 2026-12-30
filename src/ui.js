/* ============================================================
   LATTICE · shared UI fragments
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;

  function badge(status) {
    const cls = status === 'Validated' ? 'badge-validated'
      : status === 'Contested' ? 'badge-contested'
      : status === 'Underperforming' ? 'badge-under'
      : status === 'Screened' ? 'badge-screened'
      : 'badge-predicted';
    return `<span class="badge ${cls}">${esc(status)}</span>`;
  }
  function classDot(c) { return `<span class="legend-dot" style="background:${c.color || '#9DF2C6'}"></span>`; }
  function statusDot(status) { return `<span class="legend-dot" style="background:${statusColor(status)}"></span>`; }
  function statusColor(status) {
    return status === 'Validated' ? '#9DF2C6' : status === 'Contested' ? '#FF8E7A' : status === 'Underperforming' ? '#A06A64' : status === 'Screened' ? '#6FD6F2' : '#5E8E83';
  }
  function metricCell(label, value, sub) {
    return `<div class="metric-cell"><div class="kpi-label">${esc(label)}</div><div class="kpi-num" style="font-size:29px;margin-top:7px">${value}</div>${sub ? `<div class="kpi-sub">${sub}</div>` : ''}</div>`;
  }
  function evidenceLabel(n) {
    if (!n) return 'Model only';
    return `${n} simulated run${n > 1 ? 's' : ''}`;
  }
  function confTone(v) { return v >= 70 ? 'var(--mint)' : v >= 40 ? 'var(--amber)' : 'var(--coral)'; }

  function candidateLine(c, opts = {}) {
    return `<div class="cand-main" style="min-width:0">
      <div class="flex center gap-8"><span class="cand-id">${esc(c.id)}</span>${opts.hideBadge ? '' : badge(c.status)}</div>
      <div class="cand-form">${esc(c.formula)}</div>
      <div class="cand-desc">${esc(c.shortClass)} · ${esc(c.descriptor)}</div>
    </div>`;
  }

  L.ui = { badge, classDot, statusDot, statusColor, metricCell, evidenceLabel, confTone, candidateLine };
})();
