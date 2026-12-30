/* ============================================================
   LATTICE · View 07 — Commercial Viability Intelligence
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;
  const esc = L.escapeHTML;
  const { badge } = L.ui;

  function initState() {
    if (!L.state.commercial) L.state.commercial = { segment: 'ev-premium', selectedId: null };
  }
  function rank(segId) {
    const out = L.candidates.map((c) => {
      const cm = L.getCommercial(c, segId);
      return { c, cm };
    }).sort((a, b) => b.cm.commercialScore - a.cm.commercialScore);
    return out;
  }
  function fmtVal(key, v) {
    if (key === 'energy') return Math.round(v) + ' Wh/kg';
    if (key === 'cycle') return Math.round(v).toLocaleString() + ' cyc';
    if (key === 'chargeMin') return v.toFixed(0) + ' min';
    if (key === 'cost') return '$' + v.toFixed(0) + '/kWh';
    if (key === 'sustainability') return Math.round(v) + '/100';
    if (key === 'trl') return 'TRL ' + Math.round(v);
    return String(v);
  }
  function riskColor(v) { return v < 35 ? 'var(--mint)' : v < 60 ? 'var(--amber)' : 'var(--coral)'; }

  L.renderCommercial = function () {
    initState();
    const st = L.state, com = st.commercial;
    const seg = L.segmentById[com.segment];
    const list = rank(com.segment);
    if (!com.selectedId || !list.some((x) => x.c.id === com.selectedId)) com.selectedId = list[0].c.id;
    const top = list.slice(0, 12);
    const selected = list.find((x) => x.c.id === com.selectedId) || list[0];
    const kpis = top.slice(0, 5);
    return `<div class="view comm-view">
      <div class="page-head">
        <div>
          <div class="eyebrow"><span class="idx">07</span> Commercial viability intelligence <span class="dim">/</span> From lab to line</div>
          <h1 class="display" style="font-size:46px;margin-top:10px">Great science is not a business <em>until it scales.</em></h1>
          <p class="page-sub">Compare leading candidates on manufacturing feasibility, raw-material exposure, cost, sustainability and market requirements. NPV is an illustrative risk-adjusted option value, never a forecast.</p>
        </div>
        <div class="seg" id="commSeg" role="tablist" aria-label="Market segment">
          ${L.segments.map((s) => `<button class="${s.id === com.segment ? 'active' : ''}" data-comm-seg="${s.id}" role="tab">${esc(s.short)}</button>`).join('')}
        </div>
      </div>

      <div class="card comm-seg-bar">
        <div>
          <div class="eyebrow amber"><span class="idx">SEGMENT</span> ${esc(seg.name)}</div>
          <div class="comm-seg-note" id="commSegNote">${esc(seg.note)}</div>
        </div>
        <div class="comm-seg-facts">
          <div><span>Reference price</span><b>$${seg.price}/kWh</b></div>
          <div><span>Model scale</span><b>${seg.scaleGWh} GWh / yr</b></div>
          <div><span>Requirements</span><b>${seg.reqs.length} gates</b></div>
          <div><span>Top score</span><b>${top[0].cm.commercialScore.toFixed(0)} / 100</b></div>
        </div>
      </div>

      <div class="comm-grid">
        <div class="comm-left">
          <section class="card pad" aria-label="Opportunity matrix">
            <div class="card-head">
              <div><div class="eyebrow"><span class="idx">MATRIX</span> Manufacturing feasibility × option value</div><h2 class="card-title" style="margin-top:5px">Where scale risk meets commercial upside</h2></div>
              <span class="chip">Top ${top.length} · ${esc(seg.short)}</span>
            </div>
            <div id="commMatrix"></div>
          </section>

          <section class="card pad" style="margin-top:16px" aria-label="Requirement heatmap">
            <div class="card-head">
              <div><div class="eyebrow"><span class="idx">GATES</span> Requirement fit</div><h2 class="card-title" style="margin-top:5px">${esc(seg.short)} spec sheet · top ${Math.min(10, top.length)} candidates</h2></div>
              <span class="tiny dim">✓ pass · △ near · ✕ fail</span>
            </div>
            <div id="commTable" class="comm-table-wrap"></div>
          </section>
        </div>
        <aside class="card pad comm-detail-card" id="commDetail" aria-live="polite"></aside>
      </div>
      <div class="note" style="margin-top:14px;max-width:1100px">Commercial model assumptions: 10-year DCF at 10% discount, 6.7-year equivalent production window, segment reference price and annual scale, $28M/GWh capex, 35% capex risk-weighting, technical probability of success derived from evidence confidence and requirement fit. Risk-adjusted NPV = standalone option value before portfolio overlap and cannibalisation; values are illustrative and not additive. Raw-material criticality is an illustrative synthetic index, not an actual supply forecast.</div>
    </div>`;
  };

  L.initCommercial = function () {
    initState();
    const st = L.state, com = st.commercial;
    const root = document.querySelector('.comm-view');
    if (!root) return;

    let list = rank(com.segment);
    if (!com.selectedId) com.selectedId = list[0].c.id;

    function refreshAll() {
      list = rank(com.segment);
      if (!list.some((x) => x.c.id === com.selectedId)) com.selectedId = list[0].c.id;
      renderMatrix(); renderTable(); renderDetail();
    }
    function topList() { return list.slice(0, 12); }
    function selectedItem() { return list.find((x) => x.c.id === com.selectedId) || list[0]; }

    function renderMatrix() {
      const top = topList();
      const w = 620, h = 290, m = { l: 48, r: 18, t: 16, b: 38 };
      const maxNpv = Math.max(...top.map((x) => x.cm.npv90), 0.8) * 1.08;
      const x = (v) => m.l + L.clamp((v - 20) / 80, 0, 1) * (w - m.l - m.r);
      const y = (v) => m.t + (1 - L.clamp(v / maxNpv, 0, 1)) * (h - m.t - m.b);
      const medNpv = top.map((x) => x.cm.npv50).sort((a, b) => a - b)[Math.floor(top.length / 2)] || 0.5;
      let svg = '';
      // quadrants
      svg += `<rect x="${x(60)}" y="${m.t}" width="${w - m.r - x(60)}" height="${y(medNpv) - m.t}" fill="rgba(157,242,198,.035)"/>`;
      svg += `<rect x="${m.l}" y="${m.t}" width="${x(60) - m.l}" height="${y(medNpv) - m.t}" fill="rgba(244,197,106,.025)"/>`;
      svg += `<line x1="${x(60)}" x2="${x(60)}" y1="${m.t}" y2="${h - m.b}" stroke="rgba(157,242,198,.15)" stroke-dasharray="4 4"/>`;
      svg += `<line x1="${m.l}" x2="${w - m.r}" y1="${y(medNpv)}" y2="${y(medNpv)}" stroke="rgba(157,242,198,.15)" stroke-dasharray="4 4"/>`;
      svg += `<text x="${w - m.r - 8}" y="${m.t + 14}" text-anchor="end" class="quad-label">SCALE NOW</text><text x="${m.l + 8}" y="${m.t + 14}" class="quad-label">DE-RISK MANUFACTURING</text><text x="${w - m.r - 8}" y="${h - m.b - 8}" text-anchor="end" class="quad-label">NICHE / WAIT</text><text x="${m.l + 8}" y="${h - m.b - 8}" class="quad-label">DEPRIORITIZE</text>`;
      for (let i = 0; i <= 4; i++) {
        const yy = m.t + i / 4 * (h - m.t - m.b);
        svg += `<line x1="${m.l}" x2="${w - m.r}" y1="${yy}" y2="${yy}" stroke="rgba(157,242,198,.07)"/><text x="${m.l - 8}" y="${yy + 3}" text-anchor="end" class="ch-tick">$${(maxNpv * (1 - i / 4)).toFixed(1)}B</text>`;
      }
      [20, 40, 60, 80, 100].forEach((v) => { svg += `<text x="${x(v)}" y="${h - 14}" text-anchor="middle" class="ch-tick">${v}</text>`; });
      svg += `<text x="${w / 2}" y="${h - 2}" text-anchor="middle" class="ch-axis-label">Manufacturability index →</text><text x="10" y="${m.t + 4}" class="ch-axis-label">Risk-adj. NPV ↑</text>`;
      const sorted = top.slice().sort((a, b) => b.cm.npv50 - a.cm.npv50);
      sorted.forEach(({ c, cm }) => {
        const sel = c.id === com.selectedId;
        const cx = x(c.manuf), cy = y(cm.npv50), r = 5 + L.clamp((c.energy - 250) / 150, 0, 1) * 8;
        svg += `<g class="comm-dot ${sel ? 'sel' : ''}" data-comm-id="${esc(c.id)}" tabindex="0" role="button" aria-label="${esc(c.id)}, ${esc(cm.commercialScore.toFixed(0))} commercial score">
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + (sel ? 5 : 0)).toFixed(1)}" fill="${sel ? 'rgba(238,247,242,.1)' : 'transparent'}" stroke="${sel ? '#EEF7F2' : 'transparent'}" stroke-width="1.5"/>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${c.color}" fill-opacity="${sel ? 0.96 : 0.68}" stroke="rgba(6,20,16,.85)" stroke-width="1"/>
          ${sel || cm.commercialScore >= top[0].cm.commercialScore - 2 ? `<text x="${cx.toFixed(1)}" y="${(cy - r - 6).toFixed(1)}" text-anchor="middle" class="comm-dot-label">${esc(c.id)}</text>` : ''}
          <title>${esc(c.id)} · ${esc(c.formula)} — ${esc(cm.commercialScore.toFixed(1))}/100 · ${cm.passCount}/${cm.reqCount} gates · NPV ${L.fmt.usdB(cm.npv50)}</title>
        </g>`;
      });
      document.getElementById('commMatrix').innerHTML = `<svg viewBox="0 0 ${w} ${h}" class="chart-svg" role="img" aria-label="Commercial opportunity matrix">${svg}</svg><div class="note" style="margin-top:2px">Bubble size = projected cell energy density. Colour = material class. Click any candidate to inspect the economics.</div>`;
    }

    function renderTable() {
      const top = list.slice(0, 10);
      const seg = L.segmentById[com.segment];
      const cols = seg.reqs.map((r) => r.key);
      const cell = (c, r) => {
        const v = c[r.key];
        const pass = r.dir === 'gte' ? v >= r.target : v <= r.target;
        const near = r.dir === 'gte' ? v >= r.target * 0.9 : v <= r.target * 1.1;
        const cls = pass ? 'pass' : near ? 'near' : 'fail';
        const sym = pass ? '✓' : near ? '△' : '✕';
        return `<td class="gate-cell ${cls}"><span class="gate-sym">${sym}</span><span class="gate-val">${fmtVal(r.key, v)}</span></td>`;
      };
      document.getElementById('commTable').innerHTML = `<table class="data-table comm-table">
        <thead><tr><th>Material</th>${seg.reqs.map((r) => `<th class="num">${esc(r.label)}</th>`).join('')}<th class="num">Score</th></tr></thead>
        <tbody>${top.map(({ c, cm }) => `
          <tr class="clickable ${c.id === com.selectedId ? 'selected' : ''}" data-comm-row="${esc(c.id)}">
            <td><div class="flex center gap-6"><span class="legend-dot" style="background:${c.color}"></span><div><div class="tform">${esc(c.id)}</div><div class="tsub">${esc(c.shortClass)} · ${cm.passCount}/${cm.reqCount} gates</div></div></div></td>
            ${seg.reqs.map((r) => cell(c, r)).join('')}
            <td class="num"><b class="mono">${cm.commercialScore.toFixed(0)}</b><div class="tsub">${L.fmt.usdB(cm.npv50)}</div></td>
          </tr>`).join('')}</tbody>
      </table>`;
    }

    function renderDetail() {
      const { c, cm } = selectedItem();
      const seg = L.segmentById[com.segment];
      const riskCol = riskColor(cm.supplyRisk);
      const els = c.elements.slice().sort((a, b) => b.frac - a.frac).slice(0, 4);
      const rangeMax = Math.max(cm.npv90 * 1.08, 0.2);
      const p10 = cm.npv10 / rangeMax * 100, p50 = cm.npv50 / rangeMax * 100, p90 = cm.npv90 / rangeMax * 100;
      const costColors = ['#9DF2C6', '#6FD6F2', '#B5A2FF', '#F4C56A'];
      const costHTML = cm.costStack.map((s, i) => `<div class="cs-seg" style="width:${(s.value / c.cost * 100).toFixed(1)}%;background:${costColors[i]}"></div>`).join('');
      const costLegend = cm.costStack.map((s, i) => `<div class="csl"><span class="legend-dot" style="background:${costColors[i]}"></span>${s.label}<b>$${s.value.toFixed(1)} · ${(s.value / c.cost * 100).toFixed(0)}%</b></div>`).join('');
      document.getElementById('commDetail').innerHTML = `
        <div class="comm-d-head">
          <div style="min-width:0">
            <div class="eyebrow" style="color:${c.color}"><span class="ldot" style="width:5px;height:5px;border-radius:50%;background:${c.color};display:inline-block"></span>${esc(c.shortClass)} · ${esc(c.role)}</div>
            <div class="comm-d-id">${esc(c.id)}</div>
            <div class="comm-d-formula">${esc(c.formula)}</div>
            <div class="comm-d-desc">${esc(c.descriptor)}</div>
          </div>
          <div class="comm-score-ring">
            <div class="csr-num">${cm.commercialScore.toFixed(0)}</div><div class="csr-lab">/ 100<br>commercial</div>
          </div>
        </div>
        <div class="flex gap-6 wrap" style="margin-top:9px">${badge(c.status)}<span class="chip ${cm.passCount === cm.reqCount ? 'solid' : 'amber'}">${cm.passCount}/${cm.reqCount} ${esc(seg.short)} gates</span><span class="chip">${L.fmt.usdM(c.cost * cm.scaleGWh)}/yr revenue at scale</span></div>

        <div class="comm-npv-box">
          <div class="flex between center"><span class="kpi-label">Risk-adjusted option value · ${esc(seg.short)}</span><span class="chip">P10–P90</span></div>
          <div class="comm-npv">${L.fmt.usdB(cm.npv50)}</div>
          <div class="npv-range"><span class="npv-fill" style="left:${p10}%;width:${Math.max(p90 - p10, 2)}%"></span><span class="npv-pin" style="left:${p50}%"></span><span class="npv-pin p10" style="left:${p10}%"></span><span class="npv-pin p90" style="left:${p90}%"></span></div>
          <div class="flex between tiny dim" style="margin-top:5px"><span>P10 ${L.fmt.usdB(cm.npv10)}</span><span>P50 ${L.fmt.usdB(cm.npv50)}</span><span>P90 ${L.fmt.usdB(cm.npv90)}</span></div>
          <div class="npv-facts">
            <div><span>Probability of success</span><b>${(cm.pos * 100).toFixed(0)}%</b></div>
            <div><span>Gross margin</span><b>$${cm.margin.toFixed(0)}/kWh · ${(cm.marginPct * 100).toFixed(0)}%</b></div>
            <div><span>Scale / capex</span><b>${cm.scaleGWh} GWh · $${cm.capexM}M</b></div>
            <div><span>Time to SOP</span><b>${cm.timeToSOP.toFixed(1)} yrs</b></div>
          </div>
        </div>

        <div class="ds-title" style="margin-top:17px">REQUIREMENT FIT · ${esc(seg.short)}</div>
        <div class="req-list">
          ${cm.checks.map((r) => {
            const pct = L.clamp(r.ratio * 100, 0, 130);
            return `<div class="req-row ${r.pass ? 'pass' : 'fail'}">
              <span class="req-dot"></span><span class="req-name">${esc(r.label)}</span>
              <span class="req-val">${fmtVal(r.key, r.value)}</span><span class="req-target">target ${r.dir === 'gte' ? '≥' : '≤'} ${fmtVal(r.key, r.target)}</span>
              <div class="req-track"><span style="width:${Math.min(100, pct)}%;background:${r.pass ? 'var(--mint)' : 'var(--coral)'}"></span><i style="left:${(100 / 1.1).toFixed(1)}%"></i></div>
            </div>`;
          }).join('')}
        </div>

        <div class="ds-title" style="margin-top:17px">COST STACK · $${c.cost.toFixed(1)}/kWh PACK</div>
        <div class="cost-stack">${costHTML}</div>
        <div class="cost-legend">${costLegend}</div>

        <div class="ds-title" style="margin-top:17px">RAW-MATERIAL EXPOSURE</div>
        <div class="supply-head"><span class="kpi-label">Supply-risk index</span><b style="color:${riskCol}">${Math.round(cm.supplyRisk)} / 100</b></div>
        <div class="meter thin" style="margin-top:5px"><span style="width:${cm.supplyRisk}%;background:${riskCol}"></span></div>
        <div class="supply-list">
          ${els.map((e) => `<div class="sup-row"><span class="sup-el">${esc(e.el)}</span><span class="sup-share">${(e.frac * 100).toFixed(0)}% mass</span><div class="sup-track"><span style="width:${(L.criticality[e.el] || 30)}%;background:${riskColor(L.criticality[e.el] || 30)}"></span></div><span class="sup-crit">${L.criticality[e.el] || 30}</span></div>`).join('')}
        </div>
        <div class="note" style="margin-top:8px">Criticality index (0–100) is an illustrative synthetic weighting of abundance, concentration and substitution difficulty.</div>

        <div class="comm-foot-grid">
          <div><span class="kpi-label">CO₂e intensity</span><b>${cm.co2e.toFixed(0)} kg/kWh</b><em>cradle-to-gate, illustrative</em></div>
          <div><span class="kpi-label">Sustainability</span><b>${Math.round(c.sustainability)}/100</b><em>composite index</em></div>
          <div><span class="kpi-label">Manufacturability</span><b>${Math.round(c.manuf)}/100</b><em>scale readiness</em></div>
        </div>
        <div class="flex gap-8 wrap" style="margin-top:14px">
          <button class="btn btn-primary btn-sm grow" data-candidate="${esc(c.id)}">Full profile ${L.icons.arrow}</button>
          <button class="btn btn-outline btn-sm" data-comm-lab="${esc(c.id)}">${L.icons.flask}<span>Open in Lab</span></button>
        </div>
        <div class="note" style="margin-top:10px">Risk-adjusted NPV assumes ${esc(seg.short)} price of $${seg.price}/kWh, ${seg.scaleGWh} GWh annual scale and a ${(cm.pos * 100).toFixed(0)}% technical probability of success. It is an illustrative option value, not a revenue forecast.</div>`;
    }

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-comm-seg],[data-comm-id],[data-comm-row],[data-comm-lab]');
      if (!t) return;
      if (t.dataset.commSeg) {
        com.segment = t.dataset.commSeg;
        com.selectedId = null;
        L.rerender();
      } else if (t.dataset.commId) {
        com.selectedId = t.dataset.commId; refreshAll();
      } else if (t.dataset.commRow) {
        com.selectedId = t.dataset.commRow; refreshAll();
      } else if (t.dataset.commLab) {
        L.openLabFromCandidate(t.dataset.commLab);
      }
    });

    refreshAll();
  };
})();
