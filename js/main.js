

// ===== HEADER SCROLL, PROGRESS BAR & ACTIVE SECTION SPY =====
(function initHeader() {
  const header = document.getElementById('header');
  const progressBar = document.getElementById('header-progress-bar');
  const navLinks = Array.from(document.querySelectorAll('#nav-links a[href^="#"]'));
  const sectionIds = navLinks.map((a) => a.getAttribute('href').slice(1));

  function updateHeaderState() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 100);

    if (progressBar) {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / docH));
      const trackW = (progressBar.parentElement && progressBar.parentElement.clientWidth) || window.innerWidth || 1440;
      const cellPx = 12;
      const totalCells = Math.max(8, Math.floor(trackW / cellPx));
      const filledCells = ratio >= 0.995
        ? totalCells
        : (ratio > 0 ? Math.max(1, Math.round(ratio * totalCells)) : 0);
      progressBar.style.width = filledCells >= totalCells ? '100%' : `${filledCells * cellPx}px`;
    }

    if (navLinks.length > 0) {
      const focusY = window.scrollY + Math.min(220, window.innerHeight * 0.35);
      let activeId = sectionIds[0] || 'home';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= focusY) activeId = id;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8) {
        activeId = sectionIds[sectionIds.length - 1] || activeId;
      }
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('is-active', isMatch);
      });
    }
  }

  let headerRaf = false;
  function scheduleHeaderUpdate() {
    if (headerRaf) return;
    headerRaf = true;
    window.requestAnimationFrame(() => {
      headerRaf = false;
      updateHeaderState();
    });
  }

  window.addEventListener('scroll', scheduleHeaderUpdate, { passive: true });
  window.addEventListener('resize', scheduleHeaderUpdate, { passive: true });
  updateHeaderState();
})();

// ===== MOBILE MENU =====
(function initMenu() {
  const toggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  const menuIcon = document.getElementById('menu-icon');
  if (!toggle || !navLinks) return;

  toggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    if (menuIcon) {
      menuIcon.setAttribute('data-px', isOpen ? 'close' : 'bars');
      if (typeof window.hydratePixelIcons === 'function') window.hydratePixelIcons(toggle);
    }
  });

  // Close menu when a link is clicked
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      if (menuIcon) {
        menuIcon.setAttribute('data-px', 'bars');
        if (typeof window.hydratePixelIcons === 'function') window.hydratePixelIcons(toggle);
      }
    });
  });
})();

// ===== SMOOTH SCROLL & HERO EXPLORE INTERACTION =====
(function initSmoothScroll() {
  const exploreCue = document.getElementById('hero-explore-cue');
  const gateway = document.getElementById('world-trail-gateway');
  const aboutBanner = document.querySelector('#about .about-header');
  const aboutSheet = document.querySelector('#about .journal-sheet');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  let arrivedTimer = null;
  let traversedTimer = null;
  let scrollRafId = 0;

  function cancelSmoothGlide() {
    if (scrollRafId) {
      window.cancelAnimationFrame(scrollRafId);
      scrollRafId = 0;
    }
  }

  ['wheel', 'touchstart'].forEach(evt => {
    window.addEventListener(evt, cancelSmoothGlide, { passive: true });
  });

  function glideToElement(el, offsetTop, durationMs, onDone) {
    cancelSmoothGlide();
    const startY = window.scrollY;
    const rawTarget = el.getBoundingClientRect().top + window.scrollY - offsetTop;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const targetY = Math.min(Math.max(0, rawTarget), maxScroll);
    const delta = targetY - startY;
    if (Math.abs(delta) < 2) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    const startTime = performance.now();
    function step(now) {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo({ top: startY + delta * eased, behavior: 'instant' });
      if (t < 1) {
        scrollRafId = window.requestAnimationFrame(step);
      } else {
        scrollRafId = 0;
        if (typeof onDone === 'function') onDone();
      }
    }
    scrollRafId = window.requestAnimationFrame(step);
  }

  if (exploreCue && gateway) {
    exploreCue.addEventListener('mouseenter', () => gateway.classList.add('is-lit'));
    exploreCue.addEventListener('mouseleave', () => gateway.classList.remove('is-lit'));
    exploreCue.addEventListener('focus', () => gateway.classList.add('is-lit'));
    exploreCue.addEventListener('blur', () => gateway.classList.remove('is-lit'));
  }

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();
      if (this.id === 'hero-explore-cue') {
        const isReduced = reducedMotion && reducedMotion.matches;
        if (isReduced) {
          (aboutSheet || target).scrollIntoView({ behavior: 'auto', block: 'start' });
          return;
        }

        // 1. Trigger button press bounce + pixel sparkle burst
        this.classList.remove('is-pressed');
        void this.offsetWidth;
        this.classList.add('is-pressed');
        window.setTimeout(() => this.classList.remove('is-pressed'), 560);

        // 2. Cascade glow down the 12 cat-paw prints
        if (gateway) {
          gateway.classList.remove('is-traversed');
          void gateway.offsetWidth;
          gateway.classList.add('is-traversed');
          window.clearTimeout(traversedTimer);
          traversedTimer = window.setTimeout(() => gateway.classList.remove('is-traversed'), 1300);
        }

        // 3. After brief tactile press beat, glide cleanly across the meadow into About Me
        const scrollTarget = aboutBanner || aboutSheet || target;
        const headerOffset = window.innerWidth <= 768 ? 104 : 112;
        window.setTimeout(() => {
          glideToElement(scrollTarget, headerOffset, 820, () => {
            if (!aboutSheet) return;
            aboutSheet.classList.remove('is-arrived');
            void aboutSheet.offsetWidth;
            aboutSheet.classList.add('is-arrived');
            window.clearTimeout(arrivedTimer);
            arrivedTimer = window.setTimeout(() => aboutSheet.classList.remove('is-arrived'), 1200);
          });
        }, 140);
        return;
      }

      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})();

