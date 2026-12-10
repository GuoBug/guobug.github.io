(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const isScreenshot = params.get('screenshot') === '1';
  const paramP = params.has('p') ? Math.max(0, Math.min(1, parseFloat(params.get('p')) || 0)) : null;
  const paramLang = params.get('lang');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
  let isReducedMotion = params.get('reducedMotion') === '1' || reducedMotionQuery.matches;

  const htmlEl = document.documentElement;
  if (paramLang === 'en' || paramLang === 'zh') {
    htmlEl.setAttribute('data-lang', paramLang);
    htmlEl.setAttribute('lang', paramLang === 'en' ? 'en' : 'zh-CN');
  }

  const loader = document.getElementById('stage-loader');
  const topHeader = document.getElementById('top-header');
  const coverTitle = document.getElementById('cover-title');
  const wipeLayer = document.getElementById('wipe-layer');
  const wipeImg = document.getElementById('wipe-img');

  const scenes = [0, 1, 2, 3, 4].map((idx) => {
    const el = document.getElementById(`scene-${idx + 1}`);
    return {
      idx,
      el,
      zScene: el.querySelector('.z-scene'),
      zMid: el.querySelector('.z-mid'),
      zNear: el.querySelector('.z-near'),
      copy: document.getElementById(`copy-s${idx + 1}`),
    };
  });

  // Scene timeline: 5 chapters + 4 crisp one-way lateral pier wipes
  const CHAPTERS = [
    { start: 0.00, end: 0.14 },
    { start: 0.20, end: 0.36 },
    { start: 0.42, end: 0.58 },
    { start: 0.64, end: 0.80 },
    { start: 0.86, end: 1.00 },
  ];

  const TRANSITIONS = [
    { from: 0, to: 1, start: 0.14, end: 0.20 },
    { from: 1, to: 2, start: 0.36, end: 0.42 },
    { from: 2, to: 3, start: 0.58, end: 0.64 },
    { from: 3, to: 4, start: 0.80, end: 0.86 },
  ];

  // Per-scene asymmetric outward edge-tucking (keeps foreground cutouts grounded & out of copy pockets)
  const SCENE_TUCK = [
    // S1: Cover monolith centered at bottom, near-aperture slightly widened outward
    { midX: 0, midY: 6, midScale: 1.02, nearX: 0, nearY: 0, nearScale: 1.14 },
    // S2: Console tucked slightly down-right
    { midX: 5, midY: 9, midScale: 1.0, nearX: 5, nearY: -2, nearScale: 1.06 },
    // S3: Bollard tucked down-left so upper-right copy pocket is completely open
    { midX: -5, midY: 14, midScale: 0.96, nearX: -5, nearY: -2, nearScale: 1.06 },
    // S4: Parapet tucked down-right so centered upper copy pocket is completely open
    { midX: 6, midY: 16, midScale: 0.94, nearX: 0, nearY: 0, nearScale: 1.16 },
    // S5: Pier tucked down-right so left 60% finale copy stays completely clear
    { midX: 7, midY: 16, midScale: 0.94, nearX: 6, nearY: -2, nearScale: 1.06 },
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

  function applySceneTransforms(sceneObj, localT, px, py) {
    const t = isReducedMotion ? 0.5 : localT;
    const cfg = SCENE_TUCK[sceneObj.idx];
    const pMult = isReducedMotion ? 0 : 1;

    // z-scene: slow architectural drift within overscan
    const bgScale = lerp(1.04, 1.11, t);
    const bgTx = lerp(1.2, -1.2, t) + px * -0.9 * pMult;
    const bgTy = lerp(0.8, -1.0, t) + py * -0.6 * pMult;
    sceneObj.zScene.style.transform = `translate3d(${bgTx.toFixed(2)}%, ${bgTy.toFixed(2)}%, 0) scale(${bgScale.toFixed(4)})`;

    // z-mid: 1.8x faster depth drift + asymmetric outward tuck
    const midScale = cfg.midScale * lerp(1.0, 1.08, t);
    const midTx = cfg.midX + lerp(2.2, -2.4, t) + px * 1.4 * pMult;
    const midTy = cfg.midY + lerp(2.8, -1.2, t) + py * 1.0 * pMult;
    sceneObj.zMid.style.transform = `translate3d(${midTx.toFixed(2)}%, ${midTy.toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;

    // z-near: 2.8x faster outer framing + opposing pointer parallax
    const nearScale = cfg.nearScale * lerp(1.0, 1.14, t);
    const nearTx = cfg.nearX + lerp(3.4, -3.6, t) + px * 2.8 * pMult;
    const nearTy = cfg.nearY + lerp(2.0, -2.2, t) + py * 1.8 * pMult;
    sceneObj.zNear.style.transform = `translate3d(${nearTx.toFixed(2)}%, ${nearTy.toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;

    // Monumental Z-sandwiched Cover Title on Scene 1
    if (sceneObj.idx === 0 && coverTitle) {
      const titleFade = 1 - smoothstep(0.03, 0.125, currentP);
      const titleTy = isReducedMotion ? 0 : lerp(0, -14, smoothstep(0, 0.14, currentP));
      const titleScale = isReducedMotion ? 1 : lerp(1, 1.08, smoothstep(0, 0.14, currentP));
      coverTitle.style.opacity = titleFade.toFixed(3);
      coverTitle.style.transform = `translate3d(${(px * 0.4 * pMult).toFixed(2)}%, ${titleTy.toFixed(2)}%, 0) scale(${titleScale.toFixed(4)})`;
    }
  }

  function render(p) {
    // 1. Minimal corner header: strictly hidden & inert at p = 0, revealed once scrolled
    const showHeader = p >= 0.035;
    topHeader.classList.toggle('is-visible', showHeader);
    if (showHeader) {
      topHeader.removeAttribute('inert');
    } else {
      topHeader.setAttribute('inert', '');
    }

    // 2. Determine active scene(s) and whether we are inside a one-way wipe transition
    let activeTrans = null;
    for (const tr of TRANSITIONS) {
      if (p >= tr.start && p <= tr.end) {
        activeTrans = tr;
        break;
      }
    }

    let primaryIdx = 4;
    if (activeTrans) {
      primaryIdx = activeTrans.from;
    } else {
      for (let i = 0; i < CHAPTERS.length; i++) {
        if (p <= CHAPTERS[i].end + 0.0001) {
          primaryIdx = i;
          break;
        }
      }
    }

    // 3. Cull all inactive scenes cleanly (<= 2 scenes active during wipe, 1 during rest)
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
          // Reveal incoming scene strictly behind the solid opaque center of wipe-vertical
          const wt = clamp01((p - activeTrans.start) / (activeTrans.end - activeTrans.start));
          const seamPct = lerp(100, 0, wt);
          s.el.style.zIndex = '12';
          s.el.style.clipPath = `inset(0 0 0 ${seamPct.toFixed(3)}%)`;
        } else {
          s.el.style.zIndex = '10';
          s.el.style.clipPath = 'none';
        }

        // Copy visibility strictly inside each chapter's calm rest window
        let copyOpacity = 0;
        if (s.idx === 0) {
          copyOpacity = smoothstep(0.015, 0.045, p) * (1 - smoothstep(0.11, 0.138, p));
        } else if (s.idx === 4) {
          copyOpacity = smoothstep(0.865, 0.895, p);
        } else {
          copyOpacity = smoothstep(ch.start + 0.008, ch.start + 0.035, p) *
                        (1 - smoothstep(ch.end - 0.03, ch.end - 0.004, p));
        }

        const copyLift = isReducedMotion ? 0 : lerp(14, 0, copyOpacity);
        s.copy.style.opacity = copyOpacity.toFixed(3);
        s.copy.classList.toggle('is-visible', copyOpacity > 0.25);
        if (s.idx === 0 || s.idx === 3) {
          s.copy.style.transform = `translate3d(-50%, ${copyLift.toFixed(1)}px, 0)`;
        } else {
          s.copy.style.transform = `translate3d(0, ${copyLift.toFixed(1)}px, 0)`;
        }
      } else {
        s.el.classList.remove('is-active');
        s.el.style.clipPath = 'none';
        s.el.style.zIndex = '1';
        s.copy.style.opacity = '0';
        s.copy.classList.remove('is-visible');
      }
    }

    // 4. One-way physical pier wipe (Right -> Left)
    if (activeTrans) {
      const wt = clamp01((p - activeTrans.start) / (activeTrans.end - activeTrans.start));
      // Solid pier center sits at 50% of image width; sweeping tx from +50% to -50% aligns center spine with 100% -> 0%
      const wipeTx = lerp(58, -58, wt);
      wipeLayer.classList.add('is-active');
      wipeImg.style.transform = `translate3d(${wipeTx.toFixed(2)}%, 0, 0) scale(1.06)`;
    } else {
      wipeLayer.classList.remove('is-active');
    }
  }

  // Smooth RAF loop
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
    if (!isScreenshot) {
      requestAnimationFrame(tick);
    }
  }

  window.addEventListener('pointermove', (e) => {
    if (coarsePointerQuery.matches || isReducedMotion) return;
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // Interactive Controls & Native Dialogs
  const dialogDirectory = document.getElementById('dialog-directory');
  const dialogContact = document.getElementById('dialog-contact');

  document.getElementById('btn-back-top')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: isReducedMotion ? 'auto' : 'smooth' });
  });

  const btnLang = document.getElementById('btn-lang-toggle');
  function syncLangBtn() {
    const cur = htmlEl.getAttribute('data-lang') || 'zh';
    if (btnLang) btnLang.textContent = cur === 'zh' ? 'EN' : '中文';
  }
  syncLangBtn();

  btnLang?.addEventListener('click', () => {
    const next = htmlEl.getAttribute('data-lang') === 'zh' ? 'en' : 'zh';
    htmlEl.setAttribute('data-lang', next);
    htmlEl.setAttribute('lang', next === 'en' ? 'en' : 'zh-CN');
    syncLangBtn();
  });

  document.getElementById('btn-open-directory')?.addEventListener('click', () => dialogDirectory?.showModal());
  document.getElementById('btn-open-contact')?.addEventListener('click', () => dialogContact?.showModal());

  document.querySelectorAll('[data-open-modal="directory"]').forEach((btn) => {
    btn.addEventListener('click', () => dialogDirectory?.showModal());
  });

  [dialogDirectory, dialogContact].forEach((dlg) => {
    if (!dlg) return;
    dlg.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => dlg.close());
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  // QA Text Box Collector for automated Playwright WCAG contrast audit
  function collectQaTextBoxes() {
    const boxes = [];
    const candidates = document.querySelectorAll(
      '.monumental-title, .cover-tagline, .beat-headline, .beat-body, .cta-btn, .brand-wordmark, .corner-btn'
    );
    for (const el of candidates) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const parentCopy = el.closest('.scene-copy, .cover-title-layer, .corner-header');
      if (parentCopy) {
        const ps = getComputedStyle(parentCopy);
        if (parseFloat(ps.opacity) < 0.2 || ps.visibility === 'hidden') continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) continue;
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;

      boxes.push({
        label: el.className.split(' ')[0] || el.tagName.toLowerCase(),
        color: style.color,
        fontSize: parseFloat(style.fontSize) || 16,
        fontWeight: style.fontWeight,
        x0: Math.max(0, Math.round(rect.left)),
        y0: Math.max(0, Math.round(rect.top)),
        x1: Math.min(window.innerWidth, Math.round(rect.right)),
        y1: Math.min(window.innerHeight, Math.round(rect.bottom)),
      });
    }
    window.__QA_TEXT_BOXES__ = boxes;
  }

  // Boot Gate: strictly Beat-0 images + fonts, then asynchronously warm-decode remaining layers
  function waitForBeatZero() {
    const beat0Imgs = Array.from(scenes[0].el.querySelectorAll('img'));
    const imgPromises = beat0Imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 4000);
      });
    });

    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    return Promise.all([...imgPromises, fontsReady]);
  }

  function warmDecodeOffscreen() {
    const allImgs = Array.from(document.querySelectorAll('#frame-169 img'));
    allImgs.forEach((img) => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }

  waitForBeatZero().then(() => {
    if (isScreenshot) {
      loader.style.display = 'none';
      render(targetP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          collectQaTextBoxes();
          document.body.id = 'screenshot-ready';
        });
      });
    } else {
      render(currentP);
      loader.classList.add('is-ready');
      setTimeout(() => { loader.style.display = 'none'; }, 500);
      warmDecodeOffscreen();
      requestAnimationFrame(tick);
    }
  });
})();
