// ===== WAYFINDER PATH & ULTRA-LIGHT PURE-CSS 16-BIT FALLING LEAVES ENGINE =====
// 1. Drives Wayfinder milestone visibility (data-passed) & compact World Explorer HUD.
// 2. Spawns 22 lightweight pure-CSS GPU-animated 16-bit leaf sprites once at load
//    (zero requestAnimationFrame loops, zero canvas redraws, zero scroll-linked leaf motion).

(function initWayfinderJourney() {
  'use strict';

  const hero = document.querySelector('#home');
  const world = document.querySelector('.countryside-world');
  if (!world) return;

  const marker = document.querySelector('.journey-marker');
  const finishGate = document.getElementById('journey-finish');
  const mobBand = document.querySelector('.journey-mobile-band');
  const mobCat = document.querySelector('.journey-mob-cat');
  const mobCatBubble = document.getElementById('mob-cat-bubble');
  const mobLandmarks = Array.from(document.querySelectorAll('.mob-lm'));
  const catBubble = document.getElementById('cat-speech-bubble');

  let catSpeakTimer = 0;
  let mobBubbleTimer = 0;
  let hasCelebratedFinish = false;

  function syncFinishCelebration(isAtBottom) {
    if (finishGate) finishGate.classList.toggle('is-finished', isAtBottom);
    if (marker) marker.classList.toggle('is-finished', isAtBottom);
    if (mobBand) mobBand.classList.toggle('is-finished', isAtBottom);

    if (isAtBottom && !hasCelebratedFinish) {
      hasCelebratedFinish = true;
      if (catBubble) {
        catBubble.textContent = 'Yeayy, Finish! \u2605';
        catBubble.classList.add('is-speaking', 'is-celebrating');
        window.clearTimeout(catSpeakTimer);
        catSpeakTimer = window.setTimeout(() => {
          catBubble.classList.remove('is-speaking', 'is-celebrating');
        }, 3800);
      }
      if (mobCatBubble) {
        mobCatBubble.textContent = 'Yeayy, Finish! \u2605';
        mobCatBubble.classList.add('is-speaking');
        window.clearTimeout(mobBubbleTimer);
        mobBubbleTimer = window.setTimeout(() => {
          mobCatBubble.classList.remove('is-speaking');
        }, 3800);
      }
    } else if (!isAtBottom) {
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      const docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
      if (window.scrollY + vh < docH - 90) {
        hasCelebratedFinish = false;
        if (catBubble && catBubble.classList.contains('is-celebrating')) {
          catBubble.classList.remove('is-speaking', 'is-celebrating');
        }
        if (mobCatBubble) mobCatBubble.classList.remove('is-speaking');
      }
    }
  }

  const HOME_SECTION_IDS = ['about', 'skills', 'projects', 'experience', 'contact'];
  const DETAIL_SELECTORS = [
    '.project-header',
    '.project-gallery, .gallery-placeholder',
    '.project-content',
    '.feature-list',
    '.project-navigation',
  ];

  function resolveTargets() {
    const homeSecs = HOME_SECTION_IDS
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (homeSecs.length > 0) return homeSecs;

    const detailRoot = document.getElementById('project-detail-container');
    if (!detailRoot) return [];
    return DETAIL_SELECTORS
      .map((sel) => detailRoot.querySelector(sel))
      .filter(Boolean);
  }

  let rafPending = false;
  let isScrolling = false;
  let stepTimer = 0;

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function computeMobMetrics() {
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
    const maxScroll = Math.max(1, docH - vh);

    const heroRect = hero ? hero.getBoundingClientRect() : null;
    const heroBottomDoc = heroRect ? heroRect.bottom + window.scrollY : 0;
    const heroExited = heroRect ? heroRect.bottom <= 64 : true;
    const startY = heroRect ? Math.max(0, Math.round(heroBottomDoc - 64)) : 0;
    const span = Math.max(1, maxScroll - startY);
    return { vw, vh, heroExited, startY, span };
  }

  function update() {
    rafPending = false;
    const sections = resolveTargets();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1440;
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    const stepOn = isScrolling && (Math.floor(window.scrollY / 56) % 2 === 1);

    if (vw >= 1200) {
      const markerTop = marker ? marker.getBoundingClientRect().top : vh * 0.38;
      const docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
      const isAtEnd = window.scrollY + vh >= docH - 20;
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        const passed = isAtEnd || rect.top + 64 <= markerTop + 12;
        sec.setAttribute('data-passed', passed ? 'true' : 'false');
      }
      const expItems = document.querySelectorAll('.experience-item');
      for (const item of expItems) {
        const rect = item.getBoundingClientRect();
        const lit = isAtEnd || rect.top <= markerTop + 120;
        item.setAttribute('data-lit', lit ? 'true' : 'false');
      }
      syncFinishCelebration(isAtEnd);
      if (marker) marker.classList.toggle('is-stepping', stepOn);
      if (mobCat) mobCat.classList.remove('is-stepping');
      if (mobBand) mobBand.classList.remove('is-visible');
      return;
    }

    if (marker) marker.classList.remove('is-stepping');
    if (mobCat) mobCat.classList.toggle('is-stepping', stepOn);

    const m = computeMobMetrics();
    if (mobBand) {
      mobBand.classList.toggle('is-visible', m.heroExited);
    }

    const progress = clamp((window.scrollY - m.startY) / m.span, 0, 1);
    const padPx = Math.max(20, Math.min(44, Math.round(m.vw * 0.055)));
    const trackW = Math.max(40, m.vw - padPx * 2);

    if (mobCat) {
      const catX = padPx + progress * trackW;
      mobCat.style.left = catX.toFixed(1) + 'px';
    }

    for (let i = 0; i < mobLandmarks.length; i++) {
      const lm = mobLandmarks[i];
      const secId = lm.getAttribute('data-section');
      const sec = (secId && document.getElementById(secId)) || sections[i] || null;
      let frac = i / Math.max(1, mobLandmarks.length - 1);
      if (sec) {
        const secTopDoc = sec.getBoundingClientRect().top + window.scrollY;
        if (i === 0) frac = 0;
        else if (i === mobLandmarks.length - 1) frac = 0.87;
        else frac = clamp((secTopDoc - 88 - m.startY) / m.span, 0.08, 0.80);
      }
      const lmX = padPx + frac * trackW;
      lm.style.left = lmX.toFixed(1) + 'px';
      const passed = progress >= frac - 0.005;
      lm.setAttribute('data-passed', passed ? 'true' : 'false');
      if (sec) sec.setAttribute('data-passed', passed ? 'true' : 'false');
    }

    const docHMob = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
    const isAtEndMob = window.scrollY + vh >= docHMob - 20;
    const expItemsMob = document.querySelectorAll('.experience-item');
    for (const item of expItemsMob) {
      const rect = item.getBoundingClientRect();
      const lit = isAtEndMob || rect.top <= vh * 0.65;
      item.setAttribute('data-lit', lit ? 'true' : 'false');
    }
    syncFinishCelebration(isAtEndMob);
  }

  function schedule() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(update);
  }

  function onScroll() {
    isScrolling = true;
    window.clearTimeout(stepTimer);
    stepTimer = window.setTimeout(() => {
      isScrolling = false;
      if (marker) marker.classList.remove('is-stepping');
      if (mobCat) mobCat.classList.remove('is-stepping');
    }, 180);
    schedule();
  }

  let catClickStep = 0;
  let catPetCount = 0;
  let lastZone = '';
  const ZONE_QUOTES = {
    hero: ['Meow! \u2665', 'Ready to Explore!', 'Scroll Down to Begin!'],
    about: ['Meow! \u2665', 'Reading About Me!', 'Tip: Hover Portrait!'],
    skills: ['Meow! \u2665', 'Checking Tools Chest!', 'Tip: Hover Any Tool!'],
    projects: ['Meow! \u2665', '08 Quests Ahead!', 'Purr... Crafty Builds!'],
    experience: ['Meow! \u2665', 'Reading Field Journal!', '06 Quests Logged!'],
    contact: ["Quest Complete! Let's talk?", 'Yeayy, Finish! \u2605', 'Meow! \u2665 Drop a Note!'],
    detail: ['Inspecting Build!', 'Meow! \u2665 Nice Details!', 'Check Main Features!'],
  };

  function getActiveZone() {
    if (document.getElementById('project-detail-container')) return 'detail';
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    const docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
    if (window.scrollY + vh >= docH - 120) return 'contact';
    if (hero && window.scrollY < Math.max(180, hero.offsetHeight * 0.42)) return 'hero';
    let activeId = 'about';
    for (const id of HOME_SECTION_IDS) {
      const el = document.getElementById(id);
      if (!el) continue;
      const top = el.getBoundingClientRect().top;
      if (top <= vh * 0.55) activeId = id;
    }
    return activeId;
  }

  function speakCat() {
    if (!catBubble) return;
    const zone = getActiveZone();
    if (zone !== lastZone) {
      catClickStep = 0;
      catPetCount = 0;
      lastZone = zone;
    }
    catPetCount += 1;
    if (catPetCount === 3 || (catPetCount > 3 && catPetCount % 5 === 0)) {
      catBubble.textContent = 'Purrr \u2665 Happy Cat!';
      if (typeof window.__showStardewToast === 'function') {
        window.__showStardewToast('\u2665 Cat Petted! +1 Cozy Energy');
      }
    } else {
      const lines = ZONE_QUOTES[zone] || ZONE_QUOTES.about;
      catBubble.textContent = lines[catClickStep % lines.length];
      catClickStep += 1;
    }
    catBubble.classList.remove('is-celebrating');
    catBubble.classList.add('is-speaking');
    window.clearTimeout(catSpeakTimer);
    catSpeakTimer = window.setTimeout(() => {
      catBubble.classList.remove('is-speaking');
    }, 2600);
  }

  if (marker && catBubble) {
    marker.addEventListener('click', speakCat);
    marker.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        speakCat();
      }
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule);
  update();
})();