// ===== INTERSECTION OBSERVER ANIMATIONS =====
(function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '-80px 0px' });

  document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));

  // Stagger children observer (faster capped stagger for dense grids like Tools)
  const staggerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const items = entry.target.querySelectorAll('.stagger-item');
        const total = items.length;
        const stepMs = total > 10 ? 30 : total > 6 ? 50 : 70;
        const maxDelay = 480;
        items.forEach((item, i) => {
          setTimeout(() => item.classList.add('visible'), Math.min(i * stepMs, maxDelay));
        });
        staggerObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -30px 0px' });

  document.querySelectorAll('.stagger-children').forEach(el => staggerObserver.observe(el));
})();

function resolveSectionImage(sectionFolder, fileName) {
  const clean = String(fileName || '').trim().replace(/^\/+/, '');
  if (!clean) return '';
  if (/^(?:https?:)?\/\//i.test(clean) || clean.startsWith('data:')) return clean;
  const fullRel = clean.startsWith('img/') ? clean : `img/${sectionFolder}/${clean}`;
  return fullRel.split('/').map((seg, i) => (i === 0 ? seg : encodeURIComponent(seg))).join('/');
}

// ===== IMAGE SLIDER (vanilla) =====
// ===== SHARED 16-BIT PIXEL LIGHTBOX =====
const openHomeLightbox = (function initHomeLightbox() {
  let state = null;

  function ensureModal() {
    if (state) return state;
    const iconFn = window.getPixelIconSvg || (() => '');
    const modal = document.createElement('div');
    modal.id = 'px-lightbox';
    modal.className = 'px-lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="px-lightbox-dialog">
        <div class="px-lightbox-bar">
          <div class="px-lightbox-title-wrap">
            <div class="window-dots" aria-hidden="true">
              <span class="window-dot dot-terracotta"></span>
              <span class="window-dot dot-sunflower"></span>
              <span class="window-dot dot-sage"></span>
            </div>
            <span class="px-lightbox-title font-mono" id="px-lb-title">Preview</span>
          </div>
          <div class="px-lightbox-actions">
            <span class="px-lightbox-counter font-mono" id="px-lb-counter">1 / 1</span>
            <button type="button" class="px-lightbox-close" id="px-lb-close" aria-label="Close fullscreen view">
              <span class="px-icon" aria-hidden="true">${iconFn('close')}</span>
            </button>
          </div>
        </div>
        <div class="px-lightbox-stage">
          <button type="button" class="px-lightbox-nav prev" id="px-lb-prev" aria-label="Previous image">
            <span class="px-icon" aria-hidden="true">${iconFn('chevron-left')}</span>
          </button>
          <img id="px-lb-img" class="px-lightbox-img" src="" alt="Preview screenshot">
          <button type="button" class="px-lightbox-nav next" id="px-lb-next" aria-label="Next image">
            <span class="px-icon" aria-hidden="true">${iconFn('chevron-right')}</span>
          </button>
        </div>
        <div class="px-lightbox-foot">
          <span class="font-mono px-lightbox-hint">&larr; / &rarr; Navigate &middot; Esc Close</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    state = {
      modal,
      titleEl: modal.querySelector('#px-lb-title'),
      imgEl: modal.querySelector('#px-lb-img'),
      counterEl: modal.querySelector('#px-lb-counter'),
      prevBtn: modal.querySelector('#px-lb-prev'),
      nextBtn: modal.querySelector('#px-lb-next'),
      closeBtn: modal.querySelector('#px-lb-close'),
      slides: [],
      index: 0,
      title: 'Preview',
      onSlideChange: null,
      returnFocusEl: null
    };

    function render(idx) {
      const len = state.slides.length;
      if (len === 0) return;
      state.index = ((idx % len) + len) % len;
      state.imgEl.src = state.slides[state.index];
      state.imgEl.alt = `${state.title} (${state.index + 1} / ${len})`;
      state.counterEl.textContent = `${state.index + 1} / ${len}`;
      if (typeof state.onSlideChange === 'function') {
        state.onSlideChange(state.index);
      }
    }

    function close() {
      state.modal.classList.remove('is-open');
      state.modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (state.returnFocusEl && typeof state.returnFocusEl.focus === 'function') {
        state.returnFocusEl.focus({ preventScroll: true });
      }
    }

    state.prevBtn.addEventListener('click', () => render(state.index - 1));
    state.nextBtn.addEventListener('click', () => render(state.index + 1));
    state.closeBtn.addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if (!state.modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowLeft' && state.slides.length > 1) {
        e.preventDefault();
        render(state.index - 1);
      } else if (e.key === 'ArrowRight' && state.slides.length > 1) {
        e.preventDefault();
        render(state.index + 1);
      }
    });

    state.render = render;
    return state;
  }

  return function open({ slides, startIndex = 0, title = 'Preview', triggerEl = null, onSlideChange = null }) {
    if (!slides || slides.length === 0) return;
    const s = ensureModal();
    s.slides = slides;
    s.title = title;
    s.onSlideChange = onSlideChange;
    s.returnFocusEl = triggerEl || document.activeElement;
    s.titleEl.textContent = title;
    s.modal.setAttribute('aria-label', `${title} preview viewer`);

    const single = slides.length <= 1;
    s.prevBtn.hidden = single;
    s.nextBtn.hidden = single;

    s.render(startIndex);
    s.modal.classList.add('is-open');
    s.modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    s.closeBtn.focus({ preventScroll: true });
  };
})();

