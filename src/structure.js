/* ============================================================
   LATTICE · illustrative crystal / molecular structure viewer
   Canvas 2D · painter's algorithm · drag to rotate
   Clearly illustrative, not a crystallographic refinement.
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;

  const ELEMENT_COLORS = {
    Li: '#D9F99D', Ni: '#8CE8BE', Co: '#8FB8FF', Mn: '#B8A1FF', Al: '#B9C7D6', O: '#FF8F7D',
    P: '#F4C56A', Fe: '#F2AD65', S: '#F6DF6D', Cl: '#8BE3B0', Br: '#FFA37E', La: '#7FD7F0',
    Zr: '#9FC7FF', Ta: '#63D6C5', In: '#F4A6E4', Y: '#C5B8FF', Si: '#A8D8B9', C: '#8C9B96',
    N: '#9BB7FF', F: '#B6F5E5', Na: '#78DEFF', V: '#E8C06D', Nb: '#A5C8FF', Ag: '#D6DCE8',
    Mg: '#C7E98B', Ti: '#A7BFFF', W: '#7FA8FF', B: '#E7B0B0', Zn: '#B9C7D6', Cu: '#E8A27A', Se: '#F4C56A',
  };
  const ELEMENT_RADII = { Li: 0.62, O: 0.78, F: 0.72, P: 0.82, S: 0.92, Cl: 0.92, Br: 1.0, Ni: 0.86, Co: 0.86, Mn: 0.9, Fe: 0.9, Al: 0.82, C: 0.7, Si: 0.94, Na: 0.9, V: 0.88, Nb: 0.94, Ta: 0.96, Zr: 0.98, La: 1.05, In: 1.0, Y: 0.98, N: 0.72, Ag: 0.94, Ti: 0.88, W: 0.96, B: 0.72, Mg: 0.8, Zn: 0.86, Cu: 0.86, Se: 0.92 };

  function specFor(c) {
    const lv = c.lv || {};
    const atoms = [];
    const add = (x, y, z, el, scale = 1) => atoms.push({ x, y, z, el, scale });
    const dopant = c.dopantEl || 'Ta';
    const classId = c.classId;

    if (classId === 'LRO' || classId === 'LRL' || classId === 'NAL') {
      // layered slabs: Li / TM / O
      for (let ly = 0; ly < 3; ly++) {
        const y = -0.85 + ly * 0.82;
        for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 4; iz++) {
          const x = -0.78 + ix * 0.52 + (iz % 2) * 0.12 - 0.06;
          const z = -0.78 + iz * 0.52;
          add(x, y, z, classId === 'NAL' ? 'Na' : 'Li', 0.85);
        }
      }
      for (let sy = 0; sy < 3; sy++) {
        const y = -0.48 + sy * 0.82;
        for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 4; iz++) {
          const x = -0.64 + ix * 0.52;
          const z = -0.78 + iz * 0.52 + (ix % 2) * 0.12;
          const r = (ix * 7 + iz * 5 + sy * 3) % 11;
          let el;
          if (classId === 'LRL') el = r < 6 ? 'Mn' : r < 9 ? 'Ni' : (r === 9 ? 'Co' : dopant);
          else if (classId === 'NAL') el = r < 4 ? 'Ni' : r < 8 ? 'Fe' : 'Mn';
          else {
            const ni = lv.ni != null ? lv.ni : 0.8;
            el = r < 2 ? 'Li' : r < 2 + Math.round(ni * 7) ? 'Ni' : r < 7 ? 'Co' : 'Mn';
          }
          add(x, y, z, el, 1.02);
        }
      }
      for (let sy = 0; sy < 4; sy++) {
        const y = -0.68 + sy * 0.54;
        for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 4; iz++) {
          if ((ix + iz + sy) % 3 === 0) continue;
          const x = -0.7 + ix * 0.48 + (sy % 2) * 0.2;
          const z = -0.7 + iz * 0.48 + (ix % 2) * 0.1;
          add(x, y, z, classId === 'LRL' ? ((ix + iz + sy) % 17 === 0 ? dopant : 'O') : ((ix * 3 + iz + sy) % 19 === 0 ? dopant : 'O'), 0.78);
        }
      }
    } else if (classId === 'SPN') {
      for (let ix = 0; ix < 4; ix++) for (let iy = 0; iy < 4; iy++) for (let iz = 0; iz < 4; iz++) {
        const x = -0.75 + ix * 0.5, y = -0.75 + iy * 0.5, z = -0.75 + iz * 0.5;
        const s = (ix + iy + iz) % 2;
        if (s === 0) add(x, y, z, 'O', 0.8);
        else {
          const r = (ix * 5 + iy * 3 + iz) % 9;
          add(x, y, z, r < 5 ? 'Mn' : r < 7 ? 'Ni' : r === 7 ? 'Li' : dopant, 0.98);
        }
      }
      for (let i = 0; i < 12; i++) add(((i % 3) - 1) * 0.62 + 0.04, (Math.floor(i / 9) - 0.5) * 0.9, (((i * 2) % 3) - 1) * 0.62, 'Li', 0.8);
    } else if (classId === 'DRX') {
      for (let ix = 0; ix < 4; ix++) for (let iy = 0; iy < 4; iy++) for (let iz = 0; iz < 4; iz++) {
        const x = -0.75 + ix * 0.5, y = -0.75 + iy * 0.5, z = -0.75 + iz * 0.5;
        const r = (ix * 11 + iy * 7 + iz * 5) % 13;
        let el;
        if (r < 5) el = 'O';
        else if (r === 5) el = 'F';
        else if (r < 8) el = 'Li';
        else if (r < 11) el = 'Mn';
        else if (r === 11) el = 'Ti';
        else el = dopant;
        add(x + ((r % 3) - 1) * 0.04, y + ((r % 2) - 0.5) * 0.05, z + ((r % 4) - 1.5) * 0.03, el, el === 'O' ? 0.78 : 0.95);
      }
    } else if (classId === 'OLV') {
      // olivine: PO4 tetrahedra + Fe/Mn chains + Li channels
      for (let ix = 0; ix < 3; ix++) for (let iy = 0; iy < 3; iy++) for (let iz = 0; iz < 3; iz++) {
        const cx = -0.68 + ix * 0.62, cy = -0.62 + iy * 0.62, cz = -0.65 + iz * 0.64;
        add(cx, cy, cz, 'P', 0.8);
        const r = (ix + iy + iz) % 3;
        add(cx + 0.25, cy + 0.1, cz, r === 0 ? 'O' : 'O', 0.66);
        add(cx - 0.22, cy + 0.12, cz + 0.12, 'O', 0.66);
        add(cx + 0.04, cy - 0.2, cz - 0.2, 'O', 0.66);
        add(cx - 0.08, cy + 0.22, cz - 0.18, r === 1 ? 'F' : 'O', 0.64);
        const mr = (ix * 3 + iz + iy * 2) % 7;
        add(cx + 0.31, cy - 0.18, cz + 0.22, mr < 5 ? ((lv.mn || 0.3) > 0.35 && mr < 2 ? 'Mn' : 'Fe') : 'Li', 0.92);
        add(cx - 0.28, cy + 0.3, cz - 0.26, 'Li', 0.66);
        if ((ix + iz + iy) % 3 === 0) add(cx + 0.02, cy + 0.34, cz + 0.28, 'C', 0.72);
      }
    } else if (classId === 'SUL') {
      // argyrodite: PS4 tetrahedra, halide, lithium cages
      const halide = lv.halide != null ? lv.halide : 0.15;
      for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) for (let iz = 0; iz < 2; iz++) {
        const cx = -0.6 + ix * 1.15, cy = -0.6 + iy * 1.15, cz = -0.6 + iz * 1.15;
        add(cx, cy, cz, 'P', 0.86);
        add(cx + 0.27, cy + 0.18, cz + 0.06, 'S', 0.98);
        add(cx - 0.24, cy + 0.15, cz + 0.18, 'S', 0.98);
        add(cx + 0.05, cy - 0.26, cz + 0.2, 'S', 0.98);
        add(cx - 0.06, cy + 0.05, cz - 0.3, 'S', 0.98);
        add(cx + 0.36, cy - 0.3, cz - 0.26, ((ix + iy + iz) / 3) < halide ? 'Br' : 'Cl', 0.94);
        add(cx - 0.36, cy + 0.32, cz + 0.34, 'Li', 0.66);
        add(cx + 0.3, cy + 0.34, cz - 0.34, 'Li', 0.62);
        add(cx - 0.32, cy - 0.34, cz - 0.28, 'Li', 0.62);
      }
      for (let i = 0; i < 26; i++) {
        const a = i * 2.399, r = 0.28 + (i % 5) * 0.11, y = -0.82 + (i % 9) * 0.2;
        add(Math.cos(a) * r, y, Math.sin(a) * r, i % 4 === 0 ? 'Br' : i % 3 === 0 ? 'Cl' : 'Li', i % 3 === 0 ? 0.72 : 0.58);
      }
    } else if (classId === 'OXE') {
      // garnet framework: La / Zr / Ta polyhedra + Li sites
      for (let ix = 0; ix < 3; ix++) for (let iy = 0; iy < 3; iy++) for (let iz = 0; iz < 3; iz++) {
        const cx = -0.72 + ix * 0.72, cy = -0.72 + iy * 0.72, cz = -0.72 + iz * 0.72;
        const r = (ix * 7 + iy * 5 + iz * 3) % 11;
        if (r < 4) add(cx, cy, cz, 'La', 1.06);
        else if (r < 7) add(cx, cy, cz, (lv.dopant || 0.5) > 0.55 && r === 6 ? 'Ta' : 'Zr', 0.96);
        else add(cx, cy, cz, 'O', 0.78);
        if ((ix + iy + iz) % 3 === 0) add(cx + 0.3, cy + 0.26, cz + 0.24, 'Li', 0.64);
        if ((ix * 2 + iy + iz) % 4 === 0) add(cx - 0.3, cy - 0.2, cz - 0.24, 'Li', 0.62);
        if ((ix + iz) % 4 === 0 && (iy + ix) % 3 === 0) add(cx + 0.16, cy - 0.32, cz + 0.3, 'Li', 0.58);
      }
    } else if (classId === 'HAL') {
      const ind = lv.in != null ? lv.in : 0.7;
      for (let ix = 0; ix < 3; ix++) for (let iy = 0; iy < 3; iy++) for (let iz = 0; iz < 3; iz++) {
        const cx = -0.72 + ix * 0.72, cy = -0.72 + iy * 0.72, cz = -0.72 + iz * 0.72;
        const r = (ix * 5 + iy * 7 + iz * 3) % 10;
        if (r < 5) add(cx, cy, cz, 'Cl', 0.92);
        else if (r < 8) add(cx, cy, cz, ((ix + iz + iy) % 3) / 2.4 < ind ? 'In' : 'Y', 0.98);
        else if (r < 9) add(cx, cy, cz, 'Li', 0.68);
        else add(cx, cy, cz, ((ix + iy) % 3 === 0) ? dopant : 'Cl', 0.82);
      }
      for (let i = 0; i < 18; i++) add(-0.75 + (i % 6) * 0.3, -0.7 + (Math.floor(i / 6) % 3) * 0.68, 0.2 + ((i * 3) % 5 - 2) * 0.22, 'Li', 0.52);
    } else if (classId === 'SCA') {
      // amorphous Si clusters embedded in curved carbon network
      const rng = L.mulberry32(L.hashString((c.id || 'virtual') + 'sca'));
      for (let i = 0; i < 34; i++) {
        const theta = i * 2.399, y = -0.7 + (i % 8) * 0.2, r = 0.15 + rng() * 0.5;
        add(Math.cos(theta) * r, y, Math.sin(theta) * r, i % 5 === 0 ? 'O' : i % 9 === 0 ? 'Li' : 'Si', 0.72 + rng() * 0.4);
      }
      // carbon flakes: hexagonal rings on three bent planes
      for (let f = 0; f < 3; f++) {
        const y0 = -0.5 + f * 0.55, rot = f * 0.7;
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 3;
          const x = Math.cos(a + rot) * 0.68 * (1 - f * 0.08), z = Math.sin(a + rot) * 0.68, y = y0 + Math.sin(a * 2 + rot) * 0.18;
          add(x, y, z, 'C', 0.74);
        }
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 3 + Math.PI / 6;
          add(Math.cos(a + rot) * 0.37, y0 + Math.sin(a * 2 + rot) * 0.1, Math.sin(a + rot) * 0.37, 'C', 0.64);
        }
      }
      for (let i = 0; i < 8; i++) { const a = i * 1.7; add(Math.cos(a) * 0.78, -0.8 + i * 0.22, Math.sin(a) * 0.72, i % 3 === 0 ? 'O' : 'C', 0.58); }
    } else if (classId === 'LMA') {
      // Li metal slab, interphase, cathode slab
      for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 5; iz++) {
        const x = -0.82 + ix * 0.41, z = -0.82 + iz * 0.41;
        for (let ly = 0; ly < 2; ly++) add(x + (ly % 2) * 0.18, -0.82 + ly * 0.26, z + (ix % 2) * 0.1, 'Li', 0.88);
        const r = (ix * 3 + iz * 5) % 11;
        add(x, -0.28 + ((ix + iz) % 2) * 0.06, z, r < 6 ? (c.coatingEl || 'F') : r < 9 ? 'Li' : 'N', 0.64);
        if ((ix + iz) % 2 === 0) add(x, 0.22 + ((ix * iz) % 3) * 0.05, z, 'O', 0.74);
        add(x + 0.1, 0.55, z, r < 5 ? 'Ni' : r < 8 ? 'Co' : 'Mn', 0.92);
        if (r % 4 === 0) add(x + 0.16, 0.78, z + 0.08, 'O', 0.7);
      }
      // vertical current collector bars
      for (let i = 0; i < 5; i++) add(0.92, -0.78 + i * 0.36, -0.1 + (i % 2) * 0.2, 'Ni', 0.8);
    } else if (classId === 'NPA') {
      // NASICON polyanion framework: PO4 clusters + V/Nb + Na channels
      for (let ix = 0; ix < 3; ix++) for (let iy = 0; iy < 3; iy++) for (let iz = 0; iz < 3; iz++) {
        const cx = -0.68 + ix * 0.66, cy = -0.66 + iy * 0.66, cz = -0.64 + iz * 0.66;
        add(cx, cy, cz, 'P', 0.78);
        add(cx + 0.24, cy + 0.12, cz + 0.1, 'O', 0.68);
        add(cx - 0.22, cy + 0.16, cz, 'O', 0.68);
        add(cx + 0.02, cy - 0.2, cz + 0.2, 'O', 0.68);
        add(cx + 0.04, cy + 0.04, cz - 0.27, 'O', 0.68);
        const r = (ix * 7 + iy * 3 + iz * 5) % 9;
        add(cx + 0.32, cy - 0.24, cz + 0.24, r < 3 ? 'Nb' : 'V', 0.95);
        add(cx - 0.3, cy + 0.3, cz - 0.26, ((ix + iy + iz) % 3 === 0) ? 'C' : 'Na', 0.7);
        if ((ix + iz) % 2 === 0) add(cx + 0.26, cy + 0.3, cz - 0.3, 'Na', 0.64);
      }
    }
    return { atoms, dopant };
  }

  function buildBonds(atoms) {
    const bonds = [];
    const n = atoms.length;
    const anions = new Set(['O', 'F', 'Cl', 'Br', 'S', 'N']);
    for (let i = 0; i < n; i++) {
      let count = 0;
      let best = null;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const a = atoms[i], b = atoms[j];
        const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 0.58 || d2 < 0.12) continue;
        const ok = (anions.has(a.el) && !anions.has(b.el)) || (!anions.has(a.el) && anions.has(b.el));
        if (!ok) continue;
        if (!best || d2 < best.d2) best = { j, d2 };
        if (count < 2) { bonds.push([i, j]); count++; }
      }
    }
    return bonds;
  }

  class StructureRenderer {
    constructor(canvas, candidate, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = opts;
      this.yaw = 0.58;
      this.pitch = -0.28;
      this.zoom = 1;
      this.auto = opts.auto !== false;
      this.running = false;
      this.dragging = false;
      this.lastX = 0; this.lastY = 0;
      this.visible = true;
      this.t0 = performance.now();
      this.setCandidate(candidate);
      this.bind();
      this.observer = new IntersectionObserver((entries) => {
        const e = entries[0];
        this.visible = e.isIntersecting;
        if (this.visible) this.start(); else this.stop();
      }, { threshold: 0.05 });
      this.observer.observe(canvas);
      this.start();
    }
    setCandidate(c) {
      this.candidate = c;
      this.spec = specFor(c || { classId: 'LRO', lv: {} });
      this.bonds = buildBonds(this.spec.atoms);
      this.dirty = true;
    }
    bind() {
      const cv = this.canvas;
      this._down = (e) => {
        this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY;
        cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
        cv.style.cursor = 'grabbing';
      };
      this._move = (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY;
        this.lastX = e.clientX; this.lastY = e.clientY;
        this.yaw += dx * 0.008;
        this.pitch = L.clamp(this.pitch + dy * 0.006, -1.15, 1.15);
      };
      this._up = (e) => { this.dragging = false; cv.style.cursor = 'grab'; };
      this._wheel = (e) => {
        e.preventDefault();
        this.zoom = L.clamp(this.zoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.72, 1.75);
      };
      cv.addEventListener('pointerdown', this._down);
      cv.addEventListener('pointermove', this._move);
      cv.addEventListener('pointerup', this._up);
      cv.addEventListener('pointercancel', this._up);
      cv.addEventListener('wheel', this._wheel, { passive: false });
      cv.style.cursor = 'grab';
    }
    start() {
      if (this.running) return;
      this.running = true;
      const loop = (t) => {
        if (!this.running) return;
        if (!this.visible) { this.running = false; return; }
        if (this.auto && !this.dragging) this.yaw += 0.0022;
        this.draw(t);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    stop() { this.running = false; }
    destroy() { this.stop(); this.observer && this.observer.disconnect(); }

    project(a, cx, cy, scale) {
      const cyaw = Math.cos(this.yaw), syaw = Math.sin(this.yaw);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      let x = a.x * cyaw - a.z * syaw;
      let z = a.x * syaw + a.z * cyaw;
      let y = a.y * cp - z * sp;
      let z2 = a.y * sp + z * cp;
      const persp = 3.6 / (3.6 + z2);
      return { x: cx + x * scale * persp, y: cy + y * scale * persp, z: z2, s: persp };
    }

    draw(t) {
      const cv = this.canvas;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      }
      const ctx = this.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // background: soft radial haze + orbital rings
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.47, 4, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      bg.addColorStop(0, 'rgba(126, 236, 191, 0.11)');
      bg.addColorStop(0.45, 'rgba(16, 46, 39, 0.10)');
      bg.addColorStop(1, 'rgba(4, 12, 10, 0)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = 'rgba(157,242,198,0.055)';
      ctx.lineWidth = 1;
      const rings = 3;
      for (let i = 1; i <= rings; i++) {
        ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.52, Math.min(w, h) * 0.18 * i, Math.min(w, h) * 0.065 * i, -0.22, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();

      const cx = w * 0.5, cy = h * 0.52;
      const base = Math.min(w, h) * (this.opts.scale || 0.385) * this.zoom;
      const atoms = this.spec.atoms;

      // cell wireframe
      const c = 0.92;
      const corners = [[-c, -c, -c], [c, -c, -c], [c, c, -c], [-c, c, -c], [-c, -c, c], [c, -c, c], [c, c, c], [-c, c, c]];
      const projC = corners.map(([x, y, z]) => this.project({ x, y, z }, cx, cy, base));
      const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
      ctx.save();
      ctx.lineWidth = 0.8;
      edges.forEach(([i, j]) => {
        ctx.strokeStyle = 'rgba(157,242,198,0.10)';
        ctx.beginPath(); ctx.moveTo(projC[i].x, projC[i].y); ctx.lineTo(projC[j].x, projC[j].y); ctx.stroke();
      });
      ctx.restore();

      // project all atoms
      const pa = atoms.map((a) => {
        const p = this.project(a, cx, cy, base);
        return { a, p };
      });
      const zs = pa.map((x) => x.p.z);
      const zmin = Math.min(...zs), zmax = Math.max(...zs);
      const depth = (z) => 1 - (z - zmin) / (zmax - zmin + 0.0001);

      // bonds: draw far to near
      const bondList = this.bonds.map(([i, j]) => ({ i, j, z: (pa[i].p.z + pa[j].p.z) / 2 })).sort((a, b) => b.z - a.z);
      ctx.lineCap = 'round';
      bondList.forEach((b) => {
        const A = pa[b.i], B = pa[b.j];
        const d = (depth(A.p.z) + depth(B.p.z)) / 2;
        ctx.strokeStyle = `rgba(170, 214, 200, ${0.08 + d * 0.16})`;
        ctx.lineWidth = 0.75 + d * 1.3;
        ctx.beginPath(); ctx.moveTo(A.p.x, A.p.y); ctx.lineTo(B.p.x, B.p.y); ctx.stroke();
      });

      // atoms far to near
      const order = pa.slice().sort((u, v) => v.p.z - u.p.z);
      order.forEach(({ a, p }) => {
        const d = depth(p.z);
        const el = a.el in ELEMENT_COLORS ? a.el : 'Ni';
        const col = ELEMENT_COLORS[el];
        const r = Math.max(1.8, (ELEMENT_RADII[el] || 0.85) * a.scale * (Math.min(w, h) / 300) * 5.2 * p.s * this.zoom);
        const alpha = 0.46 + d * 0.54;
        // outer glow
        ctx.save();
        ctx.globalAlpha = 0.10 + d * 0.18;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.85, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // sphere
        const g = ctx.createRadialGradient(p.x - r * 0.34, p.y - r * 0.38, r * 0.1, p.x, p.y, r * 1.05);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.18, col);
        g.addColorStop(0.75, shade(col, -0.28));
        g.addColorStop(1, shade(col, -0.62));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = 'rgba(255,255,255,0.38)';
        ctx.lineWidth = 0.55;
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // small scanline / corner ticks for scientific instrument feel
      ctx.save();
      ctx.strokeStyle = 'rgba(157,242,198,0.18)';
      ctx.lineWidth = 1;
      const m = 14, len = 8;
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.beginPath(); ctx.moveTo(x + sx * len, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * len); ctx.stroke();
      });
      ctx.restore();
    }
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const f = (c) => Math.round(L.clamp(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt, 0, 255));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }

  L.mountStructure = function (canvas, candidate, opts = {}) {
    if (!canvas) return null;
    if (canvas._structureRenderer) {
      canvas._structureRenderer.setCandidate(candidate);
      return canvas._structureRenderer;
    }
    canvas._structureRenderer = new StructureRenderer(canvas, candidate, opts);
    return canvas._structureRenderer;
  };
  L.unmountStructure = function (canvas) {
    if (canvas && canvas._structureRenderer) {
      canvas._structureRenderer.destroy();
      canvas._structureRenderer = null;
    }
  };
  L.ELEMENT_COLORS = ELEMENT_COLORS;
})();