// ===== LIGHTWEIGHT PURE-CSS 16-BIT FALLING LEAVES & EXPLORER HUD =====
(function initStardewBreezeAndHud() {
  'use strict';

  const root = document.documentElement;
  const params = new URLSearchParams(window.location.search);

  if (params.has('novines')) root.classList.add('gp-no-vines');
  if (params.has('noleaves')) root.classList.add('gp-no-leaves');

  const world = document.querySelector('.countryside-world');
  if (!world) return;

  // Clean up any legacy heavy DOM/canvas layers
  const oldAmbient = world.querySelector('.gp-ambient');
  if (oldAmbient) oldAmbient.remove();
  const oldAtmos = world.querySelector('.gp-atmos');
  if (oldAtmos) oldAtmos.remove();

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('stardew-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-shown');
    }, 2200);
  }
  window.__showStardewToast = showToast;

  // World HUD visibility & Top button
  const hud = document.getElementById('stardew-world-hud');
  const hero = document.querySelector('#home');
  const topBtn = document.getElementById('scroll-top-btn');
  const breezeBtn = document.getElementById('breeze-toggle-btn');

  function syncHudVisibility() {
    if (!hud) return;
    if (!hero) {
      hud.classList.add('is-visible');
      return;
    }
    const rect = hero.getBoundingClientRect();
    const pastHero = window.scrollY > 140 && rect.bottom <= window.innerHeight * 0.72;
    hud.classList.toggle('is-visible', pastHero);
  }

  window.addEventListener('scroll', syncHudVisibility, { passive: true });
  window.addEventListener('resize', syncHudVisibility, { passive: true });
  syncHudVisibility();

  if (topBtn) {
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Mount lightweight pure-CSS falling 16-bit leaf sprites (0 JS RAF cost, 0 scroll coupling)
  let wrap = document.getElementById('stardew-breeze-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'stardew-breeze-wrap';
    wrap.className = 'stardew-breeze-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    world.insertBefore(wrap, world.firstChild);
  }

  // Calm 7-leaf desktop / 4-leaf mobile falling leaf breeze along side margins (keeps text unobstructed)
  const LEAF_SPECS = [
    // [leftPct, sizePx, durationSec, delaySec, driftXpx, swaySec, kind]
    [4,  16, 17.5, -2.0,  16, 4.0, 'sage'],
    [9,  15, 20.5, -10.5,-14, 4.4, 'gold'],
    [90, 16, 18.5, -6.2,  15, 4.1, 'sage'],
    [95, 15, 21.5, -13.8,-14, 4.6, 'autumn'],
    // Desktop-only (nth-child(n+5) hidden below 1024px)
    [6,  18, 19.0, -7.4, -15, 4.2, 'autumn'],
    [12, 15, 22.5, -14.2, 14, 4.7, 'sage'],
    [93, 18, 16.8, -4.5, -16, 3.9, 'gold'],
  ];

  if (wrap.children.length === 0) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < LEAF_SPECS.length; i++) {
      const [left, size, dur, delay, drift, sway, kind] = LEAF_SPECS[i];
      const leaf = document.createElement('span');
      leaf.className = `breeze-leaf breeze-leaf-${kind}`;
      leaf.style.left = `${left}%`;
      leaf.style.setProperty('--leaf-w', `${size}px`);
      leaf.style.setProperty('--fall-dur', `${dur}s`);
      leaf.style.setProperty('--fall-delay', `${delay}s`);
      leaf.style.setProperty('--drift-x', `${drift}px`);
      leaf.style.setProperty('--sway-dur', `${sway}s`);

      const inner = document.createElement('span');
      inner.className = 'breeze-leaf-inner';
      leaf.appendChild(inner);
      frag.appendChild(leaf);
    }
    wrap.appendChild(frag);
  }

  let leavesActive = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function syncBreezeBtnUI() {
    root.classList.toggle('gp-leaves-paused', !leavesActive);
    if (breezeBtn) {
      breezeBtn.setAttribute('aria-pressed', leavesActive ? 'true' : 'false');
      breezeBtn.setAttribute('title', leavesActive ? '16-bit Falling Leaves: Active' : '16-bit Falling Leaves: Paused');
    }
  }

  if (breezeBtn) {
    breezeBtn.addEventListener('click', () => {
      leavesActive = !leavesActive;
      syncBreezeBtnUI();
      showToast(leavesActive ? '16-bit Leaves: Active' : '16-bit Leaves: Paused');
    });
  }
  syncBreezeBtnUI();

  window.__stardewBreeze = {
    engine: 'pure-css-gpu',
    desktopCount: LEAF_SPECS.length,
    mobileCount: 12,
    scrollCoupled: false,
    active: () => leavesActive,
  };

  window.__gardenReport = {
    mode: 'stardew-lightweight-css-breeze',
    scatteredBackgroundClusters: 0,
  };
})();