function createSlider(containerEl, images, folder = 'projects', label = '') {
  const validImages = (images || []).filter(img => img && typeof img === 'string' && img.trim() !== '');
  if (validImages.length === 0) return;
  containerEl.classList.add('experience-image-slider', 'is-zoomable');

  const resolvedUrls = validImages.map(img => resolveSectionImage(folder, img));
  const titleLabel = label || 'Gallery Preview';
  let current = 0;
  let syncActive = () => {};

  const sliderInner = document.createElement('div');
  sliderInner.className = 'slider-container';
  sliderInner.setAttribute('role', 'button');
  sliderInner.setAttribute('tabindex', '0');
  sliderInner.setAttribute('aria-label', `Zoom ${titleLabel}`);

  resolvedUrls.forEach((src, i) => {
    const image = document.createElement('img');
    image.src = src;
    image.alt = `${titleLabel} slide ${i + 1}`;
    if (i > 0) image.loading = 'lazy';
    image.decoding = 'async';
    image.className = 'slider-image' + (i === 0 ? ' active' : '');
    sliderInner.appendChild(image);
  });

  containerEl.appendChild(sliderInner);

  const zoomBtn = document.createElement('button');
  zoomBtn.type = 'button';
  zoomBtn.className = 'slider-zoom-btn';
  zoomBtn.setAttribute('aria-label', `Zoom ${titleLabel}`);
  zoomBtn.innerHTML = `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg('search') : '+'}</span>`;
  containerEl.appendChild(zoomBtn);

  function triggerZoom(e) {
    if (e) e.stopPropagation();
    openHomeLightbox({
      slides: resolvedUrls,
      startIndex: current,
      title: titleLabel,
      triggerEl: zoomBtn,
      onSlideChange: (newIdx) => syncActive(newIdx)
    });
  }

  zoomBtn.addEventListener('click', triggerZoom);
  sliderInner.addEventListener('click', triggerZoom);
  sliderInner.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerZoom(e);
    }
  });

  if (validImages.length > 1) {
    const allImages = sliderInner.querySelectorAll('.slider-image');

    const counter = document.createElement('span');
    counter.className = 'slider-counter';
    counter.setAttribute('aria-hidden', 'true');
    counter.textContent = `1 / ${allImages.length}`;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'prev-button';
    prevBtn.setAttribute('aria-label', 'Previous slide');
    prevBtn.innerHTML = `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg('chevron-left') : '&lsaquo;'}</span>`;

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'next-button';
    nextBtn.setAttribute('aria-label', 'Next slide');
    nextBtn.innerHTML = `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg('chevron-right') : '&rsaquo;'}</span>`;

    syncActive = function goTo(idx) {
      allImages[current].classList.remove('active');
      current = (idx + allImages.length) % allImages.length;
      allImages[current].classList.add('active');
      counter.textContent = `${current + 1} / ${allImages.length}`;
    };

    prevBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); syncActive(current - 1); });
    nextBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); syncActive(current + 1); });

    containerEl.appendChild(prevBtn);
    containerEl.appendChild(nextBtn);
    containerEl.appendChild(counter);
  }
}

