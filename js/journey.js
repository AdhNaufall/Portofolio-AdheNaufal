// ===== WAYFINDER PATH & ULTRA-LIGHT PURE-CSS 16-BIT FALLING LEAVES ENGINE =====
// 1. Drives Wayfinder milestone visibility (data-passed) & compact World Explorer HUD.
// 2. Spawns 22 lightweight pure-CSS GPU-animated 16-bit leaf sprites once at load
//    (zero requestAnimationFrame loops, zero canvas redraws, zero scroll-linked leaf motion).

(function initWayfinderJourney() {
  'use strict';

  const hero = document.querySelector('#home');
  const world = document.querySelector('.countryside-world');
  if (!world) return;

  const rail = document.querySelector('.journey-rail');
  const marker = document.querySelector('.journey-marker');
  const finishGate = document.getElementById('journey-finish');
  const mobBand = document.querySelector('.journey-mobile-band');
  const mobCat = document.querySelector('.journey-mob-cat');
  const mobCatBubble = document.getElementById('mob-cat-bubble');
  const mobLandmarks = Array.from(document.querySelectorAll('.mob-lm'));
  const hudZonePill = document.getElementById('hud-zone-pill');
  const hudZoneLabel = hudZonePill ? hudZonePill.querySelector('.hud-zone-label') : null;
  const catBubble = document.getElementById('cat-speech-bubble');

  let catSpeakTimer = 0;
  let mobBubbleTimer = 0;
  let zoneGreetTimer = 0;
  let zoneSwapTimer = 0;
  let hasCelebratedFinish = false;
  let lastSyncedZone = '';
  let lastGreetedZone = '';
  let hasDoneInitialZoneSync = false;
  let lastBuiltRailHeight = 0;

  const ROADSIDE_VILLAGE_ITEMS = [
    { src: 'img/journey/roadside-cottage-terra.svg', kind: 'cottage-terra', smoke: true },
    { src: 'img/journey/roadside-orchard-pond.svg', kind: 'orchard-pond' },
    { src: 'img/journey/roadside-windmill.svg', kind: 'windmill' },
    { src: 'img/journey/roadside-cottage-blue.svg', kind: 'cottage-blue', smoke: true },
    { src: 'img/journey/roadside-greenhouse.svg', kind: 'greenhouse' },
    { src: 'img/journey/roadside-tulip-farm.svg', kind: 'tulip-farm' },
  ];

  function ensureRoadsideVillage() {
    if (!rail) return [];
    let layer = document.getElementById('roadside-village-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'roadside-village-layer';
      layer.className = 'roadside-village-layer';
      layer.setAttribute('aria-hidden', 'true');
      rail.insertBefore(layer, rail.firstChild);
    }

    const railH = rail.clientHeight || 0;
    if (railH < 320) return [];
    if (layer.children.length > 0 && Math.abs(railH - lastBuiltRailHeight) < 80) {
      return Array.from(layer.children);
    }

    lastBuiltRailHeight = railH;
    layer.innerHTML = '';
    const startY = 240;
    const endY = Math.max(startY, railH - 220);
    const stepY = 1400;
    const frag = document.createDocumentFragment();
    let idx = 0;

    for (let y = startY; y <= endY; y += stepY) {
      const spec = ROADSIDE_VILLAGE_ITEMS[idx % ROADSIDE_VILLAGE_ITEMS.length];
      const item = document.createElement('div');
      const side = idx % 2 === 0 ? 'is-left' : 'is-right';
      const staggerX = ((idx % 3) - 1) * 3;
      item.className = `roadside-landmark ${side}`;
      item.setAttribute('data-kind', spec.kind);
      item.setAttribute('data-passed', 'false');
      item.style.top = `${Math.round(y)}px`;
      if (staggerX !== 0) {
        item.style.marginTop = `${staggerX * 4}px`;
      }

      if (spec.smoke) {
        const puff = document.createElement('span');
        puff.className = 'roadside-smoke';
        item.appendChild(puff);
      }

      const img = document.createElement('img');
      img.src = spec.src;
      img.width = 60;
      img.height = 54;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      item.appendChild(img);

      frag.appendChild(item);
      idx += 1;
    }

    layer.appendChild(frag);
    return Array.from(layer.children);
  }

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

  const HOME_SECTION_IDS = ['about', 'work-experience', 'skills', 'projects', 'experience', 'contact'];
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
      const villageItems = ensureRoadsideVillage();
      for (const v of villageItems) {
        const vRect = v.getBoundingClientRect();
        const vPassed = isAtEnd || vRect.top <= markerTop + 42;
        v.setAttribute('data-passed', vPassed ? 'true' : 'false');
      }
      syncFinishCelebration(isAtEnd);
      syncActiveZoneUI(isAtEnd);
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
    syncActiveZoneUI(isAtEndMob);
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
  const ZONE_LABELS = {
    hero: 'Zone \u00b7 Village Cafe',
    about: 'Zone \u00b7 About Me',
    'work-experience': 'Zone \u00b7 Work Quests',
    skills: 'Zone \u00b7 Skills Chest',
    projects: 'Zone \u00b7 Projects',
    experience: 'Zone \u00b7 Field Journal',
    contact: 'Zone \u00b7 Post Office',
    detail: 'Zone \u00b7 Project Build',
  };
  const ZONE_ARRIVE_QUOTES = {
    about: 'About Me! Tip: Tap Photo!',
    'work-experience': 'Work Quests! Use \u2190 \u2192!',
    skills: 'Checking Tools Chest!',
    projects: '09 Quests Ahead!',
    experience: 'Reading Field Journal!',
    contact: "Let's Connect! \u2665",
  };
  const ZONE_QUOTES = {
    hero: ['Meow! \u2665', 'Ready to Explore!', 'Scroll Down to Begin!'],
    about: ['Meow! \u2665', 'Reading About Me!', 'Tip: Hover Portrait!'],
    'work-experience': ['Meow! \u2665', '02 Work Quests!', 'Use \u2190 \u2192 or Swipe!'],
    skills: ['Meow! \u2665', 'Checking Tools Chest!', 'Tip: Hover Any Tool!'],
    projects: ['Meow! \u2665', '09 Quests Ahead!', 'Purr... Crafty Builds!'],
    experience: ['Meow! \u2665', 'Reading Field Journal!', '06 Quests Logged!'],
    contact: ["Quest Complete! Let's talk?", 'Yeayy, Finish! \u2605', 'Meow! \u2665 Drop a Note!'],
    detail: ['Inspecting Build!', 'Meow! \u2665 Nice Details!', 'Check Main Features!'],
  };

  function getActiveZone() {
    if (document.getElementById('project-detail-container')) return 'detail';
    if (document.getElementById('projects-archive-page')) return 'projects';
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

  function showZoneGreeting(zone) {
    if (!catBubble) return;
    if ((window.innerWidth || 0) < 1200) return;
    if (hasCelebratedFinish || catBubble.classList.contains('is-celebrating')) return;
    const msg = ZONE_ARRIVE_QUOTES[zone];
    if (!msg) return;
    lastGreetedZone = zone;
    catBubble.textContent = msg;
    catBubble.classList.add('is-speaking');
    window.clearTimeout(catSpeakTimer);
    catSpeakTimer = window.setTimeout(() => {
      catBubble.classList.remove('is-speaking');
    }, 2200);
  }

  function syncActiveZoneUI(isAtEnd) {
    const zone = isAtEnd ? 'contact' : getActiveZone();
    if (hudZonePill && hudZoneLabel) {
      hudZonePill.setAttribute('data-zone', zone);
      hudZoneLabel.textContent = ZONE_LABELS[zone] || ZONE_LABELS.about;
    }
    if (zone === lastSyncedZone) return;
    const prevZone = lastSyncedZone;
    lastSyncedZone = zone;

    if (hudZonePill && prevZone) {
      hudZonePill.classList.remove('is-changing');
      void hudZonePill.offsetWidth;
      hudZonePill.classList.add('is-changing');
      window.clearTimeout(zoneSwapTimer);
      zoneSwapTimer = window.setTimeout(() => hudZonePill.classList.remove('is-changing'), 340);
    }

    if (!hasDoneInitialZoneSync) {
      hasDoneInitialZoneSync = true;
      lastGreetedZone = zone;
      return;
    }

    window.clearTimeout(zoneGreetTimer);
    if (zone === 'hero' || zone === 'detail' || isAtEnd) return;
    zoneGreetTimer = window.setTimeout(() => {
      if (getActiveZone() === zone && zone !== lastGreetedZone) {
        showZoneGreeting(zone);
      }
    }, 240);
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
  const footerEl = document.querySelector('footer.footer');
  const topBtn = document.getElementById('scroll-top-btn');
  const breezeBtn = document.getElementById('breeze-toggle-btn');

  function syncHudVisibility() {
    if (!hud) return;
    const nearFooter = footerEl
      ? footerEl.getBoundingClientRect().top <= window.innerHeight - 24
      : false;
    if (!hero) {
      hud.classList.toggle('is-visible', !nearFooter);
      return;
    }
    const rect = hero.getBoundingClientRect();
    const pastHero = window.scrollY > 140 && rect.bottom <= window.innerHeight * 0.72;
    hud.classList.toggle('is-visible', pastHero && !nearFooter);
  }

  window.addEventListener('scroll', syncHudVisibility, { passive: true });
  window.addEventListener('resize', syncHudVisibility, { passive: true });
  syncHudVisibility();

  if (topBtn) {
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Mount lightweight pure-CSS 16-bit overworld clouds behind falling leaves (0 JS RAF cost)
  let wrap = document.getElementById('stardew-breeze-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'stardew-breeze-wrap';
    wrap.className = 'stardew-breeze-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    world.insertBefore(wrap, world.firstChild);
  }

  let cloudsLayer = document.getElementById('overworld-clouds-layer');
  if (!cloudsLayer) {
    cloudsLayer = document.createElement('div');
    cloudsLayer.id = 'overworld-clouds-layer';
    cloudsLayer.className = 'overworld-clouds-layer';
    cloudsLayer.setAttribute('aria-hidden', 'true');
    world.insertBefore(cloudsLayer, wrap);
  }

  // Distant 16-bit pixel clouds drifting slowly across the sky behind cards
  const CLOUD_SPECS = [
    // [kind, topPct, widthPx, durationSec, delaySec, opacity, staticLeftVw]
    ['a',  8, 176,  96, -18, 0.80, 76],
    ['b', 24, 136,  82, -52, 0.72, 14],
    ['c', 39, 102, 114, -78, 0.64, 84],
    ['a', 55, 164, 104, -40, 0.74, 70],
    ['b', 71, 128,  88, -12, 0.68, 20],
    ['c', 85,  96, 122, -92, 0.60, 80],
  ];

  if (cloudsLayer.children.length === 0) {
    const cloudFrag = document.createDocumentFragment();
    for (let i = 0; i < CLOUD_SPECS.length; i++) {
      const [kind, top, width, dur, delay, opacity, staticVw] = CLOUD_SPECS[i];
      const cloud = document.createElement('span');
      cloud.className = i >= 3
        ? `overworld-cloud overworld-cloud-${kind} is-desktop-only`
        : `overworld-cloud overworld-cloud-${kind}`;
      cloud.style.top = `${top}%`;
      cloud.style.setProperty('--cloud-w', `${width}px`);
      cloud.style.setProperty('--cloud-dur', `${dur}s`);
      cloud.style.setProperty('--cloud-delay', `${delay}s`);
      cloud.style.setProperty('--cloud-op', String(opacity));
      cloud.style.setProperty('--cloud-static-x', `${staticVw}vw`);
      cloudFrag.appendChild(cloud);
    }
    cloudsLayer.appendChild(cloudFrag);
  }

  // 2 calm distant pixel birds gliding across the cloud plane
  const BIRD_SPECS = [
    // [topPct, widthPx, glideDurSec, delaySec, flapSec, opacity, desktopOnly]
    [15, 24, 54, -14, 0.86, 0.62, false],
    [47, 19, 68, -42, 0.94, 0.50, true],
  ];

  if (!cloudsLayer.querySelector('.sky-bird')) {
    const birdFrag = document.createDocumentFragment();
    for (let i = 0; i < BIRD_SPECS.length; i++) {
      const [top, width, dur, delay, flap, opacity, desktopOnly] = BIRD_SPECS[i];
      const bird = document.createElement('span');
      bird.className = desktopOnly ? 'sky-bird is-desktop-only' : 'sky-bird';
      bird.style.top = `${top}%`;
      bird.style.setProperty('--bird-w', `${width}px`);
      bird.style.setProperty('--bird-dur', `${dur}s`);
      bird.style.setProperty('--bird-delay', `${delay}s`);
      bird.style.setProperty('--flap-dur', `${flap}s`);
      bird.style.setProperty('--bird-op', String(opacity));

      const wing = document.createElement('span');
      wing.className = 'sky-bird-inner';
      bird.appendChild(wing);
      birdFrag.appendChild(bird);
    }
    cloudsLayer.appendChild(birdFrag);
  }

  // Unified left-to-right diagonal spring breeze matching drifting overworld clouds
  const LEAF_SPECS = [
    // [startLeftPct, sizePx, durationSec, delaySec, windVw, swaySec, kind, desktopOnly]
    [-4,  18, 22.0,  -3.5, 28, 4.8, 'dandelion',   false],
    [66,  17, 20.5, -11.0, 24, 4.4, 'dandelion',   false],
    [14,  15, 18.5,  -7.2, 26, 3.9, 'petal-peach', false],
    [74,  15, 19.5, -14.8, 22, 4.1, 'petal-gold',  false],
    [2,   16, 17.8,  -5.4, 24, 4.2, 'sage',        false],
    // Desktop-only additions for balanced wide-screen depth
    [42,  19, 24.5, -16.2, 30, 5.1, 'dandelion',   true],
    [80,  16, 21.8,  -8.6, 20, 4.6, 'dandelion',   true],
    [52,  14, 19.2,  -1.8, 26, 3.8, 'petal-peach', true],
    [70,  17, 18.4, -12.4, 22, 4.0, 'sage',        true],
  ];

  if (wrap.children.length === 0) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < LEAF_SPECS.length; i++) {
      const [left, size, dur, delay, windVw, sway, kind, desktopOnly] = LEAF_SPECS[i];
      const leaf = document.createElement('span');
      leaf.className = desktopOnly
        ? `breeze-leaf breeze-leaf-${kind} is-desktop-only`
        : `breeze-leaf breeze-leaf-${kind}`;
      leaf.style.left = `${left}%`;
      leaf.style.setProperty('--leaf-w', `${size}px`);
      leaf.style.setProperty('--fall-dur', `${dur}s`);
      leaf.style.setProperty('--fall-delay', `${delay}s`);
      leaf.style.setProperty('--wind-x', `${windVw}vw`);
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
      breezeBtn.setAttribute('title', leavesActive ? '16-bit Sky & Leaves: Active' : '16-bit Sky & Leaves: Paused');
    }
  }

  if (breezeBtn) {
    breezeBtn.addEventListener('click', () => {
      leavesActive = !leavesActive;
      syncBreezeBtnUI();
      showToast(leavesActive ? '16-bit Sky & Leaves: Active' : '16-bit Sky & Leaves: Paused');
    });
  }
  syncBreezeBtnUI();

  window.__stardewBreeze = {
    engine: 'pure-css-gpu',
    desktopCount: LEAF_SPECS.length,
    cloudCount: CLOUD_SPECS.length,
    birdCount: BIRD_SPECS.length,
    mobileCount: LEAF_SPECS.filter(item => !item[7]).length,
    scrollCoupled: false,
    active: () => leavesActive,
  };

  window.__gardenReport = {
    mode: 'stardew-lightweight-css-breeze',
    scatteredBackgroundClusters: 0,
  };
})();
