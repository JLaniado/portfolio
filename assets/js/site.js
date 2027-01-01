/* Page chrome: nav state, footnote popovers, reveals,
 * the contact form, and the email link. No dependencies. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const ledger = document.querySelector('.ledger');

  /* ---------- nav ---------- */
  const nav = document.getElementById('nav');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-section]'));
  // a link can stand for several sections ("Career" covers the path and each job)
  const sections = navLinks.flatMap((a) => a.dataset.section.split(' ').map((id) => {
    const el = document.getElementById(id);
    return el && { el, link: a };
  })).filter(Boolean);

  function onScroll() {
    const H = window.innerHeight;

    nav.classList.toggle('is-scrolled', window.scrollY > 8);

    let active = null;
    for (const s of sections) {
      const r = s.el.getBoundingClientRect();
      if (r.top <= H * 0.4 && r.bottom > H * 0.4) active = s.link;
    }
    navLinks.forEach((a) => a.classList.toggle('is-active', a === active));
  }

  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- photographs: a dark lightbox with arrows, swipe, and Esc ---------- */
  const lightbox = document.getElementById('lightbox');
  const photoLinks = Array.from(document.querySelectorAll('[data-photo]'));
  if (lightbox && photoLinks.length && typeof lightbox.showModal === 'function') {
    const lbImg = document.getElementById('lb-img');
    const lbCount = document.getElementById('lb-count');
    let at = 0;
    let opener = null;
    const show = (i) => {
      at = (i + photoLinks.length) % photoLinks.length;
      const link = photoLinks[at];
      const img = link.querySelector('img');
      lbImg.src = link.getAttribute('href');
      lbImg.alt = img ? img.alt : '';
      lbCount.textContent = (at + 1) + ' of ' + photoLinks.length;
      const next = photoLinks[(at + 1) % photoLinks.length];
      const pre = new Image();
      pre.src = next.getAttribute('href');
    };
    photoLinks.forEach((link, i) => {
      link.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        opener = link;
        show(i);
        lightbox.showModal();
      });
    });
    lightbox.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lb]');
      if (btn) {
        const act = btn.dataset.lb;
        if (act === 'close') lightbox.close();
        else show(at + (act === 'next' ? 1 : -1));
        return;
      }
      if (e.target === lightbox || e.target.classList.contains('lb-figure')) lightbox.close();
    });
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    });
    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 48) show(at + (dx < 0 ? 1 : -1));
      touchX = null;
    });
    lightbox.addEventListener('close', () => { lbImg.removeAttribute('src'); if (opener) opener.focus(); });
  }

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

  /* ---------- chapter-by-chapter scrolling (desktop only) ---------- */
  // With a mouse or trackpad, one wheel notch or one swipe inside the ledger moves
  // exactly one chapter, so the text always stops in the same place. Touch screens
  // and reduced-motion settings keep normal scrolling.
  const desktop = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 961px)');
  if (ledger) {
    const steps = Array.from(ledger.querySelectorAll('.step'));
    let busy = false, quietTimer = 0, arriveTimer = 0, settledAt = 0;
    // stops: each chapter's top, plus its bottom when a chapter is taller than the window
    const tops = () => {
      const H = window.innerHeight, out = [];
      steps.forEach((s) => {
        const r = s.getBoundingClientRect(), top = Math.round(r.top + window.scrollY);
        out.push(top);
        if (r.height > H + 4) out.push(Math.round(top + r.height - H));
      });
      return out;
    };
    const release = () => { clearTimeout(quietTimer); quietTimer = setTimeout(() => { busy = false; settledAt = performance.now(); }, 180); };

    function goTo(y) {
      busy = true;
      window.scrollTo({ top: y, behavior: 'smooth' });
      const t0 = performance.now();
      cancelAnimationFrame(arriveTimer);
      const wait = () => {
        if (Math.abs(window.scrollY - y) < 2 || performance.now() - t0 > 1400) release();
        else arriveTimer = requestAnimationFrame(wait);
      };
      arriveTimer = requestAnimationFrame(wait);
    }

    window.addEventListener('wheel', (e) => {
      if (!desktop.matches || reduceMotion.matches || e.ctrlKey) return;
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const y = window.scrollY, t = tops(), last = t[t.length - 1];
      // only inside the chapters: above the first one and below the last, scroll normally
      const inside = y >= t[0] - 2 && y < last + window.innerHeight - 4;
      if (!inside) return;
      // swallow the tail of a trackpad swipe so it doesn't nudge the page after landing
      if (busy || performance.now() - settledAt < 300) { e.preventDefault(); if (busy) release(); return; }
      if (Math.abs(e.deltaY) < 4) return;
      const down = e.deltaY > 0;
      if (down && y >= last - 2) return;            // past the last chapter: scroll on normally
      let i = 0;
      for (let k = 0; k < t.length; k++) if (t[k] <= y + 2) i = k;
      const target = down ? t[Math.min(i + 1, t.length - 1)] : (y > t[i] + 2 ? t[i] : t[Math.max(i - 1, 0)]);
      if (target === y) return;
      e.preventDefault();
      goTo(target);
    }, { passive: false });
  }

  /* ---------- links to a closed record row open it ---------- */
  function openTarget() {
    const el = location.hash && document.getElementById(location.hash.slice(1));
    if (el && el.tagName === 'DETAILS') el.open = true;
  }
  // phones start with every record row folded
  if (window.matchMedia('(max-width: 720px)').matches) {
    document.querySelectorAll('.lt-row[open]').forEach((d) => { d.open = false; });
  }
  window.addEventListener('hashchange', openTarget);
  openTarget();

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

  /* ---------- contact form ---------- */
  // Static site: messages go through FormSubmit, which forwards them to my inbox.
  // The page confirms right away and sends in the background; if the request
  // fails, the form gets its values back and offers the email address instead.
  const form = document.getElementById('contact-form');
  if (form && form.dataset.u && form.dataset.d) {
    const to = form.dataset.u + '@' + form.dataset.d;
    const status = form.querySelector('.cf-status');
    const topic = form.elements.topic;
    const wantsResume = form.elements.resume;
    const message = form.elements.message;
    const say = (html) => { status.innerHTML = html; };
    const RESUME = 'A copy of my résumé';

    // picking "résumé" ticks the box; the message is required unless it is a résumé request
    topic.addEventListener('change', () => { if (topic.value === RESUME) wantsResume.checked = true; });
    const needsMessage = () => !wantsResume.checked && topic.value !== RESUME;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.elements._honey.value) return;
      const checks = [
        [form.elements.name, !form.elements.name.value.trim()],
        [form.elements.email, !form.elements.email.value.trim() || !form.elements.email.checkValidity()],
        [topic, !topic.value],
        [message, needsMessage() && !message.value.trim()]
      ];
      let first = null;
      checks.forEach(([f, bad]) => {
        f.closest('.cf-field').classList.toggle('is-invalid', bad);
        if (bad && !first) first = f;
      });
      if (first) { first.focus(); say('Please fill in your name, a valid email, what it is about, and a message.'); return; }

      const values = Object.fromEntries(new FormData(form));
      const data = { ...values };
      delete data._honey;
      data.resume = wantsResume.checked ? 'Yes' : 'No';
      const prefix = wantsResume.checked ? 'Résumé request' : 'Portfolio message';
      data._subject = `${prefix} from ${data.name} (${data.topic})`;
      data._template = 'table';
      data._replyto = data.email;

      const sentText = wantsResume.checked
        ? 'Sent. I review each résumé request myself and will reply by email.'
        : 'Sent. It is on its way to my inbox.';
      form.reset();
      say(sentText);

      fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data)
      })
        .then((res) => res.json().then((out) => res.ok && String(out.success) === 'true').catch(() => res.ok))
        .catch(() => false)
        .then((ok) => {
          if (ok) return;
          // put the message back so nothing typed is lost
          Object.entries(values).forEach(([k, v]) => {
            const el = form.elements[k];
            if (!el) return;
            if (el.type === 'checkbox') el.checked = true; else el.value = v;
          });
          say(`That didn't go through. Try again, or email me at <a href="mailto:${to}">${to}</a>.`);
        });
    });
    form.addEventListener('input', (e) => {
      const f = e.target.closest('.cf-field');
      if (f) f.classList.remove('is-invalid');
    });
  }

  /* ---------- email ---------- */
  const mail = document.getElementById('email-link');
  if (mail && mail.dataset.u && mail.dataset.d) {
    const addr = mail.dataset.u + '@' + mail.dataset.d;
    mail.href = 'mailto:' + addr;
    const text = document.getElementById('email-text');
    if (text) text.textContent = addr;
  }
})();
