/* ═══════════════════════════════════════════════════════════════════════════
   ANIMATIONS — GSAP + ScrollTrigger.
   Deliberately isolated: if GSAP fails to load, this file bails out early and
   the site still renders and works. Replaces the old AOS dependency.
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const root = document.documentElement;

  // No GSAP (CDN blocked, offline) — un-hide everything and stop.
  if (!window.gsap || !window.ScrollTrigger) {
    root.classList.remove('has-js');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('anim-ready');

  const q = (sel) => gsap.utils.toArray(sel);

  /* Reduced motion: CSS already forces the final states. Clear the hidden
     class, render every value at its endpoint, and do nothing else. */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.remove('has-js');
    gsap.set('[data-reveal], [data-split]', { opacity: 1, clearProps: 'all' });
    q('[data-count]').forEach((el) => {
      el.textContent = Number(el.dataset.count).toLocaleString('en-IN') + (el.dataset.suffix || '');
    });
    const rail = document.querySelector('#timelineFill');
    if (rail) gsap.set(rail, { scaleY: 1 });
    return;
  }


  /* ── HERO ENTRANCE ──────────────────────────────────────────────────── */

  const heroTl = gsap.timeline({ defaults: { ease: 'power3.out', duration: .9 } });

  heroTl
    /* `.eyebrow` carries [data-reveal], so CSS already pins it to opacity 0 —
       it needs fromTo with an explicit end state, or `.from` would tween 0→0. */
    .fromTo('.eyebrow', { y: 20, opacity: 0 }, { y: 0, opacity: 1 })
    .from('.hero-arch', { scaleY: 0, transformOrigin: '50% 100%', duration: 1, ease: 'power4.out' }, '-=.5')
    .from('.hero-character', { y: 60, opacity: 0, duration: 1 }, '-=.7')
    .from('.hero-title', { y: -24, opacity: 0 }, '-=.75')
    .from('.hero-aside--left > *',  { x: -32, opacity: 0, stagger: .1 }, '-=.7')
    .from('.hero-aside--right > *', { x: 32,  opacity: 0, stagger: .1 }, '-=.85')
    .from('.scroll-cue', { opacity: 0, y: -10 }, '-=.4');

  // Sprite idles, then parallaxes gently as the hero scrolls away.
  gsap.to('.hero-character', {
    y: -14, duration: 2.6, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 1.4,
  });

  gsap.to('.hero-character', {
    yPercent: -12, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .8 },
  });

  gsap.to('.hero-pet', {
    yPercent: -28, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.2 },
  });


  /* ── HEADER: PROGRESS BAR + ACTIVE LINK ─────────────────────────────── */

  const progress = document.querySelector('#scrollProgress');
  if (progress) {
    gsap.to(progress, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: .3 },
    });
  }

  /* Active-link highlighting lives in main.js on an IntersectionObserver — it
     must not depend on GSAP, and it is immune to pin-spacer measurement. */


  /* ── SECTION TITLES — blocky step-wipe ──────────────────────────────── */

  q('[data-split]').forEach((el) => {
    gsap.fromTo(el,
      { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' },
      {
        opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)',
        duration: 1, ease: 'steps(10)',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      }
    );
  });


  /* ── GENERIC REVEALS ────────────────────────────────────────────────── */

  // The hero has its own choreography — everything else gets a staggered rise.
  const revealGroups = new Map();
  q('[data-reveal]').filter((el) => !el.closest('.hero')).forEach((el) => {
    const parent = el.parentElement;
    if (!revealGroups.has(parent)) revealGroups.set(parent, []);
    revealGroups.get(parent).push(el);
  });

  revealGroups.forEach((els, parent) => {
    gsap.fromTo(els,
      { opacity: 0, y: 40 },
      {
        opacity: 1, y: 0,
        duration: .8, ease: 'power3.out', stagger: .12,
        scrollTrigger: { trigger: parent, start: 'top 85%', once: true },
      }
    );
  });


  /* ── COUNTERS ───────────────────────────────────────────────────────── */

  q('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const value  = { n: 0 };

    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.to(value, {
          n: target,
          duration: 1.8,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = Math.round(value.n).toLocaleString('en-IN') + suffix;
          },
        });
      },
    });
  });


  /* ── SKILL CARDS: 3D TILT ───────────────────────────────────────────── */

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (finePointer.matches) {
    q('[data-tilt]').forEach((card) => {
      gsap.set(card, { transformPerspective: 900 });

      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width  - .5;
        const py = (e.clientY - r.top)  / r.height - .5;
        gsap.to(card, {
          rotationY: px * 9,
          rotationX: -py * 9,
          duration: .5,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      });

      card.addEventListener('pointerleave', () => {
        gsap.to(card, { rotationX: 0, rotationY: 0, duration: .7, ease: 'elastic.out(1, .5)' });
      });
    });
  }


  /* ── TIMELINE: RAIL DRAWS ON SCROLL ─────────────────────────────────── */

  const rail = document.querySelector('#timelineFill');
  if (rail) {
    gsap.to(rail, {
      scaleY: 1, ease: 'none',
      scrollTrigger: {
        trigger: '#timeline',
        start: 'top 68%',
        end: 'bottom 78%',
        scrub: .6,
      },
    });
  }

  q('.timeline-dot').forEach((dot) => {
    gsap.fromTo(dot,
      { scale: 0, rotate: -45 },
      {
        scale: 1, rotate: 0, duration: .55, ease: 'back.out(2.5)',
        scrollTrigger: { trigger: dot, start: 'top 85%', once: true },
      }
    );
  });


  /* ── TECH-STACK CHIPS ───────────────────────────────────────────────── */

  /* Replaced the old self-assessed percentage bars — these are the real
     skill categories, so they get a staggered pop instead of a fake fill. */
  q('.proficiency-card').forEach((card) => {
    gsap.fromTo(card.querySelectorAll('.chip'),
      { opacity: 0, y: 12, scale: .92 },
      {
        opacity: 1, y: 0, scale: 1,
        duration: .4, ease: 'back.out(2)', stagger: .04,
        scrollTrigger: { trigger: card, start: 'top 88%', once: true },
      }
    );
  });


  /* ── PICKAXES DRIVEN BY SCROLL VELOCITY ─────────────────────────────── */

  const leftPick  = document.querySelector('.pickaxe-group--left .pickaxe');
  const rightPick = document.querySelector('.pickaxe-group--right .pickaxe');

  if (leftPick && rightPick) {
    gsap.set(rightPick, { scaleX: -1 });

    ScrollTrigger.create({
      trigger: '.proficiency',
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        const v = gsap.utils.clamp(-1, 1, self.getVelocity() / 1800);
        gsap.to(leftPick,  { rotate: -28 + v * 26, duration: .45, ease: 'power2.out', overwrite: true });
        gsap.to(rightPick, { rotate:  28 - v * 26, scaleX: -1, duration: .45, ease: 'power2.out', overwrite: true });
      },
      onLeave:     () => resetPicks(),
      onLeaveBack: () => resetPicks(),
    });

    function resetPicks() {
      gsap.to(leftPick,  { rotate: -28, duration: .6, ease: 'power2.out' });
      gsap.to(rightPick, { rotate:  28, scaleX: -1, duration: .6, ease: 'power2.out' });
    }
  }


  /* ── DIVIDERS: BLOCK-BY-BLOCK WIPE ──────────────────────────────────── */

  q('.pixel-divider').forEach((el) => {
    gsap.fromTo(el,
      { scaleX: 0 },
      {
        scaleX: 1, duration: 1, ease: 'steps(14)',
        scrollTrigger: { trigger: el, start: 'top 94%', once: true },
      }
    );
  });


  /* ── MAGNETIC BUTTONS ───────────────────────────────────────────────── */

  if (finePointer.matches) {
    q('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - r.left - r.width  / 2) * .28,
          y: (e.clientY - r.top  - r.height / 2) * .38,
          duration: .45, ease: 'power2.out', overwrite: 'auto',
        });
      });
      el.addEventListener('pointerleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1, .4)' });
      });
    });
  }


  /* ── PROJECTS: PINNED HORIZONTAL SCROLL (DESKTOP ONLY) ──────────────── */

  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px)', () => {
    const viewport = document.querySelector('#projectsViewport');
    const track    = document.querySelector('#projectsTrack');
    if (!viewport || !track || track.children.length < 2) return;

    const count       = track.children.length;
    const getDistance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

    const tween = gsap.to(track, {
      x: () => -getDistance(),
      ease: 'none',
      scrollTrigger: {
        trigger: viewport,
        start: 'center center',
        end: () => '+=' + getDistance(),
        pin: true,
        scrub: .8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        /* Pinning inserts a spacer that pushes every later section down. This
           trigger must refresh first, or everything below it measures its
           start/end in un-pinned coordinates and fires ~1700px too early. */
        refreshPriority: 1,
        onUpdate: (self) => {
          if (window.Projects) {
            window.Projects.setActive(Math.round(self.progress * (count - 1)));
          }
        },
      },
    });

    // While pinned, the dots have to move the *window*, not the overflow box.
    let restoreGoTo;
    if (window.Projects) {
      restoreGoTo = window.Projects.goTo;
      window.Projects.goTo = (index) => {
        const st = tween.scrollTrigger;
        if (!st) return;
        const p = count > 1 ? index / (count - 1) : 0;
        window.scrollTo({ top: st.start + p * (st.end - st.start), behavior: 'smooth' });
        window.Projects.setActive(index);
      };
    }

    return () => {
      if (window.Projects && restoreGoTo) window.Projects.goTo = restoreGoTo;
      gsap.set(track, { clearProps: 'transform' });
    };
  });


  /* Fonts and lazy images change layout after first paint — remeasure. */
  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();
