// ===== SHARED UI HELPERS (Sliders, 16-bit Lightbox, Project Cards) =====
(function initPortfolioSharedUI() {
  'use strict';

  function resolveSectionImage(sectionFolder, fileName) {
    const clean = String(fileName || '').trim().replace(/^\/+/, '');
    if (!clean) return '';
    if (/^(?:https?:)?\/\//i.test(clean) || clean.startsWith('data:')) return clean;
    const fullRel = clean.startsWith('img/') ? clean : `img/${sectionFolder}/${clean}`;
    return fullRel.split('/').map((seg, i) => (i === 0 ? seg : encodeURIComponent(seg))).join('/');
  }

  const openPixelLightbox = (function createLightboxController() {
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
      openPixelLightbox({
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

  function createProjectCard(project, options = {}) {
    const {
      globalIdx = 0,
      staggerIdx = 0,
      direction = null,
      hasShownCards = true,
      returnUrl = 'index.html#projects'
    } = options;

    const icon = (name) => (window.getPixelIconSvg ? window.getPixelIconSvg(name) : '');
    const card = document.createElement('article');

    if (direction === 'next' || direction === 'prev' || direction === 'all') {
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

    const imageDiv = document.createElement('div');
    imageDiv.className = 'project-image';

    const validSliderImages = (project.sliderImages || []).filter(img => img && typeof img === 'string' && img.trim() !== '');
    if (validSliderImages.length > 0) {
      createSlider(imageDiv, validSliderImages, 'projects', project.title);
    } else if (project.mainImage && project.mainImage.trim() !== '') {
      createSlider(imageDiv, [project.mainImage], 'projects', project.title);
    } else {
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
          <a href="project-detail.html?id=${project.id}" class="project-link">Look Details →</a>
          ${liveShortcutHtml}
        </div>
      </div>
    `;

    const detailLink = contentDiv.querySelector('.project-link');
    if (detailLink) {
      detailLink.addEventListener('click', () => {
        try {
          sessionStorage.setItem('selectedProjectId', project.id);
          sessionStorage.setItem('projectsReturnUrl', returnUrl);
        } catch (_) {}
      });
    }

    card.appendChild(windowFrame);
    card.appendChild(contentDiv);
    return card;
  }

  window.resolveSectionImage = resolveSectionImage;
  window.openPixelLightbox = openPixelLightbox;
  window.createSlider = createSlider;
  window.createProjectCard = createProjectCard;
})();