// ===== RENDER WORK EXPERIENCE (Looping Game-Card Deck) =====
(function initWorkExperienceDeck() {
  const deck = document.getElementById('work-deck');
  if (!deck || typeof workExperiences === 'undefined' || !Array.isArray(workExperiences) || workExperiences.length === 0) {
    return;
  }

  const countPill = document.querySelector('.work-count-pill');
  if (countPill) {
    const n = workExperiences.length;
    countPill.textContent = `${String(n).padStart(2, '0')} ${n === 1 ? 'Role' : 'Roles'}`;
  }

  let currentIdx = 0;
  let touchStartX = 0;
  let touchStartY = 0;
  let ignoreSwipe = false;

  const icon = (name, cls = '') =>
    `<span class="px-icon${cls ? ' ' + cls : ''}" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg(name) : ''}</span>`;

  // Stacked game-card stage with desktop < / > arrows
  const stage = document.createElement('div');
  stage.className = 'work-deck-stage';

  const sidePrev = document.createElement('button');
  sidePrev.type = 'button';
  sidePrev.className = 'work-nav-btn is-prev';
  sidePrev.setAttribute('aria-label', 'Previous work experience');
  sidePrev.innerHTML = icon('chevron-left');

  const sideNext = document.createElement('button');
  sideNext.type = 'button';
  sideNext.className = 'work-nav-btn is-next';
  sideNext.setAttribute('aria-label', 'Next work experience');
  sideNext.innerHTML = icon('chevron-right');

  const cardSlot = document.createElement('div');
  cardSlot.className = 'work-card-slot';

  const backLayer2 = document.createElement('div');
  backLayer2.className = 'work-card-layer is-back-2';
  backLayer2.setAttribute('aria-hidden', 'true');

  const backLayer1 = document.createElement('div');
  backLayer1.className = 'work-card-layer is-back-1';
  backLayer1.setAttribute('aria-hidden', 'true');

  const cardArticle = document.createElement('article');
  cardArticle.className = 'work-card';

  cardSlot.appendChild(backLayer2);
  cardSlot.appendChild(backLayer1);
  cardSlot.appendChild(cardArticle);

  stage.appendChild(sidePrev);
  stage.appendChild(cardSlot);
  stage.appendChild(sideNext);

  // Bottom indicator strip (dots + mobile-only < / > icon buttons)
  const controls = document.createElement('div');
  controls.className = 'work-deck-controls';

  const footPrev = document.createElement('button');
  footPrev.type = 'button';
  footPrev.className = 'work-ctrl-arrow is-prev';
  footPrev.setAttribute('aria-label', 'Previous work experience');
  footPrev.innerHTML = icon('chevron-left');

  const dotsWrap = document.createElement('div');
  dotsWrap.className = 'work-deck-dots';
  const dotBtns = workExperiences.map((item, idx) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = `work-dot${idx === 0 ? ' is-active' : ''}`;
    d.setAttribute('aria-label', `View ${item.role}`);
    d.addEventListener('click', () => {
      if (idx === currentIdx) return;
      goTo(idx, idx > currentIdx ? 'next' : 'prev');
    });
    dotsWrap.appendChild(d);
    return d;
  });

  const footStatus = document.createElement('span');
  footStatus.className = 'work-foot-status font-mono';
  footStatus.textContent = `01 / ${String(workExperiences.length).padStart(2, '0')}`;

  const footCenter = document.createElement('div');
  footCenter.className = 'work-deck-center';
  footCenter.appendChild(dotsWrap);
  footCenter.appendChild(footStatus);

  const footNext = document.createElement('button');
  footNext.type = 'button';
  footNext.className = 'work-ctrl-arrow is-next';
  footNext.setAttribute('aria-label', 'Next work experience');
  footNext.innerHTML = icon('chevron-right');

  controls.appendChild(footPrev);
  controls.appendChild(footCenter);
  controls.appendChild(footNext);

  deck.appendChild(stage);
  deck.appendChild(controls);

  if (workExperiences.length <= 1) {
    [sidePrev, sideNext, footPrev, footNext].forEach(b => { b.hidden = true; });
    backLayer1.hidden = true;
    backLayer2.hidden = true;
  }

  function renderCard(item, idx, dir) {
    const totalStr = String(workExperiences.length).padStart(2, '0');
    const curStr = String(idx + 1).padStart(2, '0');
    const altClass = idx % 2 === 1 ? ' is-alt' : '';

    const tagsHtml = (item.tags || []).map((tag, tIdx) => {
      const tone = tIdx % 3 === 1 ? 'is-peach' : (tIdx % 3 === 2 ? 'is-sun' : 'is-sage');
      return `<span class="work-tag ${tone}">${tag}</span>`;
    }).join('');

    const highlightsHtml = (item.highlights || []).map(pt =>
      `<li><span class="work-bullet" aria-hidden="true">▸</span><span>${pt}</span></li>`
    ).join('');

    cardArticle.className = `work-card${altClass}`;
    cardArticle.innerHTML = `
      <div class="work-card-window">
        <div class="work-card-bar${altClass}">
          <div class="work-bar-left">
            <div class="window-dots" aria-hidden="true">
              <span class="window-dot dot-terracotta"></span>
              <span class="window-dot dot-sunflower"></span>
              <span class="window-dot dot-sage"></span>
            </div>
            <span class="work-type-pill font-mono">${item.type || 'Work'}</span>
            <span class="work-period-pill font-mono">${item.period || ''}</span>
          </div>
          <span class="work-bar-index font-mono">${curStr} / ${totalStr}</span>
        </div>
        <div class="work-card-body">
          <div class="work-card-main is-collapsed">
            <div class="work-card-meta">
              <span class="work-company-badge">${icon('building')} <strong>${item.company}</strong></span>
              ${item.location ? `<span class="work-location-text">${item.location}</span>` : ''}
            </div>
            <h3 class="work-card-role">${icon(item.icon || 'code', 'work-role-ico')}<span>${item.role}</span></h3>
            <p class="work-card-summary">${item.summary || ''}</p>
            ${highlightsHtml ? `<ul class="work-card-highlights">${highlightsHtml}</ul>` : ''}
            <button type="button" class="work-readmore-btn font-mono" aria-expanded="false">
              <span class="work-readmore-label">Read more</span>
              <span class="work-readmore-caret" aria-hidden="true">&#9662;</span>
            </button>
            ${tagsHtml ? `<div class="work-card-tags">${tagsHtml}</div>` : ''}
          </div>
          <div class="work-card-media-col">
            <div class="work-card-media"></div>
          </div>
        </div>
      </div>
    `;

    const mainCol = cardArticle.querySelector('.work-card-main');
    const readMoreBtn = cardArticle.querySelector('.work-readmore-btn');
    if (mainCol && readMoreBtn) {
      readMoreBtn.addEventListener('click', () => {
        const nowCollapsed = mainCol.classList.toggle('is-collapsed');
        const expanded = !nowCollapsed;
        readMoreBtn.setAttribute('aria-expanded', String(expanded));
        const labelEl = readMoreBtn.querySelector('.work-readmore-label');
        const caretEl = readMoreBtn.querySelector('.work-readmore-caret');
        if (labelEl) labelEl.textContent = expanded ? 'Show less' : 'Read more';
        if (caretEl) caretEl.textContent = expanded ? '\u25B4' : '\u25BE';
      });
    }

    const mediaBox = cardArticle.querySelector('.work-card-media');
    if (mediaBox) {
      const validImgs = (item.images || []).filter(img => img && typeof img === 'string' && img.trim() !== '');
      if (validImgs.length > 0) {
        createSlider(mediaBox, validImgs, 'work-experience', `${item.role} — ${item.company}`);
      } else {
        mediaBox.innerHTML = `
          <div class="image-placeholder">
            <span class="px-icon" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg('camera') : ''}</span>
            <span>Work Photo Soon</span>
          </div>
        `;
      }
    }

    if (dir === 'next' || dir === 'prev') {
      void cardArticle.offsetWidth;
      cardArticle.classList.add(dir === 'next' ? 'is-slide-next' : 'is-slide-prev');
    }

    footStatus.textContent = `${curStr} / ${totalStr}`;
    dotBtns.forEach((d, i) => d.classList.toggle('is-active', i === idx));
  }

  function goTo(targetIdx, dir) {
    const len = workExperiences.length;
    if (len <= 1) return;
    currentIdx = ((targetIdx % len) + len) % len;
    renderCard(workExperiences[currentIdx], currentIdx, dir);
  }

  sidePrev.addEventListener('click', () => goTo(currentIdx - 1, 'prev'));
  sideNext.addEventListener('click', () => goTo(currentIdx + 1, 'next'));
  footPrev.addEventListener('click', () => goTo(currentIdx - 1, 'prev'));
  footNext.addEventListener('click', () => goTo(currentIdx + 1, 'next'));

  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(currentIdx + 1, 'next');
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(currentIdx - 1, 'prev');
    }
  });

  cardSlot.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    ignoreSwipe = Boolean(e.target.closest('.prev-button, .next-button, button, a'));
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  cardSlot.addEventListener('touchend', (e) => {
    if (ignoreSwipe || !e.changedTouches || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      goTo(currentIdx + (dx < 0 ? 1 : -1), dx < 0 ? 'next' : 'prev');
    }
  }, { passive: true });

  renderCard(workExperiences[0], 0, null);
})();

