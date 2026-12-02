// General site behavior: mobile nav, FAQ accordion, scroll-reveal animations.
(function () {
  // Mobile nav toggle
  const toggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('nav-mobile');
  if (toggle && mobileNav) {
    toggle.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    mobileNav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // FAQ accordion
  document.querySelectorAll('.faq-item').forEach((item) => {
    const question = item.querySelector('.faq-question');
    question?.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      item.parentElement.querySelectorAll('.faq-item').forEach((i) => i.classList.remove('open'));
      item.classList.toggle('open', !isOpen);
    });
  });

  // Scroll-reveal
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach((el) => observer.observe(el));
  }

  // ---- Case study: auto-cycling interactive points ----
  // Clicking a point selects it and pauses auto-advance; otherwise the
  // active point rotates on a timer with a visible progress rail, and each
  // stat counts up once the card first scrolls into view.
  const caseGrid = document.getElementById('case-grid');
  if (caseGrid) {
    const points = Array.from(caseGrid.querySelectorAll('.case-point'));
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CYCLE_MS = 4500;
    let activeIndex = points.findIndex((p) => p.classList.contains('active'));
    if (activeIndex === -1) activeIndex = 0;
    let timer = null;

    function setActive(index) {
      activeIndex = index;
      points.forEach((p, i) => {
        const isActive = i === index;
        p.classList.toggle('active', isActive);
        p.setAttribute('aria-pressed', String(isActive));
        const rail = p.querySelector('.case-point-progress');
        rail.classList.remove('running');
        if (isActive && !prefersReducedMotion) {
          // Force reflow so the fill animation restarts from 0% every time.
          void rail.offsetWidth;
          rail.classList.add('running');
        }
      });
    }

    function scheduleNext() {
      if (prefersReducedMotion) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        setActive((activeIndex + 1) % points.length);
        scheduleNext();
      }, CYCLE_MS);
    }

    points.forEach((p, i) => {
      p.addEventListener('click', () => {
        setActive(i);
        scheduleNext();
      });
    });

    setActive(activeIndex);
    scheduleNext();

    // Count each stat up from 0 once, the first time the card is visible.
    const statEls = caseGrid.querySelectorAll('.case-point-stat-value');
    const statObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        statObserver.disconnect();
        statEls.forEach((el) => {
          const target = parseFloat(el.dataset.target);
          const prefix = el.dataset.prefix || '';
          const suffix = el.dataset.suffix || '';
          const decimals = el.dataset.target.includes('.') ? 1 : 0;
          if (prefersReducedMotion) {
            el.textContent = prefix + target.toFixed(decimals) + suffix;
            return;
          }
          const start = performance.now();
          const duration = 1100;
          function tick(now) {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
            if (p < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
      });
    }, { threshold: 0.4 });
    statObserver.observe(caseGrid);
  }

  // ---- BESS advantages dialog ----
  const bessDialog = document.getElementById('bess-dialog');
  if (bessDialog) {
    const openers = [
      document.getElementById('storage-photo-trigger'),
      document.getElementById('btn-bess-advantages'),
    ].filter(Boolean);
    openers.forEach((btn) => {
      btn.addEventListener('click', () => bessDialog.showModal());
    });
    // Click on the backdrop (outside the inner card) closes it, like any
    // native dialog pattern — the <form method="dialog"> close button
    // already handles Escape and its own click for free.
    bessDialog.addEventListener('click', (ev) => {
      if (ev.target === bessDialog) bessDialog.close();
    });
  }

  // ---- Solutions grid: each card opens an explanation dialog ----
  // The BESS card reuses the richer #bess-dialog already built for the
  // storage section instead of duplicating its content here.
  const SOLUTION_CONTENT = {
    geracao: {
      tag: 'Geração de energia solar',
      title: 'Energia própria, gerada no seu telhado',
      intro: 'Projetos fotovoltaicos dimensionados por engenharia própria, convertendo luz solar em energia elétrica para reduzir sua dependência da rede.',
      image: { src: 'img/geracao-real.jpg', alt: 'Painéis solares instalados no telhado de uma instalação industrial, foto real de um projeto da Luxx.' },
      points: [
        'Dimensionamento técnico sob medida para o seu telhado ou área disponível',
        'Equipamentos com garantia de performance de até 25 anos',
        'Projeto, instalação e homologação acompanhados pela nossa equipe',
      ],
    },
    eficiencia: {
      tag: 'Eficiência energética',
      title: 'Reduza o desperdício antes de gerar mais energia',
      intro: 'Diagnóstico técnico do seu consumo para identificar perdas, redimensionar cargas e reduzir o custo operacional, muitas vezes antes de qualquer novo investimento.',
      points: [
        'Diagnóstico de consumo por equipamento e por horário',
        'Identificação de desperdícios e sobrecargas na instalação',
        'Plano de ação com retorno estimado sobre cada medida',
      ],
    },
    monitoramento: {
      tag: 'Monitoramento inteligente',
      title: 'Visibilidade em tempo real da sua operação',
      intro: 'Acompanhamento contínuo da geração, consumo e saúde dos equipamentos, com alertas automáticos antes que uma falha vire perda de energia.',
      points: [
        'Painel de acompanhamento em tempo real, 24 horas por dia',
        'Alertas automáticos de queda de performance ou falha',
        'Histórico completo de geração e consumo',
      ],
    },
    manutencao: {
      tag: 'Manutenção preventiva',
      title: 'Ativos que performam durante toda a garantia',
      intro: 'Planos de manutenção programada que evitam perdas de geração por sujeira, falhas elétricas ou desgaste, prolongando a vida útil do sistema.',
      points: [
        'Inspeção e limpeza programada dos módulos',
        'Revisão elétrica e termográfica dos equipamentos',
        'Relatório técnico a cada visita',
      ],
    },
    engenharia: {
      tag: 'Engenharia de grandes projetos',
      title: 'Projetos sob medida para operações complexas',
      intro: 'Da concepção à execução, dimensionamos soluções completas de energia para operações de maior porte e complexidade técnica.',
      points: [
        'Estudo de viabilidade técnica e financeira',
        'Projeto executivo e gestão de obra',
        'Acompanhamento até a entrada em operação',
      ],
    },
  };

  const solutionDialog = document.getElementById('solution-dialog');
  const solutionCards = Array.from(document.querySelectorAll('.solution-card[data-solution]'));
  if (solutionDialog && solutionCards.length) {
    const mediaBlock = document.getElementById('solution-dialog-media');
    const img = document.getElementById('solution-dialog-img');
    const tagEl = document.getElementById('solution-dialog-tag');
    const titleEl = document.getElementById('solution-dialog-title');
    const introEl = document.getElementById('solution-dialog-intro');
    const pointsEl = document.getElementById('solution-dialog-points');
    const ctaEl = document.getElementById('solution-dialog-cta');

    solutionCards.forEach((card) => {
      card.addEventListener('click', () => {
        const key = card.dataset.solution;
        if (key === 'bess') {
          document.getElementById('bess-dialog')?.showModal();
          return;
        }
        const data = SOLUTION_CONTENT[key];
        if (!data) return;

        tagEl.textContent = data.tag;
        titleEl.textContent = data.title;
        introEl.textContent = data.intro;
        pointsEl.innerHTML = '';
        data.points.forEach((text) => {
          const li = document.createElement('li');
          li.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg><span></span>';
          li.querySelector('span').textContent = text;
          pointsEl.appendChild(li);
        });
        if (data.image) {
          img.src = data.image.src;
          img.alt = data.image.alt;
          mediaBlock.hidden = false;
        } else {
          mediaBlock.hidden = true;
          img.removeAttribute('src');
        }
        // Fixed, short label — appending the service name here used to
        // overflow the pill button on mobile for longer service names
        // (e.g. "sobre monitoramento inteligente").
        ctaEl.textContent = 'Falar com um especialista';
        solutionDialog.showModal();
      });
    });

    solutionDialog.addEventListener('click', (ev) => {
      if (ev.target === solutionDialog) solutionDialog.close();
    });
  }

  // ---- BESS capacity readout: counts up + fills the bar once visible ----
  const capacityBlock = document.getElementById('storage-capacity');
  const capacityValue = document.getElementById('storage-capacity-value');
  const capacityFill = document.getElementById('storage-capacity-fill');
  if (capacityBlock && capacityValue && capacityFill) {
    const TARGET = 92;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const capacityObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        capacityObserver.disconnect();
        capacityFill.style.width = TARGET + '%';
        if (prefersReducedMotion) {
          capacityValue.textContent = TARGET + '%';
          return;
        }
        const start = performance.now();
        const duration = 1200;
        function tick(now) {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          capacityValue.textContent = Math.round(TARGET * eased) + '%';
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    capacityObserver.observe(capacityBlock);
  }

  // ---- Process steps: click to highlight + a connecting line that fills
  // in as the section scrolls through view ("the movement follows the
  // scroll" — same idea as the case-points progress rail, applied here). ----
  const processGrid = document.getElementById('process-grid');
  const processTrackFill = document.getElementById('process-track-fill');
  const processCards = processGrid ? Array.from(processGrid.querySelectorAll('.process-card')) : [];
  if (processCards.length) {
    processCards.forEach((card) => {
      card.addEventListener('click', () => {
        const alreadyActive = card.classList.contains('active');
        processCards.forEach((c) => c.classList.remove('active'));
        if (!alreadyActive) card.classList.add('active');
      });
    });
  }

  // ---- Scroll-linked motion: the process track fills with scroll
  // progress, rAF-batched for performance. (The solutions-grid photo
  // parallax that used to live here was removed along with the photos
  // themselves — see css "Solutions grid" comment.) ----
  let scrollTicking = false;
  function updateScrollMotion() {
    scrollTicking = false;
    if (!processTrackFill || !processGrid) return;
    const vh = window.innerHeight;
    const rect = processGrid.getBoundingClientRect();
    const total = rect.height + vh * 0.55;
    const progressed = vh * 0.82 - rect.top;
    const p = Math.min(1, Math.max(0, progressed / total));
    processTrackFill.style.width = (p * 100).toFixed(1) + '%';
  }
  function onScroll() {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollMotion);
    }
  }
  if (processTrackFill) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateScrollMotion();
  }
})();
