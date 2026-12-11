/* Page chrome: theme by section, nav state, footnote popovers, reveals,
 * click-to-load frames, and the email link. No dependencies. */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- theme follows the section in the middle of the viewport ---------- */
  const themed = Array.from(document.querySelectorAll('[data-theme]')).filter((el) => el !== root);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const THEME_COLOR = { ink: '#100F0D', paper: '#F3EFE7' };

  /* ---------- nav ---------- */
  const nav = document.getElementById('nav');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-section]'));
  const sections = navLinks.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);

  function onScroll() {
    const H = window.innerHeight;
    const probe = H * 0.5;

    let theme = 'ink';
    for (const el of themed) {
      const r = el.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { theme = el.dataset.theme; break; }
    }
    if (root.dataset.theme !== theme) {
      root.dataset.theme = theme;
      if (metaTheme) metaTheme.setAttribute('content', THEME_COLOR[theme] || THEME_COLOR.ink);
    }

    nav.classList.toggle('is-scrolled', window.scrollY > 8);

    let active = null;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= H * 0.4 && r.bottom > H * 0.4) active = s.id;
    }
    // the top of the ledger is the hero; only mark "Ledger" once the chapters start
    if (active === 'top') {
      const first = document.getElementById('ch-2020');
      if (first && first.getBoundingClientRect().top > H * 0.6) active = null;
    }
    navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.section === active));
  }

  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* mobile sheet */
  const toggle = nav.querySelector('.nav-toggle');
  const sheet = document.getElementById('nav-sheet');
  function setSheet(open) {
    sheet.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', () => setSheet(sheet.hidden));
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setSheet(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sheet.hidden) { setSheet(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setSheet(false); });

  /* ---------- footnote popovers ---------- */
  const pop = document.getElementById('fn-pop');
  let popFor = null, hideTimer = 0;

  function showNote(a) {
    const note = document.getElementById('note-' + a.dataset.note);
    if (!note) return;
    clearTimeout(hideTimer);
    if (popFor && popFor !== a) popFor.setAttribute('aria-expanded', 'false');
    popFor = a;
    a.setAttribute('aria-expanded', 'true');
    pop.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = a.dataset.note;
    pop.append(b, document.createTextNode(note.textContent.trim()));
    pop.hidden = false;

    const r = a.getBoundingClientRect();
    const pw = Math.min(320, window.innerWidth - 32);
    pop.style.maxWidth = pw + 'px';
    const w = pop.offsetWidth, h = pop.offsetHeight;
    let left = r.left + r.width / 2 - w / 2;
    left = Math.max(16, Math.min(left, window.innerWidth - w - 16));
    let top = r.top - h - 10;
    if (top < 72) top = r.bottom + 10;
    pop.style.left = left + window.scrollX + 'px';
    pop.style.top = top + window.scrollY + 'px';
    requestAnimationFrame(() => pop.classList.add('is-on'));
  }
  function hideNote(now) {
    clearTimeout(hideTimer);
    const run = () => {
      pop.classList.remove('is-on');
      if (popFor) popFor.setAttribute('aria-expanded', 'false');
      popFor = null;
      setTimeout(() => { if (!popFor) pop.hidden = true; }, 180);
    };
    if (now) run(); else hideTimer = setTimeout(run, 80);
  }

  const canHover = window.matchMedia('(hover: hover)');
  document.querySelectorAll('a.fn').forEach((a) => {
    a.setAttribute('aria-describedby', 'fn-pop');
    a.setAttribute('aria-expanded', 'false');
    a.addEventListener('mouseenter', () => { if (canHover.matches) showNote(a); });
    a.addEventListener('mouseleave', () => { if (canHover.matches) hideNote(); });
    a.addEventListener('focus', () => showNote(a));
    a.addEventListener('blur', () => hideNote());
    // on touch, the first tap shows the note and a second tap follows the link.
    // focus fires between pointerdown and click, so remember the state before it.
    a.addEventListener('pointerdown', () => { a.dataset.wasOpen = popFor === a ? '1' : ''; });
    a.addEventListener('click', (e) => {
      if (!canHover.matches && !a.dataset.wasOpen) { e.preventDefault(); showNote(a); }
      a.dataset.wasOpen = '';
    });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && popFor) hideNote(true); });
  document.addEventListener('pointerdown', (e) => { if (popFor && !e.target.closest('a.fn')) hideNote(true); });
  window.addEventListener('scroll', () => { if (popFor && !canHover.matches) hideNote(true); }, { passive: true });

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal, .bars');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- click-to-load frames ---------- */
  document.querySelectorAll('.frame[data-embed]').forEach((frame) => {
    const btn = frame.querySelector('.embed-load');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = frame.dataset.embed;
      iframe.title = frame.dataset.embedTitle || 'Embedded demo';
      iframe.loading = 'eager';
      if (frame.dataset.embedAllow) iframe.allow = frame.dataset.embedAllow;
      const h = parseInt(frame.dataset.embedHeight, 10) || 800;
      let px = h;
      if (h > 600) {
        // app demos: fit the viewport, with a usable minimum on phones
        px = Math.min(h, Math.max(560, window.innerHeight - 96));
        if (window.innerWidth < 720) px = Math.max(620, window.innerHeight - 120);
      }
      iframe.style.height = px + 'px';
      frame.replaceChildren(iframe);
      frame.classList.add('is-loaded');
      iframe.focus({ preventScroll: true });
    });
  });

  /* ---------- forms: messages and résumé requests ---------- */
  // Static site: both forms go through FormSubmit, which forwards them to my inbox.
  document.querySelectorAll('form.cf').forEach((form) => {
    if (!form.dataset.u || !form.dataset.d) return;
    const to = form.dataset.u + '@' + form.dataset.d;
    const status = form.querySelector('.cf-status');
    const btn = form.querySelector('button[type="submit"]');
    const say = (html) => { status.innerHTML = html; };
    const fallback = `Couldn't send it from here. Email me at <a href="mailto:${to}">${to}</a> instead.`;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fields = Array.from(form.querySelectorAll('input[required], textarea[required]'));
      let ok = true;
      fields.forEach((f) => {
        const bad = !f.value.trim() || (f.type === 'email' && !f.checkValidity());
        f.closest('.cf-field').classList.toggle('is-invalid', bad);
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) { say('Please fill in the required fields with a valid email.'); return; }
      if (form.elements._honey.value) return;

      const data = Object.fromEntries(new FormData(form));
      delete data._honey;
      data._subject = (form.dataset.subject || 'Portfolio message from') + ' ' + data.name;
      data._template = 'table';
      data._replyto = data.email;

      btn.disabled = true;
      say('Sending');
      try {
        const res = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        });
        const out = await res.json().catch(() => ({}));
        if (res.ok && String(out.success) === 'true') {
          form.reset();
          say(form.dataset.sent || 'Sent.');
        } else {
          say(fallback);
        }
      } catch (err) {
        say(fallback);
      } finally {
        btn.disabled = false;
      }
    });
    form.addEventListener('input', (e) => {
      const f = e.target.closest('.cf-field');
      if (f) f.classList.remove('is-invalid');
    });
  });

  /* ---------- email ---------- */
  const mail = document.getElementById('email-link');
  if (mail && mail.dataset.u && mail.dataset.d) {
    const addr = mail.dataset.u + '@' + mail.dataset.d;
    mail.href = 'mailto:' + addr;
    const text = document.getElementById('email-text');
    if (text) text.textContent = addr;
  }
})();
