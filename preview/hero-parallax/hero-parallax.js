(() => {
  'use strict';

  const hero = document.getElementById('hero-25d');
  if (!hero) return;

  const sceneEl = hero.querySelector('.hero-25d-scene');
  const titleEl = hero.querySelector('.hero-25d-title-wrap');
  const midEl = hero.querySelector('.hero-25d-mid');
  const nearEl = hero.querySelector('.hero-25d-near');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointer = window.matchMedia('(pointer: coarse)');

  let px = 0;
  let py = 0;
  let spx = 0;
  let spy = 0;
  let rafId = 0;

  function updateFrame() {
    rafId = 0;
    const h = hero.offsetHeight || window.innerHeight;
    const sy = window.scrollY || 0;
    const p = Math.max(0, Math.min(1.2, sy / h));

    // Reveal the production Neo-Brutalist top-nav once user scrolls past 78% of the Hero
    document.body.classList.toggle('nav-revealed', sy > h * 0.78);

    // Pause transform updates once hero is completely scrolled out of view
    if (sy > h + 80) return;

    const motionOk = !reducedMotion.matches;
    const ptrMult = motionOk && !coarsePointer.matches ? 1 : 0;

    if (ptrMult) {
      spx += (px - spx) * 0.1;
      spy += (py - spy) * 0.1;
    } else {
      spx = 0;
      spy = 0;
    }

    const scrollFactor = motionOk ? p : 0;

    // z-scene: slow drift + subtle reverse pointer parallax
    if (sceneEl) {
      const tx = spx * -1.0 * ptrMult;
      const ty = scrollFactor * 14 + spy * -0.6 * ptrMult;
      const sc = 1.04 + scrollFactor * 0.05;
      sceneEl.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
    }

    // Monumental title: sandwiched behind z-mid, lifts & fades smoothly on scroll
    if (titleEl) {
      const tx = spx * 0.45 * ptrMult;
      const ty = scrollFactor * -24;
      const sc = 1 + scrollFactor * 0.06;
      const op = Math.max(0, 1 - scrollFactor * 1.45);
      titleEl.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
      titleEl.style.opacity = op.toFixed(3);
    }

    // z-mid: rail monolith + lone observer silhouette
    if (midEl) {
      const tx = spx * 1.4 * ptrMult;
      const ty = 5 + scrollFactor * -8 + spy * 0.9 * ptrMult;
      const sc = 1.02 + scrollFactor * 0.08;
      midEl.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
    }

    // z-near: outer riveted steel girders push past camera fastest
    if (nearEl) {
      const tx = spx * 2.6 * ptrMult;
      const ty = scrollFactor * -14 + spy * 1.4 * ptrMult;
      const sc = 1.12 + scrollFactor * 0.16;
      nearEl.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
    }

    if (ptrMult && (Math.abs(px - spx) > 0.004 || Math.abs(py - spy) > 0.004)) {
      schedule();
    }
  }

  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(updateFrame);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (coarsePointer.matches || reducedMotion.matches) return;
    px = (e.clientX / window.innerWidth - 0.5) * 2;
    py = (e.clientY / window.innerHeight - 0.5) * 2;
    schedule();
  }, { passive: true });

  // Sync hero language toggle buttons with existing data-lang-btn logic in ../../assets/app.js
  const heroLangBtns = hero.querySelectorAll('.hero-25d-lang-btn');
  function syncHeroLang() {
    const cur = document.documentElement.getAttribute('data-lang') || 'en';
    heroLangBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-lang-btn') === cur));
  }
  const obs = new MutationObserver(syncHeroLang);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });
  syncHeroLang();

  // Smooth scroll from Hero CTA into the Neo-Brutalist body
  const enterBtn = document.getElementById('hero-enter-btn');
  enterBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.getElementById('intro-bio');
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
  });

  updateFrame();
})();
