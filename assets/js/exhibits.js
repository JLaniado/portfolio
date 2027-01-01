/* Exhibits and the off-the-clock charts. Plain SVG, no libraries.
 * Every chart: one accent, thin marks, recessive grid, selective direct labels, hover tooltips. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const fmtInt = (v) => Math.round(v).toLocaleString('en-US');
  const fmtMoney = (v) => '$' + fmtInt(v);
  const fmtPct = (v, d = 1) => (v * 100).toFixed(d) + '%';

  function el(name, attrs = {}, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function text(parent, x, y, str, cls, anchor = 'start') {
    const t = el('text', { x, y, class: cls, 'text-anchor': anchor }, parent);
    t.textContent = str;
    return t;
  }

  /* Build an empty SVG sized to the chart's content box. Removing the old SVG first
   * lets the box shrink on resize, so ResizeObserver never feeds back into itself. */
  function stage(box, minH = 220) {
    box.querySelectorAll('svg, .tip').forEach((n) => n.remove());
    const cs = getComputedStyle(box);
    const w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = Math.max(box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), minH);
    const svg = el('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false' });
    svg.style.display = 'block';
    svg.style.height = h + 'px';
    box.appendChild(svg);
    const tip = document.createElement('div');
    tip.className = 'tip';
    box.appendChild(tip);
    return { svg, tip, w, h, padL: parseFloat(cs.paddingLeft), padT: parseFloat(cs.paddingTop) };
  }

  function showTip(s, x, y, html) {
    s.tip.innerHTML = html;
    const half = s.tip.offsetWidth / 2;
    const cx = Math.max(half - s.padL + 4, Math.min(x, s.w - half + 4));
    s.tip.style.left = s.padL + cx + 'px';
    s.tip.style.top = s.padT + y + 'px';
    s.tip.classList.add('is-on');
  }
  const hideTip = (s) => s.tip.classList.remove('is-on');

  function niceTicks(min, max, count) {
    const span = max - min;
    const raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const out = [];
    for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(+v.toFixed(10));
    return { ticks: out, step };
  }

  function onResize(node, fn) {
    if (!node) return;
    let w = 0;
    if ('ResizeObserver' in window) {
      new ResizeObserver((entries) => {
        const nw = Math.round(entries[0].contentRect.width);
        if (nw !== w) { w = nw; fn(); }
      }).observe(node);
    } else {
      window.addEventListener('resize', fn);
    }
  }

  /* ======================================================================
     Exhibit 1: credit policy optimization
     ====================================================================== */
  (function underwriting() {
    const list = document.getElementById('uw-list');
    const box = document.getElementById('uw-chart');
    if (!list || !box) return;

    const BASE = { n: 182462, bad: 45615, good: 136847 };
    const RULES = [
      { name: 'Lowest score band', code: 'acquisition_uw_score <= 0.412', bad: 2240, good: 1180 },
      { name: 'Low score, few apps installed', code: 'acquisition_uw_score <= 0.597 & apps_installed_count < 360', bad: 1410, good: 1020 },
      { name: 'Maxed-out utilization in bottom bands', code: 'utilization >= 0.92 & risk_band <= 3', bad: 1120, good: 980 },
      { name: 'Weak carrier profile', code: "carrier_type == 'prepaid' & phone_tenure_m < 6", bad: 860, good: 940 },
      { name: 'Recent credit shopping', code: 'inquiries_30d >= 4 & acquisition_uw_score <= 0.70', bad: 690, good: 880 },
      { name: 'New email in lower bands', code: 'email_age_d < 30 & risk_band <= 4', bad: 491, good: 934 }
    ];
    RULES.forEach((r) => { r.n = r.bad + r.good; });

    const on = RULES.map(() => true);

    function evaluate(mask) {
      let bad = 0, good = 0;
      RULES.forEach((r, i) => { if (mask[i]) { bad += r.bad; good += r.good; } });
      const n = bad + good;
      return {
        bad, good, n,
        fpd: (BASE.bad - bad) / (BASE.n - n),
        kept: (BASE.n - n) / BASE.n,
        removed: n / BASE.n
      };
    }

    // every combination of the six rules
    const combos = [];
    for (let m = 0; m < 1 << RULES.length; m++) {
      const mask = RULES.map((_, i) => !!(m & (1 << i)));
      combos.push({ mask, ...evaluate(mask) });
    }
    // efficiency path: add rules in order (they are listed by segment FPD, highest first)
    const frontier = [];
    for (let k = 0; k <= RULES.length; k++) frontier.push(evaluate(RULES.map((_, i) => i < k)));

    /* rule rows */
    RULES.forEach((r, i) => {
      const li = document.createElement('li');
      li.innerHTML =
        `<label class="uw-row">` +
          `<span class="switch"><input type="checkbox" checked aria-describedby="uw-code-${i}" /><span></span></span>` +
          `<span><span class="uw-name">${i + 1}. ${r.name}</span><code class="uw-code" id="uw-code-${i}">${r.code}</code></span>` +
          `<span class="num">${fmtInt(r.n)}</span>` +
          `<span class="num">${fmtPct(r.bad / r.n)}</span>` +
        `</label>`;
      const input = li.querySelector('input');
      input.addEventListener('change', () => { on[i] = input.checked; update(); });
      list.appendChild(li);
    });
    const inputs = Array.from(list.querySelectorAll('input'));
    const rows = Array.from(list.querySelectorAll('.uw-row'));

    document.querySelectorAll('[data-uw]').forEach((b) => {
      b.addEventListener('click', () => setMask(RULES.map(() => b.dataset.uw === 'all')));
    });

    function setMask(mask) {
      mask.forEach((v, i) => { on[i] = v; inputs[i].checked = v; });
      update();
    }

    const $ = (id) => document.getElementById(id);
    function update() {
      const r = evaluate(on);
      const baseFpd = BASE.bad / BASE.n;
      $('uw-fpd').textContent = fmtPct(r.fpd);
      $('uw-fpd-d').textContent = r.n === 0
        ? 'Baseline, no rules on'
        : `${((baseFpd - r.fpd) * 100).toFixed(1)} pts below baseline`;
      $('uw-kept').textContent = fmtPct(r.kept);
      $('uw-kept-d').textContent = `${fmtInt(r.n)} removed`;
      $('uw-bad').textContent = fmtInt(r.bad);
      $('uw-good').textContent = fmtInt(r.good);
      rows.forEach((row, i) => row.classList.toggle('is-off', !on[i]));
      draw();
    }

    let S = null;
    function draw() {
      S = stage(box, 260);
      const { svg, w, h } = S;
      const m = { l: 44, r: 12, t: 16, b: 40 };
      const iw = w - m.l - m.r, ih = h - m.t - m.b;
      const X0 = 0, X1 = 0.08, Y0 = 0.225, Y1 = 0.255;
      const x = (v) => m.l + ((v - X0) / (X1 - X0)) * iw;
      const y = (v) => m.t + (1 - (v - Y0) / (Y1 - Y0)) * ih;

      const grid = el('g', { class: 'grid' }, svg);
      const axis = el('g', { class: 'axis' }, svg);
      for (let v = 0.23; v <= 0.2551; v += 0.01) {
        el('line', { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v) }, grid);
        text(axis, m.l - 8, y(v) + 4, fmtPct(v, 0), '', 'end');
      }
      for (let v = 0; v <= 0.0801; v += 0.02) {
        text(axis, x(v), h - m.b + 20, fmtPct(v, 0), '', v === 0 ? 'start' : 'middle');
      }
      text(svg, m.l + iw, h - 4, 'Applicants removed', 'axis-title', 'end');
      text(svg, m.l, m.t - 4 < 10 ? 10 : m.t - 4, 'FPD', 'axis-title', 'start').setAttribute('dy', '-2');

      // random cut: removing applicants at random leaves FPD where it was
      el('line', {
        x1: x(0), x2: x(X1), y1: y(0.25), y2: y(0.25),
        stroke: 'var(--fg3)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4'
      }, svg);
      text(svg, x(X1), y(0.25) - 8, 'Random cut keeps FPD at 25.0%', 'label-muted', 'end');

      // every combination, faint
      const cloud = el('g', {}, svg);
      combos.forEach((c) => {
        el('circle', { cx: x(c.removed), cy: y(c.fpd), r: 2.5, fill: 'var(--fg3)', opacity: 0.45 }, cloud);
      });

      // efficiency path
      const d = frontier.map((p, i) => `${i ? 'L' : 'M'}${x(p.removed).toFixed(1)},${y(p.fpd).toFixed(1)}`).join('');
      el('path', { d, fill: 'none', stroke: 'var(--fg2)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      frontier.forEach((p) => {
        el('circle', { cx: x(p.removed), cy: y(p.fpd), r: 4, fill: 'var(--surface)', stroke: 'var(--fg2)', 'stroke-width': 2 }, svg);
      });
      // current policy, labeled beside the dot (the frontier falls away below and to the right)
      const cur = evaluate(on);
      el('circle', { cx: x(cur.removed), cy: y(cur.fpd), r: 7, fill: 'var(--accent)', stroke: 'var(--surface)', 'stroke-width': 2 }, svg);
      const lx = x(cur.removed), ly = y(cur.fpd);
      // near the right edge the frontier arrives from the upper left, so label below it
      if (lx > m.l + iw - 96) text(svg, lx + 6, ly + 26, 'Your policy', 'label', 'end');
      else text(svg, lx + 14, ly + 4, 'Your policy', 'label', 'start');

      // hover: nearest combination; click to apply it
      const hit = el('rect', { x: m.l - 8, y: m.t - 8, width: iw + 16, height: ih + 16, fill: 'transparent' }, svg);
      hit.style.cursor = 'pointer';
      const ring = el('circle', { r: 6, fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.5, opacity: 0 }, svg);
      ring.style.pointerEvents = 'none';
      let near = null;
      function pick(evt) {
        const rect = svg.getBoundingClientRect();
        const px = evt.clientX - rect.left, py = evt.clientY - rect.top;
        let best = null, bd = 28 * 28;
        combos.forEach((c) => {
          const dx = x(c.removed) - px, dy = y(c.fpd) - py;
          const dd = dx * dx + dy * dy;
          if (dd < bd) { bd = dd; best = c; }
        });
        return best;
      }
      hit.addEventListener('pointermove', (evt) => {
        near = pick(evt);
        if (!near) { ring.setAttribute('opacity', 0); hideTip(S); return; }
        const cx = x(near.removed), cy = y(near.fpd);
        ring.setAttribute('cx', cx); ring.setAttribute('cy', cy); ring.setAttribute('opacity', 1);
        const ids = near.mask.map((v, i) => (v ? i + 1 : 0)).filter(Boolean);
        const label = ids.length === 0 ? 'No rules' : ids.length === 6 ? 'All six rules' : 'Rules ' + ids.join(', ');
        showTip(S, cx, cy, `<b>${label}</b><br>${fmtPct(near.removed)} removed, FPD ${fmtPct(near.fpd)}`);
      });
      hit.addEventListener('pointerleave', () => { ring.setAttribute('opacity', 0); hideTip(S); });
      hit.addEventListener('click', (evt) => { const c = pick(evt); if (c) setMask(c.mask.slice()); });
    }

    update();
    onResize(box, draw);
  })();

  /* ======================================================================
     Exhibit 3: what a fee costs
     ====================================================================== */
  (function fees() {
    const box = document.getElementById('fee-chart');
    if (!box) return;
    const ids = ['fee-p', 'fee-n', 'fee-r', 'fee-f'];
    const inputs = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));
    const outs = Object.fromEntries(ids.map((id) => [id, document.getElementById(id + '-out')]));
    const $ = (id) => document.getElementById(id);

    function read() {
      return {
        p: +inputs['fee-p'].value,
        n: +inputs['fee-n'].value,
        r: +inputs['fee-r'].value / 100,
        f: +inputs['fee-f'].value / 100
      };
    }

    function fill(input) {
      const min = +input.min, max = +input.max;
      input.style.setProperty('--p', ((+input.value - min) / (max - min)) * 100 + '%');
    }

    function update() {
      const { p, n, r, f } = read();
      outs['fee-p'].textContent = fmtMoney(p);
      outs['fee-n'].textContent = String(n);
      outs['fee-r'].textContent = (r * 100).toFixed(1) + '%';
      outs['fee-f'].textContent = (f * 100).toFixed(2) + '%';
      ids.forEach((id) => fill(inputs[id]));
      const a = p * Math.pow(1 + r, n);
      const b = p * Math.pow(1 + r - f, n);
      $('fee-a').textContent = fmtMoney(a);
      $('fee-b').textContent = fmtMoney(b);
      $('fee-c').textContent = fmtMoney(a - b);
      $('fee-c-d').textContent = `${Math.round(((a - b) / a) * 100)}% of the fee-free balance`;
      draw();
    }

    function compact(v) {
      if (v >= 1e6) return '$' + (v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
      if (v >= 1e3) return '$' + Math.round(v / 1e3) + 'K';
      return '$' + Math.round(v);
    }

    let S = null;
    function draw() {
      const { p, n, r, f } = read();
      S = stage(box, 260);
      const { svg, w, h } = S;
      const wide = w >= 480;
      const m = { l: 52, r: wide ? 112 : 12, t: wide ? 16 : 40, b: 36 };
      const iw = w - m.l - m.r, ih = h - m.t - m.b;
      const A = [], B = [];
      for (let t = 0; t <= n; t++) { A.push(p * Math.pow(1 + r, t)); B.push(p * Math.pow(1 + r - f, t)); }
      const { ticks } = niceTicks(0, A[n], 4);
      const yMax = Math.max(ticks[ticks.length - 1], A[n]);
      const x = (t) => m.l + (t / n) * iw;
      const y = (v) => m.t + (1 - v / yMax) * ih;

      const grid = el('g', { class: 'grid' }, svg);
      const axis = el('g', { class: 'axis' }, svg);
      ticks.forEach((v) => {
        el('line', { x1: m.l, x2: m.l + iw, y1: y(v), y2: y(v) }, grid);
        text(axis, m.l - 8, y(v) + 4, compact(v), '', 'end');
      });
      const xStep = n <= 10 ? 1 : n <= 20 ? 5 : 10;
      for (let t = 0; t <= n; t += xStep) text(axis, x(t), h - m.b + 20, String(t), '', t === 0 ? 'start' : 'middle');
      if (n % xStep !== 0) text(axis, x(n), h - m.b + 20, String(n), '', 'end');
      text(svg, m.l + iw, h - 2, 'Years', 'axis-title', 'end');

      const line = (arr) => arr.map((v, t) => `${t ? 'L' : 'M'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('');
      // the gap is the cost
      const area = line(A) + B.slice().reverse().map((v, k) => `L${x(n - k).toFixed(1)},${y(v).toFixed(1)}`).join('') + 'Z';
      el('path', { d: area, fill: 'var(--accent)', opacity: 0.16 }, svg);
      el('path', { d: line(A), fill: 'none', stroke: 'var(--fg)', 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
      el('path', { d: line(B), fill: 'none', stroke: 'var(--fg3)', 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);

      if (wide) {
        // direct labels at the line ends, nudged apart when the lines converge
        let ya = y(A[n]) + 4, yb = y(B[n]) + 4;
        if (yb - ya < 16) { const c = (ya + yb) / 2; ya = c - 8; yb = c + 8; }
        text(svg, x(n) + 10, ya, 'Without the fee', 'label', 'start');
        text(svg, x(n) + 10, yb, 'With the fee', 'label-muted', 'start');
      } else {
        // narrow: a two-line key above the plot
        const kg = el('g', {}, svg);
        el('line', { x1: m.l, x2: m.l + 16, y1: 12, y2: 12, stroke: 'var(--fg)', 'stroke-width': 2 }, kg);
        text(kg, m.l + 22, 16, 'Without the fee', 'label', 'start');
        el('line', { x1: m.l + 132, x2: m.l + 148, y1: 12, y2: 12, stroke: 'var(--fg3)', 'stroke-width': 2 }, kg);
        text(kg, m.l + 154, 16, 'With the fee', 'label-muted', 'start');
      }

      // crosshair
      const cross = el('g', { opacity: 0 }, svg);
      cross.style.pointerEvents = 'none';
      const vline = el('line', { y1: m.t, y2: m.t + ih, stroke: 'var(--line2)', 'stroke-width': 1 }, cross);
      const da = el('circle', { r: 4.5, fill: 'var(--fg)', stroke: 'var(--surface)', 'stroke-width': 2 }, cross);
      const db = el('circle', { r: 4.5, fill: 'var(--fg3)', stroke: 'var(--surface)', 'stroke-width': 2 }, cross);
      const hit = el('rect', { x: m.l, y: m.t, width: iw, height: ih, fill: 'transparent' }, svg);
      hit.addEventListener('pointermove', (evt) => {
        const rect = svg.getBoundingClientRect();
        const t = Math.max(0, Math.min(n, Math.round(((evt.clientX - rect.left - m.l) / iw) * n)));
        const cx = x(t);
        vline.setAttribute('x1', cx); vline.setAttribute('x2', cx);
        da.setAttribute('cx', cx); da.setAttribute('cy', y(A[t]));
        db.setAttribute('cx', cx); db.setAttribute('cy', y(B[t]));
        cross.setAttribute('opacity', 1);
        showTip(S, cx, y(A[t]), `<b>Year ${t}</b><br>Without the fee ${fmtMoney(A[t])}<br>With the fee ${fmtMoney(B[t])}<br>Lost ${fmtMoney(A[t] - B[t])}`);
      });
      hit.addEventListener('pointerleave', () => { cross.setAttribute('opacity', 0); hideTip(S); });
    }

    ids.forEach((id) => inputs[id].addEventListener('input', update));
    update();
    onResize(box, draw);
  })();

  /* ======================================================================
     Off the clock: concerts per year
     ====================================================================== */
  (function concerts() {
    const box = document.getElementById('concert-chart');
    if (!box) return;
    const DATA = [
      [2012, 1], [2013, 2], [2014, 6], [2015, 9], [2016, 8], [2017, 9], [2018, 18], [2019, 19],
      [2020, 2], [2021, 2], [2022, 9], [2023, 11], [2024, 8], [2025, 6], [2026, 5]
    ];
    const peak = DATA.reduce((a, b) => (b[1] > a[1] ? b : a));

    let S = null;
    function draw() {
      S = stage(box, 200);
      const { svg, w, h } = S;
      const m = { l: 28, r: 4, t: 20, b: 28 };
      const iw = w - m.l - m.r, ih = h - m.t - m.b;
      const yMax = 20;
      const slot = iw / DATA.length;
      const bw = Math.max(6, Math.min(28, slot - 6));
      const y = (v) => m.t + (1 - v / yMax) * ih;

      const grid = el('g', { class: 'grid' }, svg);
      const axis = el('g', { class: 'axis' }, svg);
      [0, 5, 10, 15, 20].forEach((v) => {
        el('line', { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v) }, grid);
        text(axis, m.l - 8, y(v) + 4, String(v), '', 'end');
      });

      const every = slot < 34 ? 2 : 1;
      const bars = el('g', {}, svg);
      DATA.forEach(([yr, v], i) => {
        const cx = m.l + slot * (i + 0.5);
        const top = y(v), base = y(0);
        const rr = Math.min(4, bw / 2, base - top);
        const x0 = cx - bw / 2, x1 = cx + bw / 2;
        // rounded data end, square at the baseline
        const d = `M${x0},${base}V${top + rr}Q${x0},${top} ${x0 + rr},${top}H${x1 - rr}Q${x1},${top} ${x1},${top + rr}V${base}Z`;
        const isPeak = yr === peak[0];
        el('path', { d, fill: isPeak ? 'var(--accent)' : 'var(--fg3)', opacity: isPeak ? 1 : 0.55 }, bars);
        if (i % every === 0) text(axis, cx, h - m.b + 18, String(yr), '', 'middle');
        if (isPeak) text(svg, cx, top - 8, String(v), 'label', 'middle');

        const hit = el('rect', { x: cx - slot / 2, y: m.t, width: slot, height: ih, fill: 'transparent' }, svg);
        hit.addEventListener('pointerenter', () => showTip(S, cx, top - 4, `<b>${yr}</b><br>${v} ${v === 1 ? 'concert' : 'concerts'}`));
        hit.addEventListener('pointerleave', () => hideTip(S));
      });
    }
    onResize(box, draw);
    draw();
  })();

  /* ======================================================================
     Off the clock: most-streamed artists
     ====================================================================== */
  (function streams() {
    const list = document.getElementById('stream-list');
    if (!list) return;
    const DATA = [
      ['Pink Floyd', 296], ['Metallica', 276], ['Iron Maiden', 169], ['Rush', 155],
      ['Tool', 146], ['Led Zeppelin', 144], ['Porcupine Tree', 129], ['Pearl Jam', 126]
    ];
    const max = DATA[0][1];
    DATA.forEach(([name, hrs], i) => {
      const li = document.createElement('li');
      li.innerHTML =
        `<span class="b-name">${name}</span>` +
        `<span class="b-track" aria-hidden="true"><span class="b-fill" style="width:${((hrs / max) * 100).toFixed(1)}%;transition-delay:${i * 60}ms"></span></span>` +
        `<span class="b-val">${hrs}h</span>`;
      li.setAttribute('aria-label', `${name}, ${hrs} hours`);
      list.appendChild(li);
    });
  })();
  /* ======================================================================
     Exhibit 4: who sponsors, by role. A small native view of the explorer,
     built for a phone; the full tool is one link away.
     ====================================================================== */
  (function sponsors() {
    const root = document.getElementById('sponsors');
    if (!root) return;
    const tabs = document.getElementById('sponsors-tabs');
    const list = document.getElementById('sponsors-list');
    const lede = document.getElementById('sponsors-lede');
    const ORDER = ['consulting', 'finance', 'marketing', 'operations', 'analytics', 'all'];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    fetch('assets/data/h1b-snapshot.json?v=20270101')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        const roles = ORDER.map((k) => data.roles.find((r) => r.key === k)).filter(Boolean);
        roles.forEach((role, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('role', 'tab');
          b.dataset.key = role.key;
          b.textContent = role.key === 'all' ? 'All roles' : role.label;
          b.addEventListener('click', () => show(role));
          b.addEventListener('keydown', (e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const next = roles[(i + (e.key === 'ArrowRight' ? 1 : roles.length - 1)) % roles.length];
            show(next);
            tabs.querySelector(`[data-key="${next.key}"]`).focus();
          });
          tabs.appendChild(b);
        });
        show(roles[0], true);
      })
      .catch(() => { root.hidden = true; });

    function show(role, first) {
      tabs.querySelectorAll('button').forEach((b) => {
        const on = b.dataset.key === role.key;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && !first) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
      });
      const what = role.key === 'all' ? 'MBA-type roles' : role.label.toLowerCase() + ' roles';
      lede.innerHTML = `<span class="num">${fmtInt(role.filings)}</span> H-1B filings for ${what}. The ten busiest employers file <span class="num">${fmtPct(role.top10_share, 0)}</span> of them.`;
      const max = role.top[0].filings;
      list.innerHTML = '';
      role.top.forEach((t, i) => {
        const li = document.createElement('li');
        li.innerHTML =
          `<span class="sp-rank num">${i + 1}</span>` +
          `<span class="sp-name">${t.name}</span>` +
          `<span class="sp-track" aria-hidden="true"><span class="sp-fill" style="width:${((t.filings / max) * 100).toFixed(1)}%;transition-delay:${i * 50}ms"></span></span>` +
          `<span class="sp-n num">${fmtInt(t.filings)}</span>` +
          `<span class="sp-new">${fmtPct(t.new, 0)} first-time hires</span>`;
        li.setAttribute('aria-label', `${t.name}, ${fmtInt(t.filings)} filings, ${fmtPct(t.new, 0)} first-time hires`);
        list.appendChild(li);
      });
      if (!reduce.matches) {
        list.classList.remove('is-drawn');
        requestAnimationFrame(() => requestAnimationFrame(() => list.classList.add('is-drawn')));
      } else {
        list.classList.add('is-drawn');
      }
    }
  })();
})();
