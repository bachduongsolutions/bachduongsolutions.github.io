(() => {
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let ambientPaused = prefersReducedMotion();

  /* ========================================================================
     1. Sticky Header & Scroll Progress Fallback
     ======================================================================== */
  const header = document.querySelector('[data-header]');
  const supportsScrollTimeline = CSS.supports('animation-timeline: scroll()');

  const onScroll = () => {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 24);
    }
    if (!supportsScrollTimeline) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      document.documentElement.style.setProperty('--scroll-progress', ratio.toFixed(4));
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ========================================================================
     2. Mobile Navigation Drawer
     ======================================================================== */
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mobileNav.hidden = expanded;
    });
  }

  /* ========================================================================
     3. Scroll-Reveal Fallback (Only when CSS View Timelines are unsupported)
     ======================================================================== */
  if (
    !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
    !prefersReducedMotion()
  ) {
    const revealEls = document.querySelectorAll('.reveal-on-scroll');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => {
      el.classList.add('reveal-fallback-pending');
      io.observe(el);
    });
  }

  /* ========================================================================
     4. 3D Tilt & Cursor Spotlight Glow on Showcase / Division Cards
     ======================================================================== */
  const tiltCards = document.querySelectorAll('[data-tilt-card]');
  tiltCards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);

      if (!ambientPaused && !prefersReducedMotion() && e.pointerType === 'mouse') {
        const rotateY = ((x / rect.width) - 0.5) * 6;
        const rotateX = ((y / rect.height) - 0.5) * -6;
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
      }
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  /* ========================================================================
     5. Interactive Hero Particle / Pine-Ember Canvas + Pause/Play Control
     ======================================================================== */
  const canvas = document.getElementById('studio-particles');
  const motionToggle = document.querySelector('[data-motion-toggle]');
  const motionLabel = document.querySelector('[data-motion-label]');
  let rafId = null;

  const updateMotionUI = () => {
    document.body.classList.toggle('motion-paused', ambientPaused);
    if (motionToggle && motionLabel) {
      const icon = motionToggle.querySelector('.motion-icon');
      if (ambientPaused) {
        motionLabel.textContent = 'Play ambient motion';
        if (icon) icon.textContent = '▶';
      } else {
        motionLabel.textContent = 'Pause ambient motion';
        if (icon) icon.textContent = '❚❚';
      }
    }
  };

  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let particles = [];
    const pointer = { x: -999, y: -999 };

    const colors = [
      'rgba(52, 211, 153, 0.72)', // pine-bright
      'rgba(56, 189, 248, 0.65)', // cyan
      'rgba(245, 158, 11, 0.55)', // ember gold
    ];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(54, Math.max(22, Math.floor((width * height) / 26000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.25 - Math.random() * 0.45,
        r: 1.4 + Math.random() * 2.2,
        color: colors[Math.floor(Math.random() * colors.length)],
      }));
    };

    const drawFrame = (advance) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (advance) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        // Subtle constellation line near pointer
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - dist / 140) * 0.25})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
    };

    const tick = () => {
      if (ambientPaused) return;
      drawFrame(true);
      rafId = requestAnimationFrame(tick);
    };

    resize();
    drawFrame(false);
    if (!ambientPaused) tick();

    window.addEventListener('resize', () => {
      resize();
      drawFrame(false);
    });

    canvas.parentElement?.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    });

    canvas.parentElement?.addEventListener('pointerleave', () => {
      pointer.x = -999;
      pointer.y = -999;
    });

    if (motionToggle) {
      motionToggle.addEventListener('click', () => {
        ambientPaused = !ambientPaused;
        updateMotionUI();
        if (ambientPaused && rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        } else if (!ambientPaused) {
          tick();
        }
      });
    }
  }

  updateMotionUI();

  /* ========================================================================
     6. Category / Status Filter Bar on Archive Pages
     ======================================================================== */
  const filterGroup = document.querySelector('[data-filter-group]');
  const filterGrid = document.querySelector('[data-filter-grid]');
  if (filterGroup && filterGrid) {
    const chips = filterGroup.querySelectorAll('[data-filter]');
    const items = filterGrid.querySelectorAll('[data-filter-item]');

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const target = chip.getAttribute('data-filter');
        chips.forEach((c) => c.classList.toggle('is-active', c === chip));
        items.forEach((item) => {
          const val = item.getAttribute('data-filter-item');
          const show = target === 'all' || val === target;
          item.classList.toggle('is-hidden', !show);
        });
      });
    });
  }

  /* ========================================================================
     7. Native <dialog> Quick-Look Preview with Top-Layer Exit & closedby Fallbacks
     ======================================================================== */
  const dialog = document.getElementById('showcase-preview');
  if (dialog) {
    let supportsDisplayTransition;
    const canTransitionDisplay = () => {
      if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
      if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
        return false;
      }
      const probe = document.createElement('div');
      probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
      document.body.appendChild(probe);
      getComputedStyle(probe).display;
      probe.style.display = 'none';
      supportsDisplayTransition = getComputedStyle(probe).display === 'block';
      probe.remove();
      return supportsDisplayTransition;
    };

    const supportsTopLayerExit = () =>
      window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();

    const closeTopLayer = async (el) => {
      if (!el.open) return;
      if (!supportsTopLayerExit()) {
        el.setAttribute('data-closing', '');
        const animations = el.getAnimations({ subtree: true });
        if (animations.length > 0) {
          await Promise.race([
            Promise.allSettled(animations.map((a) => a.finished)),
            new Promise((r) => setTimeout(r, 1500)),
          ]);
        }
        if (!el.hasAttribute('data-closing')) return;
        el.removeAttribute('data-closing');
      }
      el.close();
    };

    // Route Esc cancel through animated close helper
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeTopLayer(dialog);
    });

    // Reset returnValue on close
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    // Fallback light dismiss when closedby="any" is unsupported (e.g., Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) closeTopLayer(dialog);
      });
    }

    // Explicit close buttons inside dialog
    dialog.querySelectorAll('[data-dialog-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeTopLayer(dialog));
    });

    // Populate and open modal from any card trigger
    const coverEl = document.getElementById('preview-cover');
    const studioEl = document.getElementById('preview-studio');
    const statusEl = document.getElementById('preview-status');
    const titleEl = document.getElementById('preview-dialog-title');
    const subtitleEl = document.getElementById('preview-subtitle');
    const summaryEl = document.getElementById('preview-summary');
    const techEl = document.getElementById('preview-tech');
    const featuresEl = document.getElementById('preview-features');
    const linkEl = document.getElementById('preview-link');

    document.querySelectorAll('[data-preview-trigger]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const d = trigger.dataset;
        coverEl.src = d.cover || '';
        coverEl.alt = `${d.title || 'Preview'} artwork`;
        studioEl.textContent = d.studio || '';
        studioEl.className = `badge ${d.kind === 'Game' ? 'badge-pine' : 'badge-bds'}`;
        statusEl.textContent = d.status || '';
        titleEl.textContent = d.title || '';
        subtitleEl.textContent = d.subtitle || '';
        summaryEl.textContent = d.summary || '';
        techEl.textContent = d.meta || '';
        linkEl.href = d.url || '#';

        featuresEl.innerHTML = '';
        (d.features || '')
          .split('|')
          .filter(Boolean)
          .forEach((feat) => {
            const li = document.createElement('li');
            li.textContent = feat;
            featuresEl.appendChild(li);
          });

        dialog.showModal();
      });
    });
  }
})();
