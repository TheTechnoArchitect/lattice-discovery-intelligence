/* ============================================================
   LATTICE · WebGL 3D materials universe
   Lightweight custom renderer · no external libraries
   ============================================================ */
(function () {
  'use strict';
  const L = window.Lattice;

  /* ---------- tiny mat4 helpers (column-major) ---------- */
  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }
  function lookAt(eye, center, up) {
    const zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
    let zl = Math.hypot(zx, zy, zz) || 1; const z = [zx / zl, zy / zl, zz / zl];
    let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]];
    let xl = Math.hypot(x[0], x[1], x[2]) || 1; x = [x[0] / xl, x[1] / xl, x[2] / xl];
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]),
      -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]),
      -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]),
      1,
    ]);
  }
  function multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function hexRgb(hex) {
    const h = hex.replace('#', '');
    const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    return [parseInt(v.slice(0, 2), 16) / 255, parseInt(v.slice(2, 4), 16) / 255, parseInt(v.slice(4, 6), 16) / 255];
  }
  const grad = [
    { t: 38, c: [0.18, 0.42, 0.39] },
    { t: 52, c: [0.34, 0.74, 0.65] },
    { t: 64, c: [0.72, 0.94, 0.55] },
    { t: 76, c: [0.96, 0.77, 0.42] },
  ];
  function potColor(p) {
    if (p <= grad[0].t) return grad[0].c;
    for (let i = 1; i < grad.length; i++) {
      if (p <= grad[i].t) {
        const a = grad[i - 1], b = grad[i], t = (p - a.t) / (b.t - a.t);
        return [a.c[0] + (b.c[0] - a.c[0]) * t, a.c[1] + (b.c[1] - a.c[1]) * t, a.c[2] + (b.c[2] - a.c[2]) * t];
      }
    }
    return grad[grad.length - 1].c;
  }
  const STATUS_COLORS = {
    'Predicted': [0.26, 0.55, 0.49], 'Screened': [0.43, 0.82, 0.92], 'Validated': [0.64, 0.96, 0.79],
    'Contested': [1.0, 0.56, 0.48], 'Underperforming': [0.64, 0.46, 0.46],
  };

  /* ---------- shaders ---------- */
  const POINT_VS = `
    attribute vec3 a_pos;
    attribute vec3 a_color;
    attribute float a_size;
    attribute float a_alpha;
    attribute float a_flag;
    uniform mat4 u_mvp;
    uniform float u_sizeMul;
    uniform float u_pointScale;
    varying vec3 v_color;
    varying float v_alpha;
    varying float v_flag;
    void main() {
      gl_Position = u_mvp * vec4(a_pos, 1.0);
      float persp = u_pointScale / max(0.75, gl_Position.w);
      gl_PointSize = clamp(a_size * u_sizeMul * persp, 0.0, 64.0);
      v_color = a_color;
      v_alpha = a_alpha;
      v_flag = a_flag;
    }
  `;
  const POINT_FS = `
    precision mediump float;
    uniform float u_mode;
    uniform float u_ringBit;
    uniform float u_alphaMul;
    varying vec3 v_color;
    varying float v_alpha;
    varying float v_flag;
    void main() {
      vec2 pc = gl_PointCoord - 0.5;
      float d = length(pc);
      float a = 0.0;
      if (u_mode < 0.5) {
        a = smoothstep(0.5, 0.15, d);
        float core = smoothstep(0.34, 0.0, d);
        vec3 c = v_color * (0.74 + 0.52 * core) + vec3(0.2) * core;
        gl_FragColor = vec4(c, a * v_alpha * u_alphaMul);
      } else if (u_mode < 1.5) {
        a = pow(smoothstep(0.5, 0.0, d), 2.3);
        gl_FragColor = vec4(v_color, a * v_alpha * u_alphaMul);
      } else {
        float ring = smoothstep(0.5, 0.43, d) - smoothstep(0.36, 0.28, d);
        float bit = mod(floor(v_flag / u_ringBit), 2.0);
        gl_FragColor = vec4(v_color, ring * bit * v_alpha * u_alphaMul);
      }
    }
  `;
  const LINE_VS = `
    attribute vec3 a_pos;
    attribute vec4 a_color;
    uniform mat4 u_mvp;
    varying vec4 v_color;
    void main() {
      gl_Position = u_mvp * vec4(a_pos, 1.0);
      v_color = a_color;
    }
  `;
  const LINE_FS = `
    precision mediump float;
    varying vec4 v_color;
    void main() { gl_FragColor = v_color; }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader compile error');
    return sh;
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'program link error');
    return p;
  }

  class UniverseRenderer {
    constructor(canvas, candidates, opts = {}) {
      this.canvas = canvas;
      this.candidates = candidates;
      this.N = candidates.length;
      this.opts = opts;
      this.mode = opts.mode || 'universe';
      this.colorMode = opts.colorMode || 'class';
      this.autoRotate = opts.autoRotate !== false;
      this.yaw = 0.62; this.pitch = 0.3; this.dist = 7.25;
      this.zoomAnim = null;
      this.visible = new Uint8Array(this.N);
      this.visible.fill(1);
      this.flags = new Uint8Array(this.N);
      this.hoverIndex = -1;
      this.selectedIndex = -1;
      this.dragging = false; this.moved = 0; this.lastX = 0; this.lastY = 0;
      this.pointer = { x: -1, y: -1 };
      this.running = false; this.inView = true;
      this.frame = 0;
      this.proj = new Float32Array(this.N * 3);
      this.onCamera = opts.onCamera || null;
      this.onHover = opts.onHover || null;
      this.onSelect = opts.onSelect || null;
      this.onReady = opts.onReady || null;
      this.sizeMode = 'potential';
      this.pData = new Float32Array(this.N * 9);

      this.gl = null;
      try {
        this.gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
      } catch (e) { this.gl = null; }
      this.use2D = !this.gl;
      if (this.gl) this.initGL();
      this.buildPointData();
      this.buildLines();
      this.bind();
      this.observer = new IntersectionObserver((entries) => {
        this.inView = entries[0].isIntersecting;
        if (this.inView) this.start(); else this.stop();
      }, { threshold: 0.02 });
      this.observer.observe(canvas);
      this.start();
      if (this.onReady) this.onReady(this);
    }

    initGL() {
      const gl = this.gl;
      this.pPoint = program(gl, POINT_VS, POINT_FS);
      this.pLine = program(gl, LINE_VS, LINE_FS);
      this.loc = {
        pPos: gl.getAttribLocation(this.pPoint, 'a_pos'), pCol: gl.getAttribLocation(this.pPoint, 'a_color'),
        pSize: gl.getAttribLocation(this.pPoint, 'a_size'), pAlpha: gl.getAttribLocation(this.pPoint, 'a_alpha'),
        pFlag: gl.getAttribLocation(this.pPoint, 'a_flag'), pMvp: gl.getUniformLocation(this.pPoint, 'u_mvp'),
        pSizeMul: gl.getUniformLocation(this.pPoint, 'u_sizeMul'), pPointScale: gl.getUniformLocation(this.pPoint, 'u_pointScale'),
        pMode: gl.getUniformLocation(this.pPoint, 'u_mode'), pRingBit: gl.getUniformLocation(this.pPoint, 'u_ringBit'),
        pAlphaMul: gl.getUniformLocation(this.pPoint, 'u_alphaMul'),
        lPos: gl.getAttribLocation(this.pLine, 'a_pos'), lCol: gl.getAttribLocation(this.pLine, 'a_color'),
        lMvp: gl.getUniformLocation(this.pLine, 'u_mvp'),
      };
      this.pBuf = gl.createBuffer();
      this.lBuf = gl.createBuffer();
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
    }

    buildPointData() {
      const d = this.pData;
      if (!d) return;
      for (let i = 0; i < this.N; i++) {
        const c = this.candidates[i];
        const p = this.mode === 'property' ? c.p3 : c.u;
        const o = i * 9;
        d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2];
        this.writeColor(i);
        let size;
        if (this.sizeMode === 'uncertainty') {
          size = 0.72 + L.clamp((c.energySigma - 8) / 52, 0, 1) * 1.45 + (c.status === 'Predicted' ? 0.12 : 0);
        } else {
          size = 0.78 + L.clamp((c.potential - 42) / 34, 0, 1) * 0.7;
          if (c.status === 'Validated') size += 0.18;
        }
        if (this.mode === 'property') size *= 0.95;
        d[o + 6] = size;
        d[o + 7] = this.visible[i] ? (0.46 + L.clamp((c.potential - 42) / 34, 0, 1) * 0.45) : 0;
        d[o + 8] = this.flags[i];
      }
      const gl = this.gl;
      if (gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf);
        gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
      }
    }

    writeColor(i) {
      const d = this.pData; if (!d) return;
      const c = this.candidates[i];
      let col;
      if (this.colorMode === 'potential') col = potColor(c.potential);
      else if (this.colorMode === 'status') col = STATUS_COLORS[c.status] || STATUS_COLORS.Predicted;
      else col = hexRgb(c.color);
      const o = i * 9;
      d[o + 3] = col[0]; d[o + 4] = col[1]; d[o + 5] = col[2];
    }

    refreshAlpha() {
      const d = this.pData; if (!d) return;
      for (let i = 0; i < this.N; i++) {
        const c = this.candidates[i];
        d[i * 9 + 7] = this.visible[i] ? (0.46 + L.clamp((c.potential - 42) / 34, 0, 1) * 0.45) : 0;
        d[i * 9 + 8] = this.flags[i];
      }
      const gl = this.gl;
      if (gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
      }
    }

    setVisible(predicate) {
      let count = 0;
      for (let i = 0; i < this.N; i++) {
        const v = predicate(this.candidates[i], i) ? 1 : 0;
        this.visible[i] = v; count += v;
      }
      this.refreshAlpha();
      return count;
    }
    setPareto(flags) { this.flags = flags; this.refreshAlpha(); }
    setMode(mode) {
      if (this.mode === mode) return;
      this.mode = mode;
      this.buildPointData();
      this.buildLines();
    }
    setColorMode(mode) {
      if (this.colorMode === mode) return;
      this.colorMode = mode;
      for (let i = 0; i < this.N; i++) this.writeColor(i);
      this.refreshAlpha();
    }
    setSelected(candidateId) {
      this.selectedIndex = this.candidates.findIndex((c) => c.id === candidateId);
    }
    setSizeMode(mode) {
      if (this.sizeMode === mode) return;
      this.sizeMode = mode;
      const d = this.pData;
      for (let i = 0; i < this.N; i++) {
        const c = this.candidates[i];
        let size;
        if (this.sizeMode === 'uncertainty') size = 0.72 + L.clamp((c.energySigma - 8) / 52, 0, 1) * 1.45 + (c.status === 'Predicted' ? 0.12 : 0);
        else { size = 0.78 + L.clamp((c.potential - 42) / 34, 0, 1) * 0.7; if (c.status === 'Validated') size += 0.18; }
        if (this.mode === 'property') size *= 0.95;
        d[i * 9 + 6] = size;
      }
      if (this.gl) { this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.pBuf); this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, d); }
    }
    setZoom(mult) { this.dist = L.clamp(this.dist * mult, 3.0, 15.0); }
    resetView() { this.yaw = 0.62; this.pitch = 0.3; this.dist = 7.25; }

    buildLines() {
      const verts = [];
      const push = (p, c, a) => verts.push(p[0], p[1], p[2], c[0], c[1], c[2], a);
      const line = (p1, p2, c, a) => { push(p1, c, a); push(p2, c, a); };
      const grid = [0.36, 0.58, 0.5];
      if (this.mode === 'property') {
        const g = [0.34, 0.6, 0.52];
        const lo = -1.9, hi = 1.9, step = 0.38;
        // back planes
        for (let v = lo; v <= hi + 0.001; v += step) {
          line([v, lo, lo], [v, hi, lo], g, 0.07);
          line([lo, v, lo], [hi, v, lo], g, 0.07);
          line([lo, lo, v], [lo, hi, v], g, 0.065);
          line([lo, lo, v], [hi, lo, v], g, 0.065);
        }
        // three axes from corner
        line([lo, lo, lo], [hi, lo, lo], [0.64, 0.95, 0.78], 0.75);
        line([lo, lo, lo], [lo, hi, lo], [0.72, 0.63, 1.0], 0.75);
        line([lo, lo, lo], [lo, lo, hi], [0.96, 0.77, 0.42], 0.75);
        for (let v = lo; v <= hi + 0.001; v += step) {
          line([v, lo, lo], [v, lo - 0.08, lo], [0.64, 0.95, 0.78], 0.45);
          line([lo, v, lo], [lo - 0.08, v, lo], [0.72, 0.63, 1.0], 0.45);
          line([lo, lo, v], [lo - 0.08, lo, v], [0.96, 0.77, 0.42], 0.45);
        }
      } else {
        const lo = -2.35, hi = 2.35, step = 0.47;
        for (let v = lo; v <= hi + 0.001; v += step) {
          line([v, lo, lo], [v, lo, hi], grid, 0.075);
          line([lo, lo, v], [hi, lo, v], grid, 0.075);
        }
        // floating frame above the floor
        for (let s of [-1, 1]) {
          line([-2.35 * s, -2.35, -2.35], [-2.35 * s, 2.35, -2.35], [0.36, 0.58, 0.5], 0.055);
          line([-2.35, -2.35, -2.35 * s], [-2.35, 2.35, -2.35 * s], [0.36, 0.58, 0.5], 0.055);
        }
        // centre ring on floor
        for (let k = 0; k < 72; k++) {
          const a1 = k / 72 * Math.PI * 2, a2 = (k + 1) / 72 * Math.PI * 2;
          line([Math.cos(a1) * 2.1, -2.35, Math.sin(a1) * 2.1], [Math.cos(a2) * 2.1, -2.35, Math.sin(a2) * 2.1], [0.45, 0.7, 0.6], 0.09);
        }
      }
      this.lineData = new Float32Array(verts);
      this.lineCount = verts.length / 7;
      const gl = this.gl;
      if (gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lBuf);
        gl.bufferData(gl.ARRAY_BUFFER, this.lineData, gl.STATIC_DRAW);
      }
    }

    bind() {
      const cv = this.canvas;
      this._down = (e) => {
        if (e.button === 2) return;
        this.dragging = true; this.moved = 0; this.lastX = e.clientX; this.lastY = e.clientY;
        cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
        cv.style.cursor = 'grabbing';
      };
      this._move = (e) => {
        const rect = cv.getBoundingClientRect();
        this.pointer.x = e.clientX - rect.left; this.pointer.y = e.clientY - rect.top;
        if (this.dragging) {
          const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY;
          this.lastX = e.clientX; this.lastY = e.clientY;
          this.moved += Math.abs(dx) + Math.abs(dy);
          this.yaw -= dx * 0.0048;
          this.pitch = L.clamp(this.pitch + dy * 0.0036, -1.25, 1.25);
          cv.style.cursor = 'grabbing';
        } else {
          this.hoverTest();
        }
      };
      this._up = (e) => {
        const wasDrag = this.dragging;
        this.dragging = false;
        cv.style.cursor = this.hoverIndex >= 0 ? 'pointer' : 'grab';
        if (wasDrag && this.moved < 5) this.clickTest(e);
      };
      this._wheel = (e) => {
        e.preventDefault();
        this.dist = L.clamp(this.dist * Math.exp(e.deltaY * 0.0009), 3.0, 15.0);
      };
      this._dbl = () => this.resetView();
      this._leave = () => { this.hoverIndex = -1; if (this.onHover) this.onHover(null, -1); };
      cv.addEventListener('pointerdown', this._down);
      cv.addEventListener('pointermove', this._move);
      cv.addEventListener('pointerup', this._up);
      cv.addEventListener('pointercancel', this._up);
      cv.addEventListener('wheel', this._wheel, { passive: false });
      cv.addEventListener('dblclick', this._dbl);
      cv.addEventListener('pointerleave', this._leave);
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.style.cursor = 'grab';
    }

    hoverTest() {
      const idx = this.pick(this.pointer.x, this.pointer.y, 11);
      if (idx !== this.hoverIndex) {
        this.hoverIndex = idx;
        this.canvas.style.cursor = idx >= 0 ? 'pointer' : 'grab';
        if (this.onHover) this.onHover(idx >= 0 ? this.candidates[idx] : null, idx);
      }
    }
    clickTest(e) {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      const idx = this.pick(x, y, 15);
      if (idx >= 0) {
        this.selectedIndex = idx;
        if (this.onSelect) this.onSelect(this.candidates[idx], idx);
      } else if (this.onSelect) this.onSelect(null, -1);
    }
    pick(px, py, radius) {
      let best = -1, bestD = radius * radius;
      const proj = this.proj;
      for (let i = 0; i < this.N; i++) {
        if (!this.visible[i]) continue;
        const x = proj[i * 3], y = proj[i * 3 + 1], w = proj[i * 3 + 2];
        if (w <= 0) continue;
        const dx = x - px, dy = y - py, d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }

    start() {
      if (this.running) return;
      this.running = true;
      const loop = () => {
        if (!this.running) return;
        if (!this.inView || !this.canvas.isConnected) { this.running = false; return; }
        this.frame++;
        if (this.autoRotate && !this.dragging) this.yaw += 0.00055;
        this.draw();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    stop() { this.running = false; }

    cameraMatrices(w, h) {
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      const eye = [this.dist * cp * sy, this.dist * sp, this.dist * cp * cy];
      const view = lookAt(eye, [0, 0, 0], [0, 1, 0]);
      const proj = perspective(31 * Math.PI / 180, w / h, 0.1, 80);
      return { mvp: multiply(proj, view) };
    }

    projectPoint(pos, mvp, w, h) {
      const x = pos[0], y = pos[1], z = pos[2];
      const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
      if (cw <= 0.01) return null;
      const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
      const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
      const cz = mvp[2] * x + mvp[6] * y + mvp[10] * z + mvp[14];
      const nx = cx / cw, ny = cy / cw, nz = cz / cw;
      return { x: (nx * 0.5 + 0.5) * w, y: (1 - (ny * 0.5 + 0.5)) * h, w: cw, ndcZ: nz };
    }
    projectWorld(pos) {
      if (!this.lastMvp) return null;
      return this.projectPoint(pos, this.lastMvp, this.cssW || this.canvas.clientWidth, this.cssH || this.canvas.clientHeight);
    }

    draw() {
      const cv = this.canvas, w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; if (this.use2D) this.ctx2d = cv.getContext('2d'); }
      this.cssW = w; this.cssH = h;
      const cam = this.cameraMatrices(w, h);
      this.lastMvp = cam.mvp;
      // CPU projection for picking and overlays
      const mvp = cam.mvp;
      const d = this.pData;
      const proj = this.proj;
      for (let i = 0; i < this.N; i++) {
        const o = i * 9;
        const x = d[o], y = d[o + 1], z = d[o + 2];
        const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
        if (cw <= 0.05) { proj[i * 3 + 2] = -1; continue; }
        const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
        const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
        proj[i * 3] = (cx / cw * 0.5 + 0.5) * w;
        proj[i * 3 + 1] = (1 - (cy / cw * 0.5 + 0.5)) * h;
        proj[i * 3 + 2] = cw;
      }
      if (this.onCamera && this.frame % 2 === 0) this.onCamera(this);

      if (this.use2D) { this.draw2D(w, h, dpr, mvp); return; }
      const gl = this.gl;
      gl.viewport(0, 0, bw, bh);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // lines
      gl.useProgram(this.pLine);
      gl.uniformMatrix4fv(this.loc.lMvp, false, mvp);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lBuf);
      gl.enableVertexAttribArray(this.loc.lPos); gl.enableVertexAttribArray(this.loc.lCol);
      gl.vertexAttribPointer(this.loc.lPos, 3, gl.FLOAT, false, 7 * 4, 0);
      gl.vertexAttribPointer(this.loc.lCol, 4, gl.FLOAT, false, 7 * 4, 3 * 4);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.LINES, 0, this.lineCount);
      gl.disableVertexAttribArray(this.loc.lPos); gl.disableVertexAttribArray(this.loc.lCol);

      // points
      gl.useProgram(this.pPoint);
      gl.uniformMatrix4fv(this.loc.pMvp, false, mvp);
      gl.uniform1f(this.loc.pPointScale, bh * 0.050);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf);
      const stride = 9 * 4;
      gl.enableVertexAttribArray(this.loc.pPos); gl.vertexAttribPointer(this.loc.pPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(this.loc.pCol); gl.vertexAttribPointer(this.loc.pCol, 3, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(this.loc.pSize); gl.vertexAttribPointer(this.loc.pSize, 1, gl.FLOAT, false, stride, 6 * 4);
      gl.enableVertexAttribArray(this.loc.pAlpha); gl.vertexAttribPointer(this.loc.pAlpha, 1, gl.FLOAT, false, stride, 7 * 4);
      gl.enableVertexAttribArray(this.loc.pFlag); gl.vertexAttribPointer(this.loc.pFlag, 1, gl.FLOAT, false, stride, 8 * 4);

      // 1 — additive halo
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(this.loc.pMode, 1); gl.uniform1f(this.loc.pSizeMul, 2.35); gl.uniform1f(this.loc.pAlphaMul, 0.16); gl.uniform1f(this.loc.pRingBit, 0);
      gl.drawArrays(gl.POINTS, 0, this.N);

      // 2 — crisp core, normal alpha
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(this.loc.pMode, 0); gl.uniform1f(this.loc.pSizeMul, 1.0); gl.uniform1f(this.loc.pAlphaMul, 1.0);
      gl.drawArrays(gl.POINTS, 0, this.N);

      // 3 — validated ring (bit 1, white-mint)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(this.loc.pMode, 2); gl.uniform1f(this.loc.pSizeMul, 2.15); gl.uniform1f(this.loc.pAlphaMul, 0.78); gl.uniform1f(this.loc.pRingBit, 1);
      gl.drawArrays(gl.POINTS, 0, this.N);

      // 4 — Pareto frontier ring (bit 2, lime-gold)
      gl.uniform1f(this.loc.pSizeMul, 2.65); gl.uniform1f(this.loc.pAlphaMul, 0.66); gl.uniform1f(this.loc.pRingBit, 2);
      gl.drawArrays(gl.POINTS, 0, this.N);

      // restore state
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disableVertexAttribArray(this.loc.pPos); gl.disableVertexAttribArray(this.loc.pCol);
      gl.disableVertexAttribArray(this.loc.pSize); gl.disableVertexAttribArray(this.loc.pAlpha); gl.disableVertexAttribArray(this.loc.pFlag);
    }

    draw2D(w, h, dpr, mvp) {
      // graceful fallback if WebGL is unavailable
      const ctx = this.ctx2d || (this.ctx2d = this.canvas.getContext('2d'));
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const d = this.pData;
      for (let i = 0; i < this.N; i++) {
        if (!this.visible[i]) continue;
        const x = this.proj[i * 3], y = this.proj[i * 3 + 1], ww = this.proj[i * 3 + 2];
        if (ww <= 0) continue;
        const o = i * 9;
        const r = Math.max(0.8, 1.6 * (7.25 / ww)) * (0.7 + (d[o + 6] - 0.8) * 0.6);
        ctx.fillStyle = `rgba(${Math.round(d[o + 3] * 255)},${Math.round(d[o + 4] * 255)},${Math.round(d[o + 5] * 255)},${0.75})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  L.UniverseRenderer = UniverseRenderer;
})();
