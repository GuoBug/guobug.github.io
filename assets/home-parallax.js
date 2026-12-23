(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const isScreenshot = params.get('screenshot') === '1';
  const paramP = params.has('p') ? Math.max(0, Math.min(1, parseFloat(params.get('p')) || 0)) : null;
  const paramLang = params.get('lang');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
  const isReducedMotion = params.get('reducedMotion') === '1' || reducedMotionQuery.matches;

  const LANG_STORAGE_KEY = 'guobug_lang';
  function readStoredLang() {
    try { return window.localStorage.getItem(LANG_STORAGE_KEY); } catch (_) { return null; }
  }
  function writeStoredLang(val) {
    try { window.localStorage.setItem(LANG_STORAGE_KEY, val); } catch (_) {}
  }

  const htmlEl = document.documentElement;
  const titleEl = document.querySelector('title');
  const initialLang = (paramLang === 'en' || paramLang === 'zh')
    ? paramLang
    : (readStoredLang() === 'en' || readStoredLang() === 'zh' ? readStoredLang() : (htmlEl.getAttribute('data-lang') || 'zh'));

  function applyLang(lang, persist) {
    const next = lang === 'en' ? 'en' : 'zh';
    htmlEl.setAttribute('data-lang', next);
    htmlEl.setAttribute('lang', next === 'en' ? 'en' : 'zh-CN');
    if (titleEl) {
      const t = titleEl.getAttribute(next === 'en' ? 'data-title-en' : 'data-title-zh');
      if (t) document.title = t;
    }
    if (persist) writeStoredLang(next);
  }
  applyLang(initialLang, false);

  const loader = document.getElementById('stage-loader');
  const navDynamic = document.getElementById('nav-dynamic');
  const coverTitle = document.getElementById('cover-title');
  const wipeLayer = document.getElementById('wipe-layer');
  const wipeImg = document.getElementById('wipe-img');
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));

  const scenes = [0, 1, 2, 3, 4, 5].map((idx) => {
    const el = document.getElementById(`scene-${idx + 1}`);
    return {
      idx,
      el,
      zScene: el.querySelector('.z-scene'),
      zMid: el.querySelector('.z-mid'),
      zNear: el.querySelector('.z-near'),
      overlay: document.getElementById(`overlay-s${idx + 1}`),
      isMirrored: el.querySelector('.z-scene')?.classList.contains('is-mirrored') || false,
    };
  });

  // 6 Chapters + 5 Crisp One-Way Lateral Pier Wipes
  const CHAPTERS = [
    { start: 0.00, end: 0.13, rest: 0.00 },
    { start: 0.17, end: 0.30, rest: 0.235 },
    { start: 0.34, end: 0.47, rest: 0.405 },
    { start: 0.51, end: 0.64, rest: 0.575 },
    { start: 0.68, end: 0.81, rest: 0.745 },
    { start: 0.85, end: 1.00, rest: 0.94 },
  ];

  const TRANSITIONS = [
    { from: 0, to: 1, start: 0.13, end: 0.17 },
    { from: 1, to: 2, start: 0.30, end: 0.34 },
    { from: 2, to: 3, start: 0.47, end: 0.51 },
    { from: 3, to: 4, start: 0.64, end: 0.68 },
    { from: 4, to: 5, start: 0.81, end: 0.85 },
  ];

  const SCENE_TUCK = [
    { midX: 0,  midY: 5,  midScale: 1.02, nearX: 0,  nearY: 0,  nearScale: 1.14 },
    { midX: 6,  midY: 16, midScale: 0.94, nearX: 0,  nearY: 0,  nearScale: 1.16 },
    { midX: 5,  midY: 10, midScale: 1.00, nearX: 5,  nearY: -2, nearScale: 1.06 },
    { midX: -5, midY: 14, midScale: 0.96, nearX: -5, nearY: -2, nearScale: 1.06 },
    { midX: 6,  midY: 16, midScale: 0.94, nearX: 0,  nearY: 0,  nearScale: 1.16 },
    { midX: 7,  midY: 16, midScale: 0.94, nearX: 6,  nearY: -2, nearScale: 1.06 },
  ];

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  let targetP = paramP !== null ? paramP : 0;
  let currentP = targetP;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;

  function getScrollProgress() {
    if (paramP !== null) return paramP;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp01(window.scrollY / maxScroll);
  }

  function jumpToScene(idx) {
    const ch = CHAPTERS[idx];
    if (!ch) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round(ch.rest * maxScroll),
      behavior: isReducedMotion ? 'auto' : 'smooth',
    });
  }

  function applySceneTransforms(sceneObj, localT, px, py) {
    const t = isReducedMotion ? 0.5 : localT;
    const cfg = SCENE_TUCK[sceneObj.idx];
    const pMult = isReducedMotion ? 0 : 1;

    const bgScale = lerp(1.04, 1.11, t);
    const bgTx = lerp(1.1, -1.1, t) + px * -0.9 * pMult;
    const bgTy = lerp(0.7, -0.9, t) + py * -0.6 * pMult;
    const flipX = sceneObj.isMirrored ? -1 : 1;
    sceneObj.zScene.style.transform = `translate3d(${bgTx.toFixed(2)}%, ${bgTy.toFixed(2)}%, 0) scale(${(bgScale * flipX).toFixed(4)}, ${bgScale.toFixed(4)})`;

    const midScale = cfg.midScale * lerp(1.0, 1.08, t);
    const midTx = cfg.midX + lerp(2.0, -2.2, t) + px * 1.4 * pMult;
    const midTy = cfg.midY + lerp(2.5, -1.2, t) + py * 1.0 * pMult;
    sceneObj.zMid.style.transform = `translate3d(${midTx.toFixed(2)}%, ${midTy.toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;

    const nearScale = cfg.nearScale * lerp(1.0, 1.14, t);
    const nearTx = cfg.nearX + lerp(3.2, -3.4, t) + px * 2.6 * pMult;
    const nearTy = cfg.nearY + lerp(1.8, -2.0, t) + py * 1.6 * pMult;
    sceneObj.zNear.style.transform = `translate3d(${nearTx.toFixed(2)}%, ${nearTy.toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;

    if (sceneObj.idx === 0 && coverTitle) {
      const titleFade = 1 - smoothstep(0.03, 0.12, currentP);
      const titleTy = isReducedMotion ? 0 : lerp(0, -14, smoothstep(0, 0.13, currentP));
      const titleScale = isReducedMotion ? 1 : lerp(1, 1.07, smoothstep(0, 0.13, currentP));
      coverTitle.style.opacity = titleFade.toFixed(3);
      coverTitle.style.transform = `translate3d(${(px * 0.4 * pMult).toFixed(2)}%, ${titleTy.toFixed(2)}%, 0) scale(${titleScale.toFixed(4)})`;
    }
  }

  function render(p) {
    // Keep Left brand & Right lang switcher rock-solid; dynamically reveal Projects/Writings/About from Scene 2 onward
    const showNavLinks = p >= 0.145;
    if (navDynamic) {
      navDynamic.classList.toggle('is-visible', showNavLinks);
      if (showNavLinks) {
        navDynamic.removeAttribute('inert');
      } else {
        navDynamic.setAttribute('inert', '');
      }
    }

    let activeTrans = null;
    for (const tr of TRANSITIONS) {
      if (p >= tr.start && p <= tr.end) {
        activeTrans = tr;
        break;
      }
    }

    let primaryIdx = 5;
    if (activeTrans) {
      const wt = (p - activeTrans.start) / (activeTrans.end - activeTrans.start);
      primaryIdx = wt < 0.5 ? activeTrans.from : activeTrans.to;
    } else {
      for (let i = 0; i < CHAPTERS.length; i++) {
        if (p <= CHAPTERS[i].end + 0.0001) {
          primaryIdx = i;
          break;
        }
      }
    }

    railDots.forEach((dot, i) => dot.classList.toggle('is-current', i === primaryIdx));

    const isMobile = window.innerWidth <= 820;

    for (const s of scenes) {
      const isFrom = activeTrans && s.idx === activeTrans.from;
      const isTo = activeTrans && s.idx === activeTrans.to;
      const isPrimary = !activeTrans && s.idx === primaryIdx;

      if (isFrom || isTo || isPrimary) {
        s.el.classList.add('is-active');
        const ch = CHAPTERS[s.idx];
        const localT = clamp01((p - ch.start) / Math.max(0.001, ch.end - ch.start));
        applySceneTransforms(s, localT, smoothPointerX, smoothPointerY);

        if (isFrom) {
          s.el.style.zIndex = '10';
          s.el.style.clipPath = 'none';
        } else if (isTo) {
          const wt = clamp01((p - activeTrans.start) / (activeTrans.end - activeTrans.start));
          const seamPct = lerp(100, 0, wt);
          s.el.style.zIndex = '12';
          s.el.style.clipPath = `inset(0 0 0 ${seamPct.toFixed(3)}%)`;
        } else {
          s.el.style.zIndex = '10';
          s.el.style.clipPath = 'none';
        }

        // Overlay visibility inside calm chapter window
        let op = 0;
        if (s.idx === 0) {
          op = 1 - smoothstep(0.08, 0.128, p);
        } else if (s.idx === 5) {
          op = smoothstep(0.855, 0.885, p);
        } else {
          op = smoothstep(ch.start + 0.005, ch.start + 0.03, p) *
               (1 - smoothstep(ch.end - 0.025, ch.end - 0.004, p));
        }

        const lift = isReducedMotion ? 0 : lerp(18, 0, op);
        s.overlay.style.opacity = op.toFixed(3);
        s.overlay.classList.toggle('is-visible', op > 0.25);

        if (s.idx === 0 || s.idx === 5) {
          s.overlay.style.transform = 'none';
        } else if (s.idx === 1 || s.idx === 4) {
          s.overlay.style.transform = isMobile
            ? `translate3d(0, calc(-50% + ${lift.toFixed(1)}px), 0)`
            : `translate3d(-50%, calc(-50% + ${lift.toFixed(1)}px), 0)`;
        } else {
          s.overlay.style.transform = `translate3d(0, calc(-50% + ${lift.toFixed(1)}px), 0)`;
        }
      } else {
        s.el.classList.remove('is-active');
        s.el.style.clipPath = 'none';
        s.el.style.zIndex = '1';
        s.overlay.style.opacity = '0';
        s.overlay.classList.remove('is-visible');
      }
    }

    if (activeTrans) {
      const wt = clamp01((p - activeTrans.start) / (activeTrans.end - activeTrans.start));
      const wipeTx = lerp(58, -58, wt);
      wipeLayer.classList.add('is-active');
      wipeImg.style.transform = `translate3d(${wipeTx.toFixed(2)}%, 0, 0) scale(1.06)`;
    } else {
      wipeLayer.classList.remove('is-active');
    }
  }

  function tick() {
    if (!isScreenshot && paramP === null) {
      targetP = getScrollProgress();
      currentP = isReducedMotion ? targetP : lerp(currentP, targetP, 0.14);
      if (Math.abs(targetP - currentP) < 0.0001) currentP = targetP;
    } else {
      currentP = targetP;
    }

    if (!isReducedMotion && !coarsePointerQuery.matches && !isScreenshot) {
      smoothPointerX = lerp(smoothPointerX, pointerX, 0.08);
      smoothPointerY = lerp(smoothPointerY, pointerY, 0.08);
    } else {
      smoothPointerX = 0;
      smoothPointerY = 0;
    }

    render(currentP);
    if (!isScreenshot) requestAnimationFrame(tick);
  }

  window.addEventListener('pointermove', (e) => {
    if (coarsePointerQuery.matches || isReducedMotion) return;
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // Jump buttons & Rail
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      jumpToScene(parseInt(btn.getAttribute('data-jump'), 10));
    });
  });

  document.getElementById('btn-back-top')?.addEventListener('click', (e) => {
    e.preventDefault();
    jumpToScene(0);
  });

  // Bilingual switcher
  const langBtns = Array.from(document.querySelectorAll('[data-lang-btn]'));
  function syncLangUI() {
    const cur = htmlEl.getAttribute('data-lang') || 'zh';
    langBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-lang-btn') === cur));
  }
  langBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLang(btn.getAttribute('data-lang-btn'), true);
      syncLangUI();
    });
  });
  syncLangUI();

  // Career Timeline Dialog
  const dialogResume = document.getElementById('dialog-resume');
  document.getElementById('btn-open-resume')?.addEventListener('click', () => dialogResume?.showModal());
  dialogResume?.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => dialogResume.close());
  });
  dialogResume?.addEventListener('click', (e) => {
    if (e.target === dialogResume) dialogResume.close();
  });

  // Boot Gate (bounded timeouts ensure crawlers and slow networks never stall on the loader curtain)
  function waitForBeatZero() {
    const imgs = Array.from(scenes[0].el.querySelectorAll('img'));
    const ps = imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 1200);
      });
    });
    const fontsReady = document.fonts
      ? Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 800))])
      : Promise.resolve();
    return Promise.all([...ps, fontsReady]);
  }

  function warmDecodeOffscreen() {
    document.querySelectorAll('#frame-169 img').forEach((img) => {
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    });
  }

  waitForBeatZero().then(() => {
    if (isScreenshot) {
      document.body.classList.add('is-screenshot');
      loader.style.display = 'none';
      render(targetP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
    } else {
      render(currentP);
      loader.classList.add('is-ready');
      setTimeout(() => { loader.style.display = 'none'; }, 450);
      warmDecodeOffscreen();
      requestAnimationFrame(tick);
    }
  });
})();