// ===== RENDER PROJECTS (1-ROW HORIZONTAL CAROUSEL) =====
(function renderProjects() {
  const grid = document.getElementById('projects-grid');
  const pagination = document.getElementById('projects-pagination');
  const sidePrev = document.getElementById('projects-side-prev');
  const sideNext = document.getElementById('projects-side-next');
  const carousel = document.getElementById('projects-carousel') || document.getElementById('projects');
  if (!grid) return;

  const icon = (name) => (window.getPixelIconSvg ? window.getPixelIconSvg(name) : '');
  const totalProjects = projectsList.length;

  // Update builds count badge automatically as new projects are added
  const countEl = document.querySelector('.projects-count-pill, .projects-vignette-count');
  if (countEl) {
    countEl.textContent = `${String(totalProjects).padStart(2, '0')} Builds`;
  }

  function getPageSize() {
    if (window.innerWidth <= 768) return 1;
    if (window.innerWidth <= 1023) return 2;
    return 3;
  }

  let pageSize = getPageSize();
  let currentPage = 0;
  let isTransitioning = false;
  let transitionTimer = null;
  let cleanupTimer = null;
  let hasShownCards = false;
  let lockedRowHeight = 0;

  function getTotalPages(size = pageSize) {
    return Math.max(1, Math.ceil(totalProjects / size));
  }

  if (sidePrev) {
    sidePrev.innerHTML = icon('chevron-left');
    sidePrev.addEventListener('click', () => goToPage(currentPage - 1, 'prev'));
  }
  if (sideNext) {
    sideNext.innerHTML = icon('chevron-right');
    sideNext.addEventListener('click', () => goToPage(currentPage + 1, 'next'));
  }

  function buildProjectCard(project, globalIdx, staggerIdx, direction) {
    const card = document.createElement('article');
    if (direction === 'next' || direction === 'prev') {
      card.className = `project-card visible is-enter-${direction}`;
      card.style.setProperty('--pg-i', String(staggerIdx));
    } else if (hasShownCards) {
      card.className = 'project-card visible';
    } else {
      card.className = 'project-card stagger-item';
    }
    if (globalIdx % 2 === 1) {
      card.classList.add('is-alt');
    }

    // Pixel window frame (Stitch aesthetic)
    const windowFrame = document.createElement('div');
    windowFrame.className = 'project-window-frame';

    const windowBox = document.createElement('div');
    windowBox.className = 'project-window';

    const windowBar = document.createElement('div');
    windowBar.className = 'project-window-bar';
    windowBar.innerHTML = `
      <div class="window-dots" aria-hidden="true">
        <span class="window-dot dot-terracotta"></span>
        <span class="window-dot dot-sunflower"></span>
        <span class="window-dot dot-sage"></span>
      </div>
      <span class="window-title font-mono">${project.id}.app</span>
      <span class="window-index font-mono">${String(globalIdx + 1).padStart(2, '0')}</span>
    `;

    // Image / Slider area
    const imageDiv = document.createElement('div');
    imageDiv.className = 'project-image';

    const validSliderImages = (project.sliderImages || []).filter(img => img && typeof img === 'string' && img.trim() !== '');

    if (validSliderImages.length > 0) {
      createSlider(imageDiv, validSliderImages, 'projects', project.title);
    } else if (project.mainImage && project.mainImage.trim() !== '') {
      createSlider(imageDiv, [project.mainImage], 'projects', project.title);
    } else {
      // Graceful placeholder when screenshots are not yet added
      const placeholder = document.createElement('div');
      placeholder.className = 'image-placeholder';
      placeholder.innerHTML = `
        <span class="px-icon" aria-hidden="true">${icon('grid')}</span>
        <span>Screenshots Coming Soon</span>
      `;
      imageDiv.appendChild(placeholder);
    }

    windowBox.appendChild(windowBar);
    windowBox.appendChild(imageDiv);
    windowFrame.appendChild(windowBox);

    // Content
    const contentDiv = document.createElement('div');
    contentDiv.className = 'project-content';
    const tagsHtml = (project.tags || []).slice(0, 2).map((tag, idx) =>
      `<span class="project-tag ${idx === 0 ? 'is-primary' : 'is-secondary'}">${tag}</span>`
    ).join('');
    const liveShortcutHtml = (project.liveDemo && project.liveDemo.trim() !== '')
      ? `<a href="${project.liveDemo}" target="_blank" rel="noreferrer" class="project-live-pill" aria-label="Open ${project.title} live demo">Live <span aria-hidden="true">↗</span></a>`
      : '';
    contentDiv.innerHTML = `
      <h3>${project.title}</h3>
      ${tagsHtml ? `<div class="project-tags">${tagsHtml}</div>` : ''}
      <p>${project.shortDesc}</p>
      <div class="project-card-footer">
        <div class="project-footer-actions">
          <a href="project-detail.html?id=${project.id}" onclick="sessionStorage.setItem('selectedProjectId', '${project.id}')" class="project-link">Look Details →</a>
          ${liveShortcutHtml}
        </div>
      </div>
    `;

    card.appendChild(windowFrame);
    card.appendChild(contentDiv);
    return card;
  }

  let prevBtn = null;
  let nextBtn = null;
  let dotsWrap = null;
  let statusEl = null;
  let dotBtns = [];

  function syncPaginationUi(direction) {
    const totalPages = getTotalPages();
    const singlePage = totalPages <= 1;

    if (sidePrev) sidePrev.hidden = singlePage;
    if (sideNext) sideNext.hidden = singlePage;

    if (!pagination) return;
    if (singlePage) {
      pagination.hidden = true;
      return;
    }
    pagination.hidden = false;

    if (!dotsWrap) {
      pagination.innerHTML = '';

      prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'projects-page-btn projects-page-prev';
      prevBtn.setAttribute('aria-label', 'Previous projects slide');
      prevBtn.innerHTML = icon('chevron-left');
      prevBtn.addEventListener('click', () => goToPage(currentPage - 1, 'prev'));

      const center = document.createElement('div');
      center.className = 'projects-page-center';

      dotsWrap = document.createElement('div');
      dotsWrap.className = 'projects-page-dots';
      dotsWrap.setAttribute('aria-label', 'Project carousel slides');

      statusEl = document.createElement('span');
      statusEl.className = 'projects-page-status font-mono';
      statusEl.setAttribute('aria-live', 'polite');

      center.appendChild(dotsWrap);
      center.appendChild(statusEl);

      nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'projects-page-btn projects-page-next';
      nextBtn.setAttribute('aria-label', 'Next projects slide');
      nextBtn.innerHTML = icon('chevron-right');
      nextBtn.addEventListener('click', () => goToPage(currentPage + 1, 'next'));

      pagination.appendChild(prevBtn);
      pagination.appendChild(center);
      pagination.appendChild(nextBtn);
    }

    if (dotBtns.length !== totalPages) {
      dotsWrap.innerHTML = '';
      dotBtns = [];
      for (let p = 0; p < totalPages; p++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'projects-page-dot';
        dot.setAttribute('aria-label', `Projects slide ${p + 1} of ${totalPages}`);
        dot.addEventListener('click', () => {
          if (p === currentPage) return;
          goToPage(p, p > currentPage ? 'next' : 'prev');
        });
        dotsWrap.appendChild(dot);
        dotBtns.push(dot);
      }
    }

    dotBtns.forEach((dot, p) => {
      const active = p === currentPage;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-current', active ? 'page' : 'false');
    });

    const curStr = String(currentPage + 1).padStart(2, '0');
    const totalStr = String(totalPages).padStart(2, '0');
    statusEl.textContent = `${curStr} / ${totalStr}`;

    if (direction === 'next' || direction === 'prev') {
      statusEl.classList.remove('is-pop');
      void statusEl.offsetWidth;
      statusEl.classList.add('is-pop');
    }
  }

  function updateLockedHeight(renderedRealCount) {
    if (window.innerWidth <= 768) {
      grid.style.minHeight = '';
      grid.style.removeProperty('--slot-row-h');
      lockedRowHeight = 0;
      return;
    }

    if (renderedRealCount >= pageSize) {
      grid.style.minHeight = '';
      const measured = Math.ceil(grid.getBoundingClientRect().height);
      if (measured > 0) {
        lockedRowHeight = measured;
        grid.style.minHeight = `${measured}px`;
      }
      const firstCard = grid.querySelector('.project-card');
      if (firstCard) {
        const cardH = Math.ceil(firstCard.getBoundingClientRect().height);
        if (cardH > 0) {
          grid.style.setProperty('--slot-row-h', `${cardH}px`);
        }
      }
    } else if (lockedRowHeight > 0) {
      grid.style.minHeight = `${lockedRowHeight}px`;
    }
  }

  function renderPage(targetPage, direction) {
    const totalPages = getTotalPages();
    currentPage = ((targetPage % totalPages) + totalPages) % totalPages;

    const startIdx = currentPage * pageSize;
    const endIdx = Math.min(startIdx + pageSize, totalProjects);
    const pageProjects = projectsList.slice(startIdx, endIdx);

    if (grid.querySelector('.project-card.visible')) {
      hasShownCards = true;
    }

    clearTimeout(cleanupTimer);
    grid.classList.remove('is-leaving-next', 'is-leaving-prev');

    if (direction === 'next' || direction === 'prev') {
      hasShownCards = true;
    }

    const totalInRow = window.innerWidth > 768 ? pageSize : pageProjects.length;
    const staggerFor = (idx) => (direction === 'prev' ? Math.max(0, totalInRow - 1 - idx) : idx);

    grid.innerHTML = '';
    pageProjects.forEach((project, localIdx) => {
      const card = buildProjectCard(project, startIdx + localIdx, staggerFor(localIdx), direction);
      grid.appendChild(card);
    });

    if (window.innerWidth > 768 && totalPages > 1 && pageProjects.length < pageSize) {
      const emptySlots = pageSize - pageProjects.length;
      for (let s = 0; s < emptySlots; s++) {
        const slotNum = endIdx + s + 1;
        const localIdx = pageProjects.length + s;
        const ghost = document.createElement('div');
        ghost.className = 'project-slot-ghost';
        if (direction === 'next' || direction === 'prev') {
          ghost.classList.add(`is-enter-${direction}`);
          ghost.style.setProperty('--pg-i', String(staggerFor(localIdx)));
        }
        ghost.setAttribute('aria-hidden', 'true');
        ghost.innerHTML = `
          <span class="slot-ghost-index font-mono">${String(slotNum).padStart(2, '0')}</span>
          <span class="slot-ghost-icon">${icon('sprout')}</span>
          <span class="slot-ghost-label font-mono">Empty Slot</span>
        `;
        grid.appendChild(ghost);
      }
    }

    if (direction === 'next' || direction === 'prev') {
      const clearMs = 120 + (totalInRow * 45) + 340;
      cleanupTimer = window.setTimeout(() => {
        grid.querySelectorAll('.project-card, .project-slot-ghost').forEach(c => {
          c.classList.remove('is-enter-next', 'is-enter-prev');
          c.style.removeProperty('--pg-i');
        });
      }, clearMs);
    }

    syncPaginationUi(direction);
    updateLockedHeight(pageProjects.length);
  }

  function goToPage(targetPage, dir) {
    const totalPages = getTotalPages();
    if (totalPages <= 1) return;

    const normalized = ((targetPage % totalPages) + totalPages) % totalPages;
    if (normalized === currentPage && !isTransitioning) return;

    hasShownCards = true;
    clearTimeout(transitionTimer);

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isTransitioning) {
      isTransitioning = false;
      renderPage(normalized, prefersReduced ? 'jump' : dir);
      return;
    }

    isTransitioning = true;
    if (window.innerWidth > 768) {
      const realCards = grid.querySelectorAll('.project-card').length;
      const curH = Math.ceil(grid.getBoundingClientRect().height);
      if (realCards >= pageSize && curH > 0) {
        lockedRowHeight = curH;
      }
      if (lockedRowHeight > 0) {
        grid.style.minHeight = `${lockedRowHeight}px`;
      }
      const firstCard = grid.querySelector('.project-card');
      if (firstCard) {
        const cardH = Math.ceil(firstCard.getBoundingClientRect().height);
        if (cardH > 0) {
          grid.style.setProperty('--slot-row-h', `${cardH}px`);
        }
      }
    }

    grid.classList.remove('is-leaving-next', 'is-leaving-prev');
    void grid.offsetWidth;
    grid.classList.add(dir === 'prev' ? 'is-leaving-prev' : 'is-leaving-next');

    transitionTimer = window.setTimeout(() => {
      isTransitioning = false;
      renderPage(normalized, dir);
    }, 150);
  }

  if (carousel) {
    carousel.addEventListener('keydown', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage(currentPage + 1, 'next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage(currentPage - 1, 'prev');
      }
    });
  }

  let touchStartX = 0;
  let touchStartY = 0;
  let ignoreSwipe = false;

  grid.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    ignoreSwipe = Boolean(e.target.closest('.prev-button, .next-button, button, a'));
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  grid.addEventListener('touchend', (e) => {
    if (ignoreSwipe || !e.changedTouches || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      goToPage(currentPage + (dx < 0 ? 1 : -1), dx < 0 ? 'next' : 'prev');
    }
  }, { passive: true });

  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      const nextSize = getPageSize();
      if (nextSize !== pageSize) {
        const anchorIdx = currentPage * pageSize;
        pageSize = nextSize;
        lockedRowHeight = 0;
        renderPage(Math.floor(anchorIdx / pageSize), 'jump');
      } else {
        lockedRowHeight = 0;
        updateLockedHeight(grid.querySelectorAll('.project-card').length);
      }
    });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      const realCards = grid.querySelectorAll('.project-card').length;
      if (realCards >= pageSize) {
        updateLockedHeight(realCards);
      }
    });
  }

  renderPage(0, null);
})();

