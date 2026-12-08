/* The ledger: 4,000 dots that re-lay themselves for each chapter.
 *
 * Units are true in every layout and the caption always says what one dot is:
 *   hero      4,000 dots  = 3M+ Nubank customers + ~1M Klar customers (1,000 people each)
 *   nubank20  3,000 lit   = customers underwritten by the first-generation model
 *   klar22    1,000 red   = customers approved under the valuation-based framework
 *   scale     100,000-dot field = Nubank's 100M+ base, same unit; the 4,000 shrink into its corner
 *   kontempo  500 dots    = one per business that received a credit line
 *   nvidia    4,000 dots  = ~$280B Data Center business (~$70M each); 600 red = the ~15% forecast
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
  const ticks = Array.from(document.querySelectorAll('#ledger-progress span'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const N = 4000;
  const COLS = 80, ROWS = 50;           // base grid, aspect 1.6
  const FCOLS = 400, FROWS = 250;       // 100,000-dot field, same aspect
  const NUBANK = 3000;                  // first 3,000 particles
  const NV_CUT = 3400;                  // particles >= this are the NVIDIA 15%
  const BUSINESSES = 500;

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

  function gridPos(i) {
    // column-major so waves sweep left to right
    if (i < NUBANK) return [Math.floor(i / ROWS), i % ROWS];
    const k = i - NUBANK;
    return [60 + Math.floor(k / ROWS), k % ROWS];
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

  /* ---------- layouts ---------- */
  const layouts = {
    hero() {
      const cell = R.w / COLS, s = cell * 0.56;
      for (let i = 0; i < N; i++) {
        const [c, r] = gridPos(i);
        set(i, R.x + (c + 0.5) * cell, R.y + (r + 0.5) * cell, s, 0.86, 0);
      }
      return 0;
    },
    nubank20() {
      const cell = R.w / COLS, s = cell * 0.56;
      for (let i = 0; i < N; i++) {
        const [c, r] = gridPos(i);
        const on = i < NUBANK;
        set(i, R.x + (c + 0.5) * cell, R.y + (r + 0.5) * cell, s, on ? 0.95 : 0.12, 0);
      }
      return 0;
    },
    klar22() {
      const cell = R.w / (COLS + 2), s = cell * 0.56;
      const offY = (R.h - ROWS * cell) / 2;
      for (let i = 0; i < N; i++) {
        const [c, r] = gridPos(i);
        const klar = i >= NUBANK;
        const cx = c + (klar ? 2 : 0);
        set(i, R.x + (cx + 0.5) * cell, R.y + offY + (r + 0.5) * cell, s, klar ? 1 : 0.3, klar ? 1 : 0);
      }
      return 0;
    },
    scale() {
      const f = R.w / FCOLS, s = Math.max(f * 0.78, 1);
      for (let i = 0; i < N; i++) {
        const [c, r] = gridPos(i);
        set(i, R.x + (c + 0.5) * f, R.y + (r + 0.5) * f, s, 1, 1);
      }
      return 1;
    },
    kontempo() {
      const kc = 25, kr = 20;
      const cell = Math.min(R.w / kc, R.h / kr);
      const ox = R.x + (R.w - kc * cell) / 2, oy = R.y + (R.h - kr * cell) / 2;
      const s = cell * 0.46;
      for (let i = 0; i < N; i++) {
        if (i < BUSINESSES) {
          const c = Math.floor(i / kr), r = i % kr;
          set(i, ox + (c + 0.5) * cell, oy + (r + 0.5) * cell, s, 1, 1);
        } else {
          set(i, X[i], Y[i], 0, 0, C[i]);
        }
      }
      return 0;
    },
    nvidia() {
      const cell = R.w / COLS, s = cell * 0.56;
      for (let i = 0; i < N; i++) {
        const [c, r] = gridPos(i);
        const lit = i >= NV_CUT;
        set(i, R.x + (c + 0.5) * cell, R.y + (r + 0.5) * cell, s, lit ? 1 : 0.34, lit ? 1 : 0);
      }
      return 0;
    }
  };

  function set(i, x, y, s, a, c) {
    tX[i] = x; tY[i] = y; tS[i] = s; tA[i] = a; tC[i] = c;
  }

  function apply(name, opts = {}) {
    if (!layouts[name]) return;
    layout = name;
    field.from = field.a;
    field.to = layouts[name]();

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
    setChapter(idx, { force: true, entrance: true });
    started = true;
    caption.classList.add('is-on');

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) draw();
      }).observe(section);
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
