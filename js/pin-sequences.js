// Scroll-scrubbed JPG frame sequences (extracted from AI-generated clips)
// mapped 1:1 to scroll position inside pinned stages — the same canvas
// scroll-scrub technique as the reference site, applied across several
// sections instead of just one. Each sequence lazy-loads its frames only
// once its section is close to the viewport.
(function () {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function createPinSequence({ pinSelector, stageSelector, canvasId, folder, frameCount, onProgress, center }) {
    const pinEl = document.querySelector(pinSelector);
    const stageEl = document.querySelector(stageSelector);
    const canvas = document.getElementById(canvasId);
    if (!pinEl || !stageEl || !canvas) return;

    const ctx = canvas.getContext('2d');
    const frames = new Array(frameCount);
    const state = { frame: 0 };
    let started = false;

    function srcFor(i) { return `${folder}/frame_${String(i + 1).padStart(3, '0')}.jpg`; }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      render();
    }

    function render() {
      const img = frames[Math.round(state.frame)];
      if (!img || !img.complete || !img.naturalWidth) return;
      const cw = canvas.width, ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      const ir = img.naturalWidth / img.naturalHeight;
      const cr = cw / ch;
      let dw, dh, dx, dy;
      if (ir > cr) { dh = ch; dw = ch * ir; dx = (cw - dw) / 2; dy = 0; }
      else { dw = cw; dh = cw / ir; dx = 0; dy = (ch - dh) / 2; }
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    function startLoading() {
      if (started) return;
      started = true;
      const first = new Image();
      first.src = srcFor(0);
      frames[0] = first;
      first.onload = () => resize();
      for (let i = 1; i < frameCount; i++) {
        const img = new Image();
        img.src = srcFor(i);
        img.onload = () => { if (Math.round(state.frame) === i) render(); };
        frames[i] = img;
      }
    }

    window.addEventListener('resize', resize);

    if (prefersReducedMotion) {
      startLoading();
      state.frame = Math.round(frameCount * 0.4);
      const waitThenShow = () => { resize(); onProgress?.(0.4); };
      const check = setInterval(() => { if (frames[0]?.complete) { clearInterval(check); waitThenShow(); } }, 100);
      return;
    }

    new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) startLoading(); });
    }, { rootMargin: '400px' }).observe(pinEl);

    // scrub: true (not a lag number) — Lenis already smooths the scroll
    // itself, so adding GSAP's own scrub lag on top made the frame-scrub
    // feel like it was sticking/catching up instead of tracking the
    // scrollbar 1:1. The canvas scale + content fade ride the same single
    // ScrollTrigger instead of a second overlapping one, which was doing
    // duplicate refresh/measurement work on every scroll tick.
    const copyEl = stageEl.querySelector(center ? '.pin-copy' : '.hero-content');
    ScrollTrigger.create({
      trigger: pinEl,
      start: 'top top',
      end: 'bottom bottom',
      pin: stageEl,
      pinSpacing: false,
      scrub: true,
      onUpdate: (self) => {
        state.frame = self.progress * (frameCount - 1);
        render();
        onProgress?.(self.progress);
        gsap.set(canvas, { scale: 1 + self.progress * 0.08 });
        if (copyEl) gsap.set(copyEl, { yPercent: self.progress * -18, opacity: 1 - self.progress * 0.8 });
      },
      onRefresh: resize,
    });
  }

  /* ---- Hero ---- */
  const savingsCard = document.getElementById('savings-card');
  const savingsValueEl = document.getElementById('savings-value');
  let lastSavingsPhase = '';
  function setSavingsVisible(visible) {
    const key = visible ? 'in' : 'out';
    if (key === lastSavingsPhase) return;
    lastSavingsPhase = key;
    savingsCard?.classList.toggle('visible', visible);
    if (!savingsCard || !savingsValueEl) return;
    if (visible) {
      const target = 11000;
      const start = performance.now();
      const duration = 900;
      function tick(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const value = Math.round((target * eased) / 10) * 10;
        savingsValueEl.textContent = 'R$ ' + value.toLocaleString('pt-BR');
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    } else {
      savingsValueEl.textContent = 'R$ 0';
    }
  }

  createPinSequence({
    pinSelector: '.hero-pin', stageSelector: '.hero-stage', canvasId: 'hero-seq-canvas',
    folder: 'assets/sequence/hero', frameCount: 55,
  });
  // Shows right away on load instead of waiting for scroll progress into
  // the pinned hero — the "money beat" should be visible immediately.
  setSavingsVisible(true);

  /* ---- Geração (solar cell close-up) ---- */
  createPinSequence({
    pinSelector: '#geracao-pin', stageSelector: '#geracao-stage', canvasId: 'geracao-seq-canvas',
    folder: 'assets/sequence/geracao', frameCount: 55, center: true,
  });

  /* ---- BESS (storage containers) ---- */
  createPinSequence({
    pinSelector: '#bess-pin', stageSelector: '#bess-stage', canvasId: 'bess-seq-canvas',
    folder: 'assets/sequence/bess', frameCount: 55, center: true,
  });
})();