// ===== RENDER EXPERIENCE =====
(function renderExperience() {
  const list = document.getElementById('experience-list');
  if (!list) return;

  experiences.forEach((exp, i) => {
    const item = document.createElement('div');
    item.className = 'experience-item animate-on-scroll';
    item.style.transitionDelay = `${i * 0.1}s`;
    item.style.setProperty('--exp-row', String(i + 1));

    const nodeIcon = document.createElement('span');
    nodeIcon.className = 'exp-node-icon';
    nodeIcon.setAttribute('aria-hidden', 'true');
    if (window.getPixelIconSvg) {
      nodeIcon.innerHTML = window.getPixelIconSvg(exp.icon);
    }

    const branch = document.createElement('span');
    branch.className = 'exp-branch';
    branch.setAttribute('aria-hidden', 'true');

    const contentDiv = document.createElement('div');
    contentDiv.className = 'experience-content';

    // Info
    const infoDiv = document.createElement('div');
    infoDiv.className = 'experience-info';
    const expIconHtml = window.getPixelIconSvg ? `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg(exp.icon)}</span>` : '';
    infoDiv.innerHTML = `
      <div class="experience-date">${exp.date}</div>
      <h3 class="experience-title">${expIconHtml} ${exp.title}</h3>
      <div class="experience-company">${exp.company}</div>
      <p>${exp.description}</p>
    `;

    // Slider
    const sliderDiv = document.createElement('div');
    createSlider(sliderDiv, exp.images, 'experience', exp.title);

    contentDiv.appendChild(infoDiv);
    contentDiv.appendChild(sliderDiv);
    item.appendChild(nodeIcon);
    item.appendChild(branch);
    item.appendChild(contentDiv);
    list.appendChild(item);
  });

  // Re-observe experience items for scroll animation
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '-60px 0px' });

  list.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
})();

