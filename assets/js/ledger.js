/* The ledger: 4,000 dots that re-lay themselves for each chapter.
 *
 * Every layout illustrates how that job's work operated. The shapes are drawn
 * for this page from a seeded random generator and carry no company data.
 * Each layout also places plain labels (chips, a cutoff line, column names)
 * in the #ledger-notes overlay, so a first-time reader needs no legend:
 *   hero      a plain grid (unused since the hero left the ledger)
 *   nubank20  applicants ranked by score; below the cutoff dims, the A/B slice turns red
 *   klar22    dots sized by expected value; negative value shrinks, top tenth red
 *   cohorts   one group of customers over 24 months: most defaults in the first 3 payments, then a flat tail
 *   kontempo  businesses in five risk grades; the declined grade is red
 *   tepper    one square per MBA course, a column per mini; the last semester is red
 *   nvidia    quarterly revenue stacked by vertical; forecast quarters red
 *
 * Motion runs only while a transition is in flight, then the loop stops.
 */
(() => {
  const canvas = document.getElementById('ledger-canvas');
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  const section = canvas.closest('.ledger');
  const steps = Array.from(section.querySelectorAll('.step'));
  const caption = document.getElementById('ledger-caption');
  const capText = document.getElementById('ledger-caption-text');
  const keyText = document.getElementById('ledger-key');
  const notesEl = document.getElementById('ledger-notes');
  const ticks = Array.from(document.querySelectorAll('#ledger-progress span'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const N = 4000;
  const COLS = 80, ROWS = 50;           // base grid, aspect 1.6
  const FCOLS = 400, FROWS = 250;       // optional background field (unused by current layouts)

  // seeded random, so the illustrations look the same on every visit
  function seeded(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = seeded(20200601);
  const SCORE = new Float32Array(4000), VALUE = new Float32Array(4000);
  for (let i = 0; i < 4000; i++) {
    SCORE[i] = rnd();
    // skewed expected value: most small, a long positive tail, some negative
    const u = rnd(), v = rnd();
    VALUE[i] = Math.pow(u, 2.2) * 1.4 - 0.32 + (v - 0.5) * 0.12;
  }
  const rankBy = (arr) => {
    const idx = Array.from(arr, (_, i) => i).sort((a, b) => arr[a] - arr[b]);
    const rank = new Int32Array(arr.length);
    idx.forEach((p, k) => { rank[p] = k; });
    return rank;
  };
  const SCORE_RANK = rankBy(SCORE), VALUE_RANK = rankBy(VALUE);

  const rootStyle = getComputedStyle(document.documentElement);
  const DOT = rgb(rootStyle.getPropertyValue('--ink-dot').trim() || '#efe9de');
  const ACC = rgb(rootStyle.getPropertyValue('--ink-accent').trim() || '#ea6a47');

  // current, from, to
  const X = new Float32Array(N), Y = new Float32Array(N), S = new Float32Array(N), A = new Float32Array(N), C = new Float32Array(N);
  const fX = new Float32Array(N), fY = new Float32Array(N), fS = new Float32Array(N), fA = new Float32Array(N), fC = new Float32Array(N);
  const tX = new Float32Array(N), tY = new Float32Array(N), tS = new Float32Array(N), tA = new Float32Array(N), tC = new Float32Array(N);
  const D = new Float32Array(N);        // per-particle delay
  const jitter = new Float32Array(N);
  for (let i = 0; i < N; i++) jitter[i] = Math.random();

  const field = { a: 0, from: 0, to: 0 };
  const fieldCanvas = document.createElement('canvas');
  let fieldReady = false;

  let W = 0, H = 0, dpr = 1, R = { x: 0, y: 0, w: 0, h: 0 }, mobile = false;
  let layout = null, activeIndex = -1;
  let t0 = 0, dur = 1100, running = false, visible = true, started = false;

  /* ---------- geometry ---------- */
  function measure() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    mobile = W <= 960;

    const gutter = parseFloat(getComputedStyle(section).getPropertyValue('--gutter')) || Math.min(64, Math.max(20, W * 0.044));
    const navH = mobile ? 56 : 64;
    let x, y, w, h;
    if (mobile) {
      w = W - gutter * 2;
      h = w / 1.6;
      const maxH = H * 0.32;
      if (h > maxH) { h = maxH; w = h * 1.6; }
      x = (W - w) / 2;
      y = navH + 36;
    } else {
      const maxWrap = 1320 + gutter * 2;
      const left = Math.max(0, (W - maxWrap) / 2) + gutter;
      const right = W - left;
      const textRight = left + Math.min(W * 0.45, 620);
      const availL = Math.max(textRight + 56, W * 0.5);
      const availW = right - availL;
      const top = H * 0.2, bottom = H * 0.76;
      const availH = bottom - top;
      w = availW; h = w / 1.6;
      if (h > availH) { h = availH; w = h * 1.6; }
      x = availL + (availW - w) / 2;
      y = top + (availH - h) / 2;
    }
    R = { x, y, w, h };
    section.style.setProperty('--rx', x + 'px');
    section.style.setProperty('--ry', y + 'px');
    section.style.setProperty('--rw', w + 'px');
    section.style.setProperty('--rh', h + 'px');
    fieldReady = false;
  }

  function gridPos(k) {
    // column-major, so waves sweep left to right
    return [Math.floor(k / ROWS), k % ROWS];
  }

  function buildField() {
    const f = R.w / FCOLS;
    const s = Math.max(f * 0.56, 0.6);
    fieldCanvas.width = canvas.width;
    fieldCanvas.height = canvas.height;
    const g = fieldCanvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = `rgba(${DOT[0]},${DOT[1]},${DOT[2]},0.22)`;
    for (let r = 0; r < FROWS; r++) {
      const yy = R.y + r * f + (f - s) / 2;
      for (let c = 0; c < FCOLS; c++) {
        g.fillRect(R.x + c * f + (f - s) / 2, yy, s, s);
      }
    }
    fieldReady = true;
  }

  /* ---------- labels ----------
   * Layouts push plain-language labels here; render() turns them into DOM.
   *   chip   {x, y, text, at, accent, maxW}    a small tag over or beside the dots
   *   chips  {x, y, at, items:[{text, accent}], maxW}  a stack of tags
   *   text   {x, y, text, at, accent}          a bare label, used under columns
   *   vline  {x, y1, y2, accent}               a thin vertical rule, e.g. a cutoff
   *   hline  {x1, x2, y, accent}               a thin bracket over or under a group
   * `at` is the anchor point of the element: c, t, b, l, r, tl, tr, bl, br.
   */
  let notes = [];
  const note = (n) => { notes.push(n); };

  /* ---------- layouts ---------- */
  const hide = (i) => set(i, X[i], Y[i], 0, 0, C[i]);
  const layouts = {
    hero() {
      const cell = R.w / COLS, s = cell * 0.56;
      for (let i = 0; i < N; i++) {
        const [c, r] = gridPos(i);
        set(i, R.x + (c + 0.5) * cell, R.y + (r + 0.5) * cell, s, 0.86, 0);
      }
      return 0;
    },
    // applicants ranked by score, lowest on the left
    nubank20() {
      const cell = R.w / COLS, s = cell * 0.56;
      const CUT = 24, AB = 18; // columns below CUT are declined; AB..CUT-1 is the test slice
      for (let i = 0; i < N; i++) {
        const [c, r] = gridPos(SCORE_RANK[i]);
        const declined = c < CUT, test = c >= AB && c < CUT;
        set(i, R.x + (c + 0.5) * cell, R.y + (r + 0.5) * cell, s, test ? 1 : declined ? 0.16 : 0.92, test ? 1 : 0);
      }
      const cutX = R.x + CUT * cell;
      note({ kind: 'vline', x: cutX, y1: R.y - 6, y2: R.y + R.h + 6 });
      note({ kind: 'text', x: cutX, y: R.y - 12, at: 'b', text: 'Cutoff' });
      note({ kind: 'chip', x: R.x + (AB / 2) * cell, y: R.y + R.h / 2, at: 'c', text: 'Declined', maxW: AB * cell - 8 });
      note({ kind: 'chip', x: R.x + ((CUT + COLS) / 2) * cell, y: R.y + R.h / 2, at: 'c', text: 'Approved' });
      note({ kind: 'chip', x: R.x + ((AB + CUT) / 2) * cell, y: R.y + R.h + 14, at: 't', text: 'Offered a card in a test', accent: true });
      return 0;
    },
    // same ranking idea, now by expected value, with size showing the value
    klar22() {
      const cell = R.w / COLS;
      const vmax = 1.1;
      for (let i = 0; i < N; i++) {
        const k = VALUE_RANK[i];
        const [c, r] = gridPos(k);
        const v = VALUE[i];
        const top = k >= N * 0.9;
        const s = v <= 0 ? cell * 0.18 : cell * (0.3 + 0.52 * Math.min(v / vmax, 1));
        set(i, R.x + (c + 0.5) * cell, R.y + (r + 0.5) * cell, s, v <= 0 ? 0.18 : top ? 1 : 0.9, top ? 1 : 0);
      }
      let neg = 0;
      for (let i = 0; i < N; i++) if (VALUE[i] <= 0) neg++;
      const cut = Math.floor(neg / ROWS);
      const cutX = R.x + cut * cell;
      note({ kind: 'vline', x: cutX, y1: R.y - 6, y2: R.y + R.h + 6 });
      note({ kind: 'text', x: cutX, y: R.y - 12, at: 'b', text: 'Break-even' });
      note({ kind: 'chip', x: R.x + (cut / 2) * cell, y: R.y + R.h / 2, at: 'c', text: 'Declined: would cost the bank money', maxW: cut * cell - 16 });
      note({ kind: 'chip', x: R.x + ((cut + COLS * 0.9) / 2) * cell, y: R.y + R.h / 2, at: 'c', text: 'Approved' });
      note({ kind: 'chip', x: R.x + COLS * 0.95 * cell, y: R.y + R.h + 14, at: 't', text: 'Most valuable tenth', accent: true });
      return 0;
    },
    // one group of new customers followed for two years: each column is a month
    // since they joined, its height how many of them have stopped paying so far.
    // Most defaults land in the first three payments (red); after that the total
    // barely grows (light), which is the shape a cohort model forecasts.
    cohorts() {
      const M = 24, W = 2, GAP = 1, EARLY = 3, MAXR = 30;
      const cols = M * (W + GAP) - GAP;
      const cell = Math.min(R.w / cols, R.h / (MAXR + 8));
      const ox = R.x + (R.w - cols * cell) / 2;
      const base = R.y + R.h - cell * 0.5;
      const s = cell * 0.62;
      // share of the eventual defaulters who have stopped paying by month m
      const F = (m) => 0.78 * (1 - Math.exp(-m / 1.1)) + 0.22 * Math.pow(m / M, 0.8);
      const earlyRows = Math.round(MAXR * F(EARLY));
      const qx = (m) => ox + (m - 1) * (W + GAP) * cell;
      let k = 0;
      for (let m = 1; m <= M; m++) {
        const h = Math.max(1, Math.round(MAXR * F(m)));
        for (let r = 0; r < h; r++) {
          const early = m <= EARLY || r < earlyRows;
          for (let c = 0; c < W && k < N; c++, k++) {
            set(k, qx(m) + (c + 0.5) * cell, base - r * cell, s, early ? 1 : 0.9, early ? 1 : 0);
          }
        }
      }
      for (; k < N; k++) hide(k);
      const under = base + cell * 0.5 + 10;
      note({ kind: 'hline', x1: qx(1), x2: qx(EARLY) + W * cell, y: under, accent: true });
      note({ kind: 'text', x: qx(1), y: under + 8, at: 'tl', text: 'First 3 payments', accent: true });
      note({ kind: 'hline', x1: qx(EARLY + 1), x2: qx(M) + W * cell, y: under });
      note({ kind: 'text', x: (qx(EARLY + 1) + qx(M) + W * cell) / 2, y: under + 8, at: 't', text: 'Months 4 to 24' });
      note({ kind: 'chips', x: R.x, y: base - (MAXR + 2) * cell, at: 'bl', maxW: R.w * 0.62, items: [
        { text: 'Red: stopped paying in the first 3 payments', accent: true },
        { text: 'Light: stopped paying later' }
      ] });
      return 0;
    },
    // businesses in five risk grades, ten across, stacked from the baseline
    kontempo() {
      const GRADES = [96, 142, 128, 84, 50], W = 10, GAP = 3;
      const cols = GRADES.length * W + (GRADES.length - 1) * GAP;
      const maxRows = Math.ceil(Math.max(...GRADES) / W);
      const cell = Math.min(R.w / cols, R.h / (maxRows + 1));
      const ox = R.x + (R.w - cols * cell) / 2;
      const base = R.y + R.h - cell * 0.5;
      const s = cell * 0.62;
      let k = 0;
      const NAMES = ['A', 'B', 'C', 'D', 'E'];
      GRADES.forEach((n, g) => {
        const gx = ox + g * (W + GAP) * cell;
        const declined = g === GRADES.length - 1;
        for (let j = 0; j < n; j++, k++) {
          const c = j % W, r = Math.floor(j / W);
          set(k, gx + (c + 0.5) * cell, base - r * cell, s, declined ? 1 : 0.92, declined ? 1 : 0);
        }
        note({ kind: 'text', x: gx + (W / 2) * cell, y: base + cell * 0.5 + 10, at: 't', text: 'Grade ' + NAMES[g], accent: declined });
      });
      for (; k < N; k++) hide(k);
      const top = base - (maxRows + 1) * cell;
      const gx = (g) => ox + g * (W + GAP) * cell;
      note({ kind: 'hline', x1: gx(0), x2: gx(3) + W * cell, y: top });
      note({ kind: 'text', x: (gx(0) + gx(3) + W * cell) / 2, y: top - 8, at: 'b', text: 'Approved' });
      note({ kind: 'hline', x1: gx(4), x2: gx(4) + W * cell, y: top, accent: true });
      note({ kind: 'text', x: gx(4) + (W / 2) * cell, y: top - 8, at: 'b', text: 'Declined', accent: true });
      return 0;
    },
    // one block of dots per course, a column per term; the final semester is red
    tepper() {
      // one square per course, a column per mini (two minis per semester);
      // the last semester is red, and the capstone spans both of its minis
      const MINIS = [5, 4, 4, 5, 4, 5, 4, 4], TGAP = 0.7;
      const cols = MINIS.length + (MINIS.length / 2 - 1) * TGAP;
      const rows = 6;
      const u = Math.min(R.w / cols, R.h / (rows + 0.4));
      const ox = R.x + (R.w - cols * u) / 2;
      const base = R.y + R.h - u * 0.5;
      const s = u * 0.74;
      const colX = (m) => ox + (m + Math.floor(m / 2) * TGAP + 0.5) * u;
      let k = 0;
      MINIS.forEach((n, m) => {
        const last = m >= 6;
        const start = last ? 2 : 0;
        for (let r = 0; r < n; r++, k++) {
          set(k, colX(m), base - (start + r) * u, s, last ? 1 : 0.9, last ? 1 : 0);
        }
      });
      // capstone: one wide block under the last semester's two minis
      set(k++, (colX(6) + colX(7)) / 2, base - 0.5 * u, u * 1.74, 1, 1);
      for (; k < N; k++) hide(k);
      ['Fall 2025', 'Spring 2026', 'Fall 2026', 'Spring 2027'].forEach((t, sem) => {
        note({ kind: 'text', x: (colX(sem * 2) + colX(sem * 2 + 1)) / 2, y: base + u * 0.5 + 10, at: 't', text: t, accent: sem === 3 });
      });
      note({ kind: 'text', x: (colX(6) + colX(7)) / 2, y: base - 5.5 * u - 6, at: 'b', text: 'Still ahead', accent: true });
      return 0;
    },
    // quarterly revenue stacked by vertical; the last four quarters are the forecast
    nvidia() {
      const Q = 16, W = 4, GAP = 1, FORECAST = 12;
      const cols = Q * (W + GAP) - GAP;
      const heights = [];
      for (let q = 0; q < Q; q++) heights.push(Math.round(5 + 40 * Math.pow(q / (Q - 1), 1.7)));
      const cell = Math.min(R.w / cols, R.h / (Math.max(...heights) + 1));
      const ox = R.x + (R.w - cols * cell) / 2;
      const base = R.y + R.h - cell * 0.5;
      const s = cell * 0.6;
      const SHARE = [0.42, 0.28, 0.18, 0.12], ALPHA = [0.95, 0.68, 0.48, 0.32];
      let k = 0;
      for (let q = 0; q < Q; q++) {
        const h = heights[q], qx = ox + q * (W + GAP) * cell;
        const fc = q >= FORECAST;
        let band = 0, acc = SHARE[0];
        for (let r = 0; r < h; r++) {
          while (band < SHARE.length - 1 && r >= Math.round(h * acc)) { band++; acc += SHARE[band]; }
          for (let c = 0; c < W && k < N; c++, k++) {
            set(k, qx + (c + 0.5) * cell, base - r * cell, s, ALPHA[band], fc ? 1 : 0);
          }
        }
      }
      for (; k < N; k++) hide(k);
      const qx = (q) => ox + q * (W + GAP) * cell;
      const under = base + cell * 0.5 + 10;
      note({ kind: 'hline', x1: qx(0), x2: qx(FORECAST - 1) + W * cell, y: under });
      note({ kind: 'text', x: (qx(0) + qx(FORECAST - 1) + W * cell) / 2, y: under + 8, at: 't', text: 'Past quarters' });
      note({ kind: 'hline', x1: qx(FORECAST), x2: qx(Q - 1) + W * cell, y: under, accent: true });
      note({ kind: 'text', x: (qx(FORECAST) + qx(Q - 1) + W * cell) / 2, y: under + 8, at: 't', text: 'Forecast', accent: true });
      note({ kind: 'chips', x: R.x, y: R.y, at: 'tl', maxW: R.w * 0.5, items: [
        { text: 'Shades: customer industries' },
        { text: 'The forecast adds up across industries' }
      ] });
      return 0;
    }
  };

  function placeNote(el, n) {
    el.style.left = n.x + 'px';
    el.style.top = n.y + 'px';
    el.dataset.at = n.at || 'c';
    if (n.accent) el.classList.add('is-accent');
    if (n.maxW) el.style.maxWidth = Math.max(80, n.maxW) + 'px';
  }
  function buildNotes() {
    const frag = document.createDocumentFragment();
    const clamp = [];
    notes.forEach((n) => {
      let el;
      if (n.kind === 'vline') {
        el = document.createElement('i');
        el.className = 'ln-v';
        el.style.left = n.x + 'px';
        el.style.top = n.y1 + 'px';
        el.style.height = (n.y2 - n.y1) + 'px';
      } else if (n.kind === 'hline') {
        el = document.createElement('i');
        el.className = 'ln-h';
        el.style.left = n.x1 + 'px';
        el.style.top = n.y + 'px';
        el.style.width = (n.x2 - n.x1) + 'px';
      } else if (n.kind === 'chips') {
        el = document.createElement('span');
        el.className = 'ln-stack';
        n.items.forEach((it) => {
          const c = document.createElement('span');
          c.className = 'ln-chip' + (it.accent ? ' is-accent' : '');
          c.textContent = it.text;
          el.append(c);
        });
        placeNote(el, n);
      } else {
        el = document.createElement('span');
        el.className = n.kind === 'chip' ? 'ln-chip' : 'ln-text';
        el.textContent = n.text;
        placeNote(el, n);
        clamp.push(el);
      }
      if (n.accent) el.classList.add('is-accent');
      frag.append(el);
    });
    notesEl.replaceChildren(frag);
    // keep centered labels inside the drawing area
    clamp.forEach((el) => {
      const r = el.getBoundingClientRect();
      const lo = R.x - 4, hi = R.x + R.w + 4;
      if (r.left < lo) el.style.left = (parseFloat(el.style.left) + lo - r.left) + 'px';
      else if (r.right > hi) el.style.left = (parseFloat(el.style.left) - (r.right - hi)) + 'px';
    });
  }
  let notesTimer = 0;
  function renderNotes(instant) {
    if (!notesEl) return;
    clearTimeout(notesTimer);
    if (instant) { buildNotes(); notesEl.classList.remove('is-swapping'); return; }
    notesEl.classList.add('is-swapping');
    notesTimer = setTimeout(() => {
      buildNotes();
      notesEl.classList.remove('is-swapping');
    }, 900); // the labels land as the dots settle
  }

  function set(i, x, y, s, a, c) {
    tX[i] = x; tY[i] = y; tS[i] = s; tA[i] = a; tC[i] = c;
  }

  function apply(name, opts = {}) {
    if (!layouts[name]) return;
    layout = name;
    field.from = field.a;
    notes = [];
    field.to = layouts[name]();
    renderNotes(opts.instant || reduceMotion.matches);

    const instant = opts.instant || reduceMotion.matches;
    if (instant) {
      X.set(tX); Y.set(tY); S.set(tS); A.set(tA); C.set(tC);
      field.a = field.to;
      draw();
      return;
    }

    fX.set(X); fY.set(Y); fS.set(S); fA.set(A); fC.set(C);
    const spread = opts.entrance ? 900 : 480;
    dur = opts.entrance ? 1400 : 1150;
    for (let i = 0; i < N; i++) {
      const nx = R.w ? Math.min(Math.max((tX[i] - R.x) / R.w, 0), 1) : 0;
      D[i] = nx * spread + jitter[i] * 140;
    }
    t0 = performance.now();
    if (!running) { running = true; requestAnimationFrame(tick); }
  }

  const ease = (t) => 1 - Math.pow(1 - t, 4);

  function tick(now) {
    let done = true;
    const el = now - t0;
    for (let i = 0; i < N; i++) {
      let p = (el - D[i]) / dur;
      if (p < 1) done = false;
      if (p <= 0) continue;
      if (p > 1) p = 1;
      const e = ease(p);
      X[i] = fX[i] + (tX[i] - fX[i]) * e;
      Y[i] = fY[i] + (tY[i] - fY[i]) * e;
      S[i] = fS[i] + (tS[i] - fS[i]) * e;
      A[i] = fA[i] + (tA[i] - fA[i]) * e;
      C[i] = fC[i] + (tC[i] - fC[i]) * e;
    }
    const fp = Math.min(Math.max(el / (dur + 300), 0), 1);
    field.a = field.from + (field.to - field.from) * ease(fp);
    if (fp < 1) done = false;

    if (visible) draw();
    if (done) { running = false; return; }
    requestAnimationFrame(tick);
  }

  /* ---------- drawing ---------- */
  const styleCache = new Map();
  function style(c, a) {
    const ck = Math.round(c * 12), ak = Math.round(a * 48);
    const key = ck * 64 + ak;
    let s = styleCache.get(key);
    if (!s) {
      const t = ck / 12;
      const r = Math.round(DOT[0] + (ACC[0] - DOT[0]) * t);
      const g = Math.round(DOT[1] + (ACC[1] - DOT[1]) * t);
      const b = Math.round(DOT[2] + (ACC[2] - DOT[2]) * t);
      s = `rgba(${r},${g},${b},${(ak / 48).toFixed(3)})`;
      styleCache.set(key, s);
    }
    return s;
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (field.a > 0.004) {
      if (!fieldReady) buildField();
      ctx.globalAlpha = field.a;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(fieldCanvas, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
    }
    let last = '';
    for (let i = 0; i < N; i++) {
      const a = A[i], s = S[i];
      if (a < 0.01 || s < 0.2) continue;
      const st = style(C[i], a);
      if (st !== last) { ctx.fillStyle = st; last = st; }
      ctx.fillRect(X[i] - s / 2, Y[i] - s / 2, s, s);
    }
  }

  /* ---------- scroll to chapter ---------- */
  function currentIndex() {
    const trigger = mobile ? H * 0.74 : H * 0.52;
    let idx = 0;
    for (let k = 1; k < steps.length; k++) {
      const el = mobile ? steps[k].querySelector('.step-body') : steps[k];
      if (el.getBoundingClientRect().top < trigger) idx = k;
    }
    return idx;
  }

  function setChapter(idx, opts = {}) {
    if (idx === activeIndex && !opts.force) return;
    activeIndex = idx;
    const step = steps[idx];
    apply(step.dataset.layout, opts);

    ticks.forEach((t, k) => {
      t.classList.toggle('is-on', k === idx);
      t.classList.toggle('is-done', k < idx);
    });
    keyText.textContent = step.dataset.key || '';
    const next = step.dataset.caption || '';
    if (capText.textContent !== next) {
      if (reduceMotion.matches || !started) {
        capText.textContent = next;
      } else {
        capText.classList.add('is-swapping');
        setTimeout(() => { capText.textContent = next; capText.classList.remove('is-swapping'); }, 220);
      }
    }
  }

  let scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      setChapter(currentIndex());
      if (started) caption.classList.toggle('is-on', !(mobile && section.getBoundingClientRect().bottom < H));
    });
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const prevW = W;
      measure();
      if (Math.abs(prevW - W) < 1 && !started) return;
      setChapter(currentIndex(), { force: true, instant: true });
    }, 140);
  }

  /* ---------- boot ---------- */
  function start() {
    measure();
    const idx = currentIndex();
    // seed every particle at its target with no size, so the first frame "inks in"
    activeIndex = idx;
    const name = steps[idx].dataset.layout;
    field.to = layouts[name]();
    for (let i = 0; i < N; i++) { X[i] = tX[i]; Y[i] = tY[i]; S[i] = 0; A[i] = 0; C[i] = tC[i]; }
    started = false;
    // the ledger sits below the hero now, so the dots ink in when it first
    // comes into view, not while nobody can see them
    let entered = false;
    const enter = () => {
      if (entered) return;
      entered = true;
      setChapter(currentIndex(), { force: true, entrance: true });
      started = true;
      caption.classList.add('is-on');
    };

    window.addEventListener('scroll', () => { if (entered) onScroll(); }, { passive: true });
    window.addEventListener('resize', onResize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) { enter(); draw(); }
      }).observe(section);
    } else {
      enter();
    }
  }

  function rgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  if (document.fonts && document.fonts.ready) {
    // wait for fonts so the text column (and therefore the region) is final
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]).then(start);
  } else {
    start();
  }
})();
