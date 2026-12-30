/* ============================================================
   LATTICE · scientific knowledge graph renderer
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;

  function initialLayout(graph) {
    const nodes = graph.nodes;
    const N = nodes.length;
    const rng = L.mulberry32(424242);
    const pos = nodes.map((n) => ({ x: 0, y: 0, vx: 0, vy: 0 }));
    const byType = {};
    nodes.forEach((n, i) => { (byType[n.type] = byType[n.type] || []).push(i); });
    const ring = (list, r, offset = 0) => list.forEach((i, k) => {
      const a = (k / list.length) * Math.PI * 2 + offset;
      pos[i].x = Math.cos(a) * r + (rng() - 0.5) * 0.12;
      pos[i].y = Math.sin(a) * r + (rng() - 0.5) * 0.12;
    });
    ring(byType.class || [], 0.32, 0.2);
    ring(byType.property || [], 0.64, 0.55);
    ring(byType.hypothesis || [], 0.22, 0.0);
    // materials near their class
    (byType.material || []).forEach((i) => {
      const n = nodes[i];
      const e = graph.edges.find((e) => e.source === n.id && e.type === 'belongs');
      const cls = e ? nodes.findIndex((x) => x.id === e.target) : -1;
      if (cls >= 0) { pos[i].x = pos[cls].x + (rng() - 0.5) * 0.24; pos[i].y = pos[cls].y + (rng() - 0.5) * 0.24; }
      else { pos[i].x = (rng() - 0.5) * 0.8; pos[i].y = (rng() - 0.5) * 0.8; }
    });
    (byType.finding || []).forEach((i, k) => {
      const n = nodes[i];
      const e = graph.edges.find((e) => e.source === n.id && e.type === 'describes');
      const tgt = e ? nodes.findIndex((x) => x.id === e.target) : -1;
      if (tgt >= 0) { pos[i].x = pos[tgt].x + (rng() - 0.5) * 0.34; pos[i].y = pos[tgt].y + (rng() - 0.5) * 0.34; }
      else { const a = k / (byType.finding.length || 1) * Math.PI * 2; pos[i].x = Math.cos(a) * 0.85; pos[i].y = Math.sin(a) * 0.85; }
    });
    (byType.evidence || []).forEach((i) => {
      const n = nodes[i];
      const e = graph.edges.find((e) => e.source === n.id && e.type === 'measures');
      const tgt = e ? nodes.findIndex((x) => x.id === e.target) : -1;
      if (tgt >= 0) { pos[i].x = pos[tgt].x + (rng() - 0.5) * 0.2; pos[i].y = pos[tgt].y + (rng() - 0.5) * 0.2; }
      else { pos[i].x = (rng() - 0.5) * 0.9; pos[i].y = (rng() - 0.5) * 0.9; }
    });

    const idxById = new Map(nodes.map((n, i) => [n.id, i]));
    const edges = graph.edges.map((e) => ({ a: idxById.get(e.source), b: idxById.get(e.target), type: e.type, weight: e.weight }))
      .filter((e) => e.a != null && e.b != null);

    // force-directed relaxation
    const ITER = 250;
    for (let it = 0; it < ITER; it++) {
      const alpha = 1 - it / ITER;
      for (let i = 0; i < N; i++) { pos[i].vx *= 0.82; pos[i].vy *= 0.82; }
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          let dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y;
          let d2 = dx * dx + dy * dy + 0.0008;
          const rep = 0.00052 / d2 * (0.6 + (nodes[i].r + nodes[j].r) / 24);
          const d = Math.sqrt(d2); dx /= d; dy /= d;
          pos[i].vx += dx * rep; pos[i].vy += dy * rep;
          pos[j].vx -= dx * rep; pos[j].vy -= dy * rep;
        }
      }
      edges.forEach((e) => {
        const A = pos[e.a], B = pos[e.b];
        const dx = B.x - A.x, dy = B.y - A.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.001;
        const rest = e.type === 'conflict' ? 0.34 : e.type === 'belongs' || e.type === 'targets' ? 0.24 : 0.28;
        const k = 0.012 * (e.weight || 1) * alpha;
        const f = (d - rest) * k;
        A.vx += dx / d * f; A.vy += dy / d * f;
        B.vx -= dx / d * f; B.vy -= dy / d * f;
      });
      for (let i = 0; i < N; i++) {
        pos[i].vx += -pos[i].x * 0.0022; pos[i].vy += -pos[i].y * 0.0022;
        pos[i].x += L.clamp(pos[i].vx, -0.06, 0.06);
        pos[i].y += L.clamp(pos[i].vy, -0.06, 0.06);
        pos[i].x = L.clamp(pos[i].x, -1.05, 1.05);
        pos[i].y = L.clamp(pos[i].y, -1.05, 1.05);
      }
    }
    return { pos, edges };
  }

  const TYPE_COLORS = { class: '#9DF2C6', property: '#8EA8A1', material: '#9DF2C6', hypothesis: '#D7FF7A', finding: '#7FD7F0', evidence: '#C5B8FF' };

  class KG {
    constructor(canvas, graph, opts = {}) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d');
      this.graph = graph; this.opts = opts;
      this.nodes = graph.nodes; this.N = this.nodes.length;
      const layout = initialLayout(graph);
      this.pos = layout.pos; this.edges = layout.edges;
      this.byId = new Map(this.nodes.map((n, i) => [n.id, i]));
      this.deg = new Uint16Array(this.N);
      this.edges.forEach((e) => { this.deg[e.a]++; this.deg[e.b]++; });
      this.filters = new Set(['class', 'property', 'material', 'hypothesis', 'finding', 'evidence']);
      this.contradiction = false;
      this.selectedId = opts.selected || null;
      this.hoverIdx = -1;
      this.zoom = 1; this.panX = 0; this.panY = 0;
      this.dragNode = -1; this.panning = false; this.moved = 0; this.lastX = 0; this.lastY = 0;
      this.pointer = { x: -10, y: -10 };
      this.running = false; this.inView = true; this.frame = 0;
      this._conflicts = this.conflictNodes;
      this.screen = new Float32Array(this.N * 3);
      this.onHover = opts.onHover || null;
      this.onSelect = opts.onSelect || null;
      this.bind();
      this.observer = new IntersectionObserver((entries) => { this.inView = entries[0].isIntersecting; if (this.inView) this.start(); else this.stop(); }, { threshold: 0.02 });
      this.observer.observe(canvas);
      this.start();
    }
    bind() {
      const cv = this.canvas;
      this._down = (e) => {
        const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
        const idx = this.hit(x, y);
        this.moved = 0; this.lastX = e.clientX; this.lastY = e.clientY;
        if (idx >= 0) { this.dragNode = idx; cv.style.cursor = 'grabbing'; }
        else { this.panning = true; cv.style.cursor = 'grabbing'; }
        cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
      };
      this._move = (e) => {
        const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
        this.pointer.x = x; this.pointer.y = y;
        if (this.dragNode >= 0 || this.panning) {
          const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY;
          this.lastX = e.clientX; this.lastY = e.clientY;
          this.moved += Math.abs(dx) + Math.abs(dy);
          if (this.dragNode >= 0) {
            const p = this.pos[this.dragNode]; const scale = this.scale || 300;
            p.x = L.clamp(p.x + dx / scale, -1.25, 1.25); p.y = L.clamp(p.y + dy / scale, -1.25, 1.25);
          } else { this.panX += dx; this.panY += dy; }
        } else {
          const idx = this.hit(x, y);
          if (idx !== this.hoverIdx) {
            this.hoverIdx = idx;
            cv.style.cursor = idx >= 0 ? 'pointer' : 'grab';
            if (this.onHover) this.onHover(idx >= 0 ? this.nodes[idx] : null, idx >= 0 ? e.clientX : 0, idx >= 0 ? e.clientY : 0);
          } else if (idx >= 0 && this.onHover) this.onHover(this.nodes[idx], e.clientX, e.clientY);
        }
      };
      this._up = (e) => {
        const wasNode = this.dragNode;
        this.dragNode = -1; this.panning = false;
        cv.style.cursor = this.hoverIdx >= 0 ? 'pointer' : 'grab';
        if (this.moved < 5) {
          if (wasNode >= 0) {
            this.selectedId = this.nodes[wasNode].id;
            if (this.onSelect) this.onSelect(this.nodes[wasNode]);
          } else {
            const r = cv.getBoundingClientRect();
            const idx = this.hit(e.clientX - r.left, e.clientY - r.top);
            if (idx >= 0) { this.selectedId = this.nodes[idx].id; if (this.onSelect) this.onSelect(this.nodes[idx]); }
          }
        }
      };
      this._wheel = (e) => {
        e.preventDefault();
        const old = this.zoom;
        this.zoom = L.clamp(this.zoom * Math.exp(-e.deltaY * 0.001), 0.55, 3.4);
        const r = cv.getBoundingClientRect();
        const mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
        const k = this.zoom / old;
        this.panX = mx - (mx - this.panX) * k;
        this.panY = my - (my - this.panY) * k;
      };
      this._leave = () => { this.hoverIdx = -1; if (this.onHover) this.onHover(null, 0, 0); };
      this._dbl = () => { this.zoom = 1; this.panX = 0; this.panY = 0; };
      cv.addEventListener('pointerdown', this._down);
      cv.addEventListener('pointermove', this._move);
      cv.addEventListener('pointerup', this._up);
      cv.addEventListener('pointercancel', this._up);
      cv.addEventListener('wheel', this._wheel, { passive: false });
      cv.addEventListener('pointerleave', this._leave);
      cv.addEventListener('dblclick', this._dbl);
      cv.style.cursor = 'grab';
    }
    setFilter(set) { this.filters = set; }
    setContradiction(v) { this.contradiction = !!v; }
    setSelected(id) { this.selectedId = id; }
    resetView() { this.zoom = 1; this.panX = 0; this.panY = 0; }
    isNodeShown(i) {
      const n = this.nodes[i];
      if (!this.filters.has(n.type)) return false;
      if (this.contradiction) {
        // show only endpoints of conflict/contradiction edges
        return this._conflicts ? this._conflicts.has(i) : true;
      }
      return true;
    }
    get conflictNodes() {
      const s = new Set();
      this.edges.forEach((e) => { if (e.type === 'conflict' || e.type === 'contradicts') { s.add(e.a); s.add(e.b); } });
      // include hypotheses linked by contradiction findings
      this.edges.forEach((e) => {
        if (e.type === 'contradicts') {
          this.edges.forEach((f) => { if ((f.a === e.b || f.b === e.b) && f.type === 'supports') { s.add(f.a); s.add(f.b); } });
        }
      });
      return s;
    }
    hit(px, py) {
      let best = -1, bestD = 1e9;
      for (let i = 0; i < this.N; i++) {
        if (!this.isNodeShown(i)) continue;
        const sx = this.screen[i * 3], sy = this.screen[i * 3 + 1];
        const r = this.nodes[i].r + 7;
        const d2 = (sx - px) * (sx - px) + (sy - py) * (sy - py);
        if (d2 < r * r && d2 < bestD) { bestD = d2; best = i; }
      }
      return best;
    }
    start() {
      if (this.running) return;
      this.running = true;
      this._conflicts = this.conflictNodes;
      const loop = () => {
        if (!this.running) return;
        if (!this.inView || !this.canvas.isConnected) { this.running = false; return; }
        this.frame++;
        this.draw();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    stop() { this.running = false; }

    draw() {
      const cv = this.canvas, w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
      const ctx = this.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // backdrop
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, 'rgba(24, 62, 51, 0.26)');
      bg.addColorStop(0.5, 'rgba(9, 30, 24, 0.14)');
      bg.addColorStop(1, 'rgba(5, 16, 13, 0)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // dot grid
      ctx.fillStyle = 'rgba(157,242,198,0.09)';
      const gs = 28;
      for (let x = gs; x < w; x += gs) for (let y = gs; y < h; y += gs) { ctx.fillRect(x, y, 1, 1); }

      const scale = Math.min(w, h) * 0.45 * this.zoom;
      this.scale = scale;
      const cx = w / 2 + this.panX, cy = h / 2 + this.panY;
      for (let i = 0; i < this.N; i++) {
        this.screen[i * 3] = cx + this.pos[i].x * scale;
        this.screen[i * 3 + 1] = cy + this.pos[i].y * scale;
        this.screen[i * 3 + 2] = this.isNodeShown(i) ? 1 : 0;
      }
      const sel = this.selectedId ? this.byId.get(this.selectedId) : -1;
      const full = this.counter >= 0;
      this.counter = (this.counter || 0) + 1;

      // edges
      this.edges.forEach((e) => {
        if (!this.isNodeShown(e.a) || !this.isNodeShown(e.b)) return;
        const ax = this.screen[e.a * 3], ay = this.screen[e.a * 3 + 1], bx = this.screen[e.b * 3], by = this.screen[e.b * 3 + 1];
        let col = 'rgba(157,242,198,0.16)';
        let width = 0.8;
        let dash = null;
        if (e.type === 'conflict' || e.type === 'contradicts') { col = 'rgba(255,142,122,0.62)'; width = 1.5; dash = [5, 4]; }
        else if (e.type === 'supports') { col = 'rgba(157,242,198,0.3)'; }
        else if (e.type === 'tests') { col = 'rgba(111,214,242,0.23)'; }
        else if (e.type === 'predicts' || e.type === 'targets') { col = 'rgba(215,255,122,0.24)'; }
        if (this.contradiction && e.type !== 'conflict' && e.type !== 'contradicts') col = 'rgba(157,242,198,0.06)';
        if (sel >= 0 && (e.a === sel || e.b === sel)) { col = e.type === 'conflict' || e.type === 'contradicts' ? 'rgba(255,142,122,0.95)' : 'rgba(157,242,198,0.7)'; width = 1.6; }
        else if (this.hoverIdx >= 0 && (e.a === this.hoverIdx || e.b === this.hoverIdx)) { col = 'rgba(157,242,198,0.55)'; width = 1.2; }
        ctx.beginPath();
        if (e.type === 'conflict' || e.type === 'contradicts') {
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = col; ctx.lineWidth = width;
          ctx.moveTo(ax, ay);
          const mx = (ax + bx) / 2 + (by - ay) * 0.08, my = (ay + by) / 2 - (bx - ax) * 0.08;
          ctx.quadraticCurveTo(mx, my, bx, by);
          ctx.stroke(); ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = col; ctx.lineWidth = width;
          ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      });

      // nodes
      const order = this.nodes.map((n, i) => i).sort((a, b) => (this.nodes[a].r - this.nodes[b].r) || (this.deg[a] - this.deg[b]));
      const t = performance.now() / 1000;
      order.forEach((i) => {
        if (this.isNodeShown(i) === false) return;
        const n = this.nodes[i];
        const x = this.screen[i * 3], y = this.screen[i * 3 + 1];
        const shown = this.isNodeShown(i);
        let alpha = 1;
        if (this.contradiction && !this._conflicts.has(i)) alpha = 0.16;
        else if (sel >= 0 && i !== sel && !this.edges.some((e) => (e.a === sel && e.b === i) || (e.b === sel && e.a === i))) alpha = 0.48;
        const isSel = i === sel, isHov = i === this.hoverIdx;
        const r = n.r * (isSel ? 1.25 : isHov ? 1.14 : 1);
        const col = n.color || TYPE_COLORS[n.type] || '#9DF2C6';
        ctx.save();
        ctx.globalAlpha = alpha;
        if (isSel || isHov) {
          ctx.shadowColor = col; ctx.shadowBlur = isSel ? 24 : 15;
          ctx.beginPath(); ctx.arc(x, y, r + (isSel ? 9 + Math.sin(t * 2.6) * 1.8 : 5), 0, Math.PI * 2);
          ctx.strokeStyle = isSel ? 'rgba(238,247,242,0.7)' : 'rgba(157,242,198,0.55)'; ctx.lineWidth = isSel ? 1.3 : 1; ctx.stroke();
          ctx.shadowBlur = 0;
        }
        if (n.type === 'hypothesis') {
          ctx.translate(x, y); ctx.rotate(Math.PI / 4);
          ctx.fillStyle = 'rgba(10,31,25,0.95)'; ctx.strokeStyle = col; ctx.lineWidth = 1.7;
          ctx.beginPath(); ctx.rect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64); ctx.fill(); ctx.stroke();
          ctx.rotate(-Math.PI / 4); ctx.translate(-x, -y);
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
        } else if (n.type === 'property') {
          ctx.fillStyle = 'rgba(15,36,31,0.95)'; ctx.strokeStyle = col; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6, 2.5); ctx.fill(); ctx.stroke();
        } else if (n.type === 'finding') {
          ctx.fillStyle = 'rgba(10,28,24,0.92)'; ctx.strokeStyle = col; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.92, y + r * 0.74); ctx.lineTo(x - r * 0.92, y + r * 0.74); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r);
          if (n.type === 'class') {
            g.addColorStop(0, shade(col, 0.35)); g.addColorStop(0.7, col); g.addColorStop(1, shade(col, -0.55));
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = shade(col, 0.25); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(6,20,16,0.78)'; ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fill();
          } else {
            g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.55));
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
            if (n.type === 'material' && n.r > 7) { ctx.strokeStyle = 'rgba(238,247,242,0.65)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y, r + 2.4, 0, Math.PI * 2); ctx.stroke(); }
          }
        }
        ctx.restore();
      });

      // labels
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      order.forEach((i) => {
        if (!this.isNodeShown(i)) return;
        const n = this.nodes[i]; const x = this.screen[i * 3], y = this.screen[i * 3 + 1];
        let showLabel = false;
        if (n.type === 'class' || n.type === 'hypothesis') showLabel = true;
        else if (n.type === 'property') showLabel = true;
        else if (n.type === 'finding' || n.type === 'material') showLabel = (i === sel || i === this.hoverIdx || this.zoom > 1.22);
        if (!showLabel) return;
        let alpha = 1;
        if (this.contradiction && !this._conflicts.has(i)) alpha = 0.2;
        else if (sel >= 0 && i !== sel && !this.edges.some((e) => (e.a === sel && e.b === i) || (e.b === sel && e.a === i))) alpha = 0.5;
        const isClass = n.type === 'class';
        const isHyp = n.type === 'hypothesis';
        ctx.globalAlpha = alpha;
        ctx.font = isClass ? '700 9.5px Manrope, sans-serif' : isHyp ? '700 8.5px ui-monospace, monospace' : '600 8px Manrope, sans-serif';
        ctx.fillStyle = isClass ? '#e9f5ef' : isHyp ? '#d7ff7a' : n.type === 'property' ? '#93aaa2' : n.type === 'finding' ? '#9edcf2' : '#c7dbd4';
        let ly = y + n.r + (isClass ? 11 : 9);
        if (n.type === 'property' && n.meta.prop === 'energy') ly = y + n.r + 10;
        ctx.fillText(n.label, x, ly);
      });
      ctx.restore();

      // zoom indicator overlay handled in DOM
    }
  }

  function hexToRgb(hex) { const h = hex.replace('#', ''); const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h; return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)]; }
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const f = (c) => Math.round(L.clamp(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt, 0, 255));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }

  L.KG = KG;
})();