// ===== HOVER / TAP PROFILE PORTRAIT (#about) =====
(function initProfileHoverTap() {
  const card = document.getElementById('about-profile-card');
  if (!card) return;
  const toggleAlt = () => {
    card.classList.toggle('is-alt');
  };
  card.addEventListener('click', toggleAlt);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleAlt();
    }
  });
})();

// ===== EMAIL CARD + ONE-CLICK CLIPBOARD TOAST =====
(function initEmail() {
  const emailCard = document.getElementById('email-card');
  if (!emailCard) return;

  const email = 'adhenaufalpp@gmail.com';
  const linkLabel = emailCard.querySelector('.contact-card-link');
  const defaultLabel = linkLabel?.dataset.defaultLabel || linkLabel?.textContent || 'Copy Email →';
  let copiedTimer = null;

  function copyWithFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (_) {
      // Ignore if environment blocks synthetic selection copy
    }
  }

  emailCard.addEventListener('click', (e) => {
    e.preventDefault();
    copyWithFallback(email);

    if (typeof window.__showStardewToast === 'function') {
      window.__showStardewToast('Email copied to clipboard! ★');
    } else {
      const toast = document.getElementById('stardew-toast');
      if (toast) {
        toast.textContent = 'Email copied to clipboard! ★';
        toast.classList.add('is-shown');
      }
    }

    emailCard.classList.add('is-copied');
    if (linkLabel) linkLabel.textContent = 'Copied! ✓';
    clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => {
      emailCard.classList.remove('is-copied');
      if (linkLabel) linkLabel.textContent = defaultLabel;
    }, 2200);
  });
})();

// ===== FOOTER YEAR =====
(function setYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
})();
