/* ═══════════════════════════════════════════════════════════════════════════
   MAIN — behaviour that must work whether or not GSAP loads.
   Theme, navigation, project rendering, sound.
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const root = document.documentElement;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* Data is authored by us, but never build HTML from a raw string without escaping. */
  const esc = (str) =>
    String(str).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : v; }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
    },
  };


  /* ── THEME ──────────────────────────────────────────────────────────────
     The initial theme is applied by the inline script in <head> so there is
     no flash; this only handles switching and persisting it. */

  const themeBtn = $('#themeToggle');
  const themeImg = $('#themeToggleImg');

  function paintTheme(theme) {
    const dark = theme === 'dark';
    if (themeImg) {
      // Keep whichever format loaded successfully (the inline onerror may have
      // swapped this element back to PNG).
      const ext = themeImg.src.endsWith('.png') ? 'png' : 'webp';
      themeImg.src = (dark ? 'WhiteEnder.' : 'BlackEnder.') + ext;
    }
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    store.set('theme', theme);
    paintTheme(theme);
  }

  function toggleTheme() {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    // View Transitions gives the pixel wipe for free where supported.
    if (document.startViewTransition && !prefersReduced.matches) {
      document.startViewTransition(() => applyTheme(next));
    } else {
      applyTheme(next);
    }
  }

  paintTheme(root.getAttribute('data-theme') || 'light');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  // Follow the OS only while the user hasn't made an explicit choice.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (store.get('theme', null) === null) applyTheme(e.matches ? 'dark' : 'light');
  });


  /* ── NAVIGATION ─────────────────────────────────────────────────────── */

  const navToggle = $('#navToggle');
  const navMenu   = $('#navMenu');
  const header    = $('#siteHeader');

  function setMenu(open) {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navMenu.classList.toggle('is-open', open);
  }

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  // Close the menu after following an in-page link.
  $$('.nav-link[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  /* Dropdown — click-driven so it works on touch and via keyboard.
     CSS still opens it on hover/focus for pointer users on desktop. */
  const dropBtn  = $('#achievementsBtn');
  const dropMenu = $('#achievementsMenu');

  function setDropdown(open) {
    if (dropBtn) dropBtn.setAttribute('aria-expanded', String(open));
  }

  if (dropBtn) {
    dropBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setDropdown(dropBtn.getAttribute('aria-expanded') !== 'true');
    });
  }

  document.addEventListener('click', (e) => {
    if (dropBtn && !dropBtn.parentElement.contains(e.target)) setDropdown(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dropBtn && dropBtn.getAttribute('aria-expanded') === 'true') {
      setDropdown(false);
      dropBtn.focus();
      return;
    }
    if (navToggle && navToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      navToggle.focus();
    }
  });

  // Keep Tab inside the mobile menu while it is open.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !navMenu || !navMenu.classList.contains('is-open')) return;
    const focusables = [navToggle].concat(
      $$('a[href], button', navMenu).filter((el) => el.offsetParent !== null)
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last  = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // Header state on scroll — cheap rAF-throttled listener, no library needed.
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      if (header) header.classList.toggle('is-stuck', window.scrollY > 16);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Active section highlighting. Deliberately an IntersectionObserver rather
     than a ScrollTrigger: the pinned projects section inserts a spacer that
     throws off scroll-position maths, and this shouldn't need GSAP anyway. */
  const navLinks = $$('.nav-link[data-nav]');
  const sections = navLinks
    .map((l) => ({ link: l, el: document.getElementById(l.dataset.nav) }))
    .filter((s) => s.el);

  if ('IntersectionObserver' in window && sections.length) {
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
      });
      // When several sections straddle the band, the highest one wins.
      let best = null;
      visible.forEach((el) => {
        if (!best || el.getBoundingClientRect().top < best.getBoundingClientRect().top) best = el;
      });
      sections.forEach(({ link, el }) => link.classList.toggle('is-active', best === el));
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

    sections.forEach((s) => observer.observe(s.el));
  }


  /* ── PROJECTS ───────────────────────────────────────────────────────────
     One carousel for every screen size. Desktop gets pinned horizontal
     scrubbing from animations.js; mobile falls back to CSS scroll-snap. */

  const track = $('#projectsTrack');
  const dots  = $('#projectsDots');

  function tagChip(tag) {
    const color = (typeof TAG_COLORS !== 'undefined' && TAG_COLORS[tag]) || 'var(--border)';
    return `<li class="chip" style="--tag:${color}">${esc(tag)}</li>`;
  }

  /* Backend and agent work has no meaningful UI to screenshot, so the visual
     column leads with measured results instead. Falls back to screenshots
     automatically if a project supplies `images`. */
  function projectVisual(proj) {
    if (proj.images && proj.images.length) {
      return `<div class="project-shots">
        ${proj.images.map((img, n) => `
          <picture>
            <source type="image/webp" srcset="${esc(img.src.replace(/\.(png|jpg|jpeg)$/i, '.webp'))}" />
            <img src="${esc(img.src)}" alt="${esc(proj.title)} screenshot ${n + 1}"
                 width="${img.w}" height="${img.h}" loading="lazy" decoding="async" />
          </picture>`).join('')}
      </div>`;
    }

    const slug = proj.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `<div class="project-window" aria-hidden="true">
      <div class="window-bar">
        <span class="window-dot"></span><span class="window-dot"></span><span class="window-dot"></span>
        <span class="window-name">${esc(slug)}</span>
      </div>
      <ul class="project-metrics">
        ${(proj.metrics || []).map((m) => `
          <li>
            <span class="metric-value">${esc(m.value)}</span>
            <span class="metric-label">${esc(m.label)}</span>
          </li>`).join('')}
      </ul>
    </div>`;
  }

  function renderProjects() {
    if (!track || typeof projects === 'undefined') return;

    track.innerHTML = projects.map((proj, i) => `
      <article class="project-card" id="project-${i}" role="group"
               aria-roledescription="slide" aria-label="${esc(proj.title)}, ${i + 1} of ${projects.length}">
        ${projectVisual(proj)}
        <div class="project-body">
          <p class="project-index">${String(i + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')} · ${esc(proj.tagline)}</p>
          <h3 class="project-title">${esc(proj.title)}</h3>
          <ul class="chip-row">${proj.tags.map(tagChip).join('')}</ul>
          <p class="project-desc">${esc(proj.description)}</p>
          <ul class="project-features">
            ${proj.keyFeatures.map((f) => `<li>${esc(f)}</li>`).join('')}
          </ul>
          <div class="project-links">
            ${(proj.links || []).map((l) => `
              <a class="btn btn--ghost" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}
          </div>
        </div>
      </article>
    `).join('');

    if (!dots) return;
    dots.innerHTML = projects.map((proj, i) => `
      <button type="button" role="tab" data-index="${i}"
              aria-selected="${i === 0}" aria-controls="project-${i}"
              aria-label="Go to ${esc(proj.title)}"></button>
    `).join('');

    dots.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-index]');
      if (btn) Projects.goTo(Number(btn.dataset.index));
    });
  }

  /* animations.js replaces `goTo` when the pinned desktop timeline is active. */
  const Projects = {
    current: 0,
    goTo(index) {
      const card = track && track.children[index];
      if (!card) return;
      card.scrollIntoView({
        behavior: prefersReduced.matches ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'center',
      });
      Projects.setActive(index);
    },
    setActive(index) {
      if (!dots || index === Projects.current) return;
      Projects.current = index;
      $$('button', dots).forEach((b, i) => b.setAttribute('aria-selected', String(i === index)));
    },
  };

  renderProjects();

  // Mobile: derive the active dot from the scroll position.
  const viewport = $('#projectsViewport');
  if (viewport && track) {
    let scrollTick = false;
    viewport.addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        const mid = viewport.scrollLeft + viewport.clientWidth / 2;
        let closest = 0;
        let best = Infinity;
        Array.from(track.children).forEach((card, i) => {
          const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid);
          if (dist < best) { best = dist; closest = i; }
        });
        Projects.setActive(closest);
        scrollTick = false;
      });
    }, { passive: true });
  }

  window.Projects = Projects;


  /* ── SOUND ──────────────────────────────────────────────────────────────
     Previously this fired on every `button, a, .clickable` — including every
     navigation link. Now it is off by default, opt-in, remembered, and only
     bound to deliberate controls. */

  const soundBtn = $('#soundToggle');
  const soundEl  = $('#clickSound');
  let soundOn = store.get('sound', 'off') === 'on';

  // A tiny pool so rapid clicks can overlap without spawning unbounded Audio nodes.
  let pool = [];
  let poolIndex = 0;

  function buildPool() {
    if (pool.length || !soundEl) return;
    pool = Array.from({ length: 3 }, () => {
      const a = new Audio(soundEl.getAttribute('src'));
      a.volume = 0.35;
      a.preload = 'auto';
      return a;
    });
  }

  function paintSound() {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.setAttribute('aria-label', soundOn ? 'Disable click sounds' : 'Enable click sounds');
    const icon = $('.sound-icon', soundBtn);
    if (icon) icon.textContent = soundOn ? '🔊' : '🔇';
  }

  function play() {
    if (!soundOn || !pool.length) return;
    const a = pool[poolIndex];
    poolIndex = (poolIndex + 1) % pool.length;
    a.currentTime = 0;
    a.play().catch(() => { /* autoplay policy — ignore */ });
  }

  if (soundBtn) {
    paintSound();
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      store.set('sound', soundOn ? 'on' : 'off');
      paintSound();
      if (soundOn) { buildPool(); play(); }
    });
  }

  if (soundOn) {
    // Audio can only be constructed usefully after a gesture; wait for one.
    window.addEventListener('pointerdown', buildPool, { once: true });
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('.btn, .theme-toggle, .nav-toggle, .projects-dots button, [data-sound]')) play();
  });


  /* ── MISC ───────────────────────────────────────────────────────────── */

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
