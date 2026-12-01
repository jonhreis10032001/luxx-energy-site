// Site-wide motion/interaction layer, matching the pattern from the
// reference "Premium Steakhouse" site: Lenis smooth scroll driving GSAP
// ScrollTrigger, a custom cursor, magnetic buttons, click ripples and a
// word-by-word heading reveal on scroll — applied here to Luxx Energy's
// own content instead of a restaurant's.
(function () {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Lenis smooth scroll + GSAP sync ---- */
  let lenis = null;
  if (typeof Lenis !== 'undefined' && !prefersReducedMotion) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { duration: 1.2, offset: -70 });
      }
    });
  }

  /* ---- Top scroll-progress bar ---- */
  const progressFill = document.getElementById('progress-fill');
  if (progressFill) {
    function updateProgress() {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      progressFill.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    }
    (lenis || window).addEventListener?.('scroll', updateProgress);
    if (lenis) lenis.on('scroll', updateProgress);
    else window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  /* ---- Custom cursor (desktop with a real mouse only) ---- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const cursorEl = document.getElementById('cursor');
    const dot = cursorEl?.querySelector('.cursor-dot');
    const ring = cursorEl?.querySelector('.cursor-ring');
    if (cursorEl && dot && ring) {
      document.body.classList.add('cursor-ready');
      cursorEl.classList.add('active');
      let mx = 0, my = 0, rx = 0, ry = 0;
      window.addEventListener('mousemove', (e) => {
        mx = e.clientX; my = e.clientY;
        dot.style.transform = `translate(${mx}px, ${my}px)`;
      });
      gsap.ticker.add(() => {
        rx += (mx - rx) * 0.18;
        ry += (my - ry) * 0.18;
        ring.style.transform = `translate(${rx}px, ${ry}px)`;
      });
      const hoverSelector = 'a, button, .solution-card, .process-card, .case-point, input, textarea, select, .storage-photo';
      document.addEventListener('mouseover', (e) => {
        if (e.target.closest(hoverSelector)) ring.classList.add('hover');
      });
      document.addEventListener('mouseout', (e) => {
        if (e.target.closest(hoverSelector)) ring.classList.remove('hover');
      });
    }
  }

  /* ---- Magnetic buttons: nudge toward the cursor on hover ---- */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const b = btn.getBoundingClientRect();
        const x = e.clientX - b.left - b.width / 2;
        const y = e.clientY - b.top - b.height / 2;
        gsap.to(btn, { x: x * 0.25, y: y * 0.35, duration: 0.4, ease: 'power2.out' });
      });
      btn.addEventListener('mouseleave', () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      });
    });
  }

  /* ---- Click ripple on buttons ---- */
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const b = btn.getBoundingClientRect();
      const size = Math.max(b.width, b.height) * 1.2;
      const ripple = document.createElement('span');
      ripple.className = 'btn-ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - b.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - b.top - size / 2) + 'px';
      btn.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  });

  /* ---- Word-by-word heading reveal on scroll ---- */
  document.querySelectorAll('.split-reveal').forEach((heading) => {
    const text = heading.textContent;
    heading.innerHTML = '';
    const words = text.trim().split(/\s+/);
    words.forEach((w, i) => {
      const wordEl = document.createElement('span');
      wordEl.className = 'split-word';
      wordEl.textContent = w + (i < words.length - 1 ? ' ' : '');
      heading.appendChild(wordEl);
    });
    const wordEls = heading.querySelectorAll('.split-word');
    if (prefersReducedMotion) return;
    gsap.set(wordEls, { yPercent: 110, opacity: 0 });
    gsap.to(wordEls, {
      yPercent: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.035,
      scrollTrigger: { trigger: heading, start: 'top 85%' },
    });
  });

  /* ---- Count-up stats (pin-section highlight numbers) ---- */
  document.querySelectorAll('.count-up[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (prefersReducedMotion) { el.textContent = target + suffix; return; }
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => {
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target, duration: 1.4, ease: 'power2.out',
          onUpdate: () => { el.textContent = Math.round(obj.v) + suffix; },
        });
      },
    });
  });

  /* ---- Tilt on hover: the case-point cards lean toward the cursor,
     like a card catching light, instead of sitting dead flat. ---- */
  if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.case-point').forEach((card) => {
      let bounds;
      card.addEventListener('mouseenter', () => { bounds = card.getBoundingClientRect(); });
      card.addEventListener('mousemove', (e) => {
        if (!bounds) bounds = card.getBoundingClientRect();
        const px = (e.clientX - bounds.left) / bounds.width - 0.5;
        const py = (e.clientY - bounds.top) / bounds.height - 0.5;
        gsap.to(card, {
          rotateY: px * 6, rotateX: -py * 6, duration: 0.4, ease: 'power2.out',
          transformPerspective: 700,
        });
      });
      card.addEventListener('mouseleave', () => {
        gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.6, ease: 'power3.out' });
      });
    });
  }

  /* ---- Nav shadow once the page has scrolled ---- */
  const nav = document.querySelector('.nav');
  if (nav) {
    ScrollTrigger.create({
      start: 'top -80', end: 99999,
      onUpdate: (self) => {
        nav.classList.toggle('nav-scrolled', window.scrollY > 80);
      },
    });
  }
})();
