// ===== HEADER SCROLL & PROGRESS BAR =====
(function initHeader() {
  const header = document.getElementById('header');
  const progressBar = document.getElementById('header-progress-bar');

  function updateHeader() {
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
  }

  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader, { passive: true });
  updateHeader();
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

// ===== FOOTER YEAR =====
(function setYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
})();

// ===== PROJECT DETAIL RENDER =====
(function renderProjectDetail() {
  const container = document.getElementById('project-detail-container');
  if (!container) return;

  // Get project id from URL: project-detail.html?id=sinefolis or /project-detail/sinefolis
  const params = new URLSearchParams(window.location.search);
  let id = params.get('id');

  // Fallback 1: check URL pathname if query param is not available (e.g. /project-detail/sinefolis)
  if (!id) {
    const segments = window.location.pathname.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1];
    if (lastSegment && lastSegment !== 'project-detail' && lastSegment !== 'project-detail.html') {
      id = lastSegment;
    }
  }

  // Fallback 2: check sessionStorage if cleanUrls or local server stripped the query string
  if (!id) {
    id = sessionStorage.getItem('selectedProjectId');
  }

  // Fallback 3: default to first project if navigated directly with no ID
  if (!id && typeof projectsList !== 'undefined' && projectsList.length > 0) {
    id = projectsList[0].id;
  }

  const project = projectsData[id];

  if (!project) {
    container.innerHTML = `
      <div style="text-align:center; padding: 8rem 2rem;">
        <h2 style="color:var(--text-dark)">Project not found</h2>
        <a href="index.html" class="btn-primary" style="margin-top:1.5rem; display:inline-block;">Back to Home</a>
      </div>
    `;
    return;
  }

  // Ensure current ID is stored in sessionStorage
  if (id) {
    sessionStorage.setItem('selectedProjectId', id);
  }

  // Update page title and dynamic document meta tags
  const pageTitle = `${project.detailTitle} – Adhe Naufal Portfolio`;
  document.title = pageTitle;
  const pageDesc = project.shortDesc || project.overview || '';
  const setMeta = (selector, value) => {
    if (!value) return;
    const tag = document.querySelector(selector);
    if (tag) tag.setAttribute('content', value);
  };
  setMeta('meta[name="description"]', pageDesc);
  setMeta('meta[property="og:title"]', pageTitle);
  setMeta('meta[property="og:description"]', pageDesc);
  setMeta('meta[name="twitter:title"]', pageTitle);
  setMeta('meta[name="twitter:description"]', pageDesc);

  // Build Prev / Next Navigation Buttons
  const prevIco = window.getPixelIconSvg ? `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg('arrow-left')}</span>` : '';
  const nextIco = window.getPixelIconSvg ? `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg('arrow-right')}</span>` : '';
  const prevBtn = project.prev
    ? `<a href="project-detail.html?id=${project.prev}" onclick="sessionStorage.setItem('selectedProjectId', '${project.prev}')" class="nav-button prev">${prevIco} Previous Project</a>`
    : `<span></span>`;

  const nextBtn = project.next
    ? `<a href="project-detail.html?id=${project.next}" onclick="sessionStorage.setItem('selectedProjectId', '${project.next}')" class="nav-button next">Next Project ${nextIco}</a>`
    : `<span></span>`;

  const hasLiveDemo = Boolean(project.liveDemo && project.liveDemo.trim() !== '');
  const liveDemoBtn = hasLiveDemo
    ? `<a href="${project.liveDemo}" target="_blank" rel="noreferrer" class="btn-primary live-demo-btn">Live Demo <span aria-hidden="true">↗</span></a>`
    : '';

  const topBar = document.getElementById('detail-top-bar');
  if (topBar) {
    const backLink = topBar.querySelector('.back-to-projects');
    if (backLink) {
      let returnUrl = '';
      try { returnUrl = sessionStorage.getItem('projectsReturnUrl') || ''; } catch (_) {}
      if (returnUrl === 'projects.html') {
        backLink.href = 'projects.html';
        const spanLabel = backLink.querySelector('span:last-child');
        if (spanLabel) spanLabel.textContent = 'Back to All Projects';
      }
    }
    if (hasLiveDemo) {
      const topLiveLink = document.createElement('a');
      topLiveLink.href = project.liveDemo;
      topLiveLink.target = '_blank';
      topLiveLink.rel = 'noreferrer';
      topLiveLink.className = 'detail-top-live';
      topLiveLink.innerHTML = '<span>Live Demo</span><span aria-hidden="true">↗</span>';
      topBar.appendChild(topLiveLink);
    }
  }

  const featuresHtml = (project.features || []).map(f => {
    const fIco = window.getPixelIconSvg ? `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg(f.icon || 'check')}</span>` : '';
    return `
    <li>
      ${fIco}
      <div>
        <h3>${f.title}</h3>
        <p>${f.desc}</p>
      </div>
    </li>
  `;
  }).join('');

  function resolveProjectImage(fileName) {
    const clean = String(fileName || '').trim().replace(/^\/+/, '');
    if (!clean) return '';
    if (/^(?:https?:)?\/\//i.test(clean) || clean.startsWith('data:')) return clean;
    const fullRel = clean.startsWith('img/') ? clean : `img/projects/${clean}`;
    return fullRel.split('/').map((seg, i) => (i === 0 ? seg : encodeURIComponent(seg))).join('/');
  }

  // Build Gallery
  const validThumbnails = (project.thumbnails || []).filter(t => t && typeof t === 'string' && t.trim() !== '');
  const hasMainImage = project.mainImage && typeof project.mainImage === 'string' && project.mainImage.trim() !== '';

  let galleryHtml = '';
  if (hasMainImage) {
    const thumbsHtml = validThumbnails.map((thumb, i) => `
      <img src="${resolveProjectImage(thumb)}" alt="${project.detailTitle} ${i + 1}" data-src="${resolveProjectImage(thumb)}" data-file="${thumb}" loading="lazy" decoding="async">
    `).join('');
    const thumbsContainerHtml = validThumbnails.length > 0
      ? `<div class="gallery-thumbnails" id="gallery-thumbs">${thumbsHtml}</div>`
      : '';

    const matchIdx = validThumbnails.findIndex((t) => t === project.mainImage);
    const galleryCounterHtml = validThumbnails.length > 0
      ? `<span class="gallery-counter" id="gallery-counter">${matchIdx >= 0 ? `${matchIdx + 1} / ${validThumbnails.length}` : `${validThumbnails.length} Screens`}</span>`
      : '';
    const zoomIco = window.getPixelIconSvg ? `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg('search')}</span>` : '';

    galleryHtml = `
      <div class="project-gallery">
        <div class="gallery-main" id="gallery-main-trigger" role="button" tabindex="0" aria-label="Open ${project.detailTitle} screenshot in fullscreen viewer">
          <img id="main-gallery-img" src="${resolveProjectImage(project.mainImage)}" data-file="${project.mainImage}" alt="${project.detailTitle}" class="main-image" decoding="async">
          <span class="gallery-zoom-hint" aria-hidden="true">${zoomIco}<span>Zoom</span></span>
          ${galleryCounterHtml}
        </div>
        ${thumbsContainerHtml}
      </div>
    `;
  } else {
    const phIco = window.getPixelIconSvg ? `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg('grid')}</span>` : '';
    galleryHtml = `
      <div class="gallery-placeholder">
        ${phIco}
        <h3>Screenshots & Gallery</h3>
        <p>Project screenshots and interface previews will be added here soon.</p>
      </div>
    `;
  }

  // Assemble standardized full HTML (Matches Cisco Network Simulation layout)
  container.innerHTML = `
    <div class="project-header">
      <h1>${project.detailTitle}</h1>
      <p class="project-subtitle">${project.subtitle}</p>
      <div class="detail-header-garland" aria-hidden="true"></div>
    </div>

    ${galleryHtml}

    <div class="project-content">
      <section class="project-section">
        <h2>Project Overview</h2>
        <p>${project.overview}</p>
        ${liveDemoBtn}
      </section>

      <section class="project-section">
        <h2>Main Features</h2>
        <ul class="feature-list">
          ${featuresHtml}
        </ul>
      </section>
    </div>

    <div class="project-navigation">
      ${prevBtn}
      ${nextBtn}
    </div>
  `;

  // Gallery thumbnail click & 16-bit Lightbox viewer
  const mainImg = document.getElementById('main-gallery-img');
  const galleryTrigger = document.getElementById('gallery-main-trigger');
  const thumbsContainer = document.getElementById('gallery-thumbs');
  const galleryCounter = document.getElementById('gallery-counter');

  if (thumbsContainer && mainImg) {
    const thumbImgs = thumbsContainer.querySelectorAll('img');
    const matchIdx = validThumbnails.findIndex((t) => t === project.mainImage);
    if (matchIdx >= 0 && thumbImgs[matchIdx]) thumbImgs[matchIdx].classList.add('active-thumb');
    thumbImgs.forEach((thumb, idx) => {
      thumb.addEventListener('click', () => {
        mainImg.src = thumb.dataset.src;
        if (thumb.dataset.file) mainImg.dataset.file = thumb.dataset.file;
        thumbImgs.forEach(t => t.classList.remove('active-thumb'));
        thumb.classList.add('active-thumb');
        if (galleryCounter) galleryCounter.textContent = `${idx + 1} / ${thumbImgs.length}`;
      });
    });
  }

  if (hasMainImage && mainImg && galleryTrigger) {
    const lightboxSlides = validThumbnails.length > 0
      ? (validThumbnails.includes(project.mainImage) ? validThumbnails : [project.mainImage, ...validThumbnails])
      : [project.mainImage];

    const iconFn = window.getPixelIconSvg || (() => '');
    const modal = document.createElement('div');
    modal.id = 'px-lightbox';
    modal.className = 'px-lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('aria-label', `${project.detailTitle} gallery preview`);
    modal.innerHTML = `
      <div class="px-lightbox-dialog">
        <div class="px-lightbox-bar">
          <div class="px-lightbox-title-wrap">
            <div class="window-dots" aria-hidden="true">
              <span class="window-dot dot-terracotta"></span>
              <span class="window-dot dot-sunflower"></span>
              <span class="window-dot dot-sage"></span>
            </div>
            <span class="px-lightbox-title font-mono">${project.detailTitle}</span>
          </div>
          <div class="px-lightbox-actions">
            <span class="px-lightbox-counter font-mono" id="px-lb-counter">1 / ${lightboxSlides.length}</span>
            <button type="button" class="px-lightbox-close" id="px-lb-close" aria-label="Close fullscreen view">
              <span class="px-icon" aria-hidden="true">${iconFn('close')}</span>
            </button>
          </div>
        </div>
        <div class="px-lightbox-stage">
          <button type="button" class="px-lightbox-nav prev" id="px-lb-prev" aria-label="Previous screenshot">
            <span class="px-icon" aria-hidden="true">${iconFn('chevron-left')}</span>
          </button>
          <img id="px-lb-img" class="px-lightbox-img" src="" alt="${project.detailTitle} screenshot">
          <button type="button" class="px-lightbox-nav next" id="px-lb-next" aria-label="Next screenshot">
            <span class="px-icon" aria-hidden="true">${iconFn('chevron-right')}</span>
          </button>
        </div>
        <div class="px-lightbox-foot">
          <span class="font-mono px-lightbox-hint">&larr; / &rarr; Navigate &middot; Esc Close</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const lbImg = document.getElementById('px-lb-img');
    const lbCounter = document.getElementById('px-lb-counter');
    const lbPrev = document.getElementById('px-lb-prev');
    const lbNext = document.getElementById('px-lb-next');
    const lbClose = document.getElementById('px-lb-close');
    let lbIndex = 0;

    if (lightboxSlides.length <= 1) {
      if (lbPrev) lbPrev.hidden = true;
      if (lbNext) lbNext.hidden = true;
    }

    function syncMainFromLightbox(fileName) {
      mainImg.src = resolveProjectImage(fileName);
      mainImg.dataset.file = fileName;
      if (thumbsContainer) {
        const thumbImgs = thumbsContainer.querySelectorAll('img');
        const tIdx = validThumbnails.indexOf(fileName);
        thumbImgs.forEach((t, i) => t.classList.toggle('active-thumb', i === tIdx));
        if (galleryCounter && tIdx >= 0) galleryCounter.textContent = `${tIdx + 1} / ${thumbImgs.length}`;
      }
    }

    function renderSlide(idx) {
      lbIndex = (idx + lightboxSlides.length) % lightboxSlides.length;
      const fileName = lightboxSlides[lbIndex];
      lbImg.src = resolveProjectImage(fileName);
      lbImg.alt = `${project.detailTitle} screen ${lbIndex + 1}`;
      if (lbCounter) lbCounter.textContent = `${lbIndex + 1} / ${lightboxSlides.length}`;
      syncMainFromLightbox(fileName);
    }

    function openLightbox() {
      const currentFile = mainImg.dataset.file || decodeURIComponent((mainImg.getAttribute('src') || '').replace(/^img\/(?:projects\/)?/, ''));
      const found = lightboxSlides.indexOf(currentFile);
      renderSlide(found >= 0 ? found : 0);
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus({ preventScroll: true });
    }

    function closeLightbox() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      galleryTrigger.focus({ preventScroll: true });
    }

    galleryTrigger.addEventListener('click', openLightbox);
    galleryTrigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox();
      }
    });

    if (lbPrev) lbPrev.addEventListener('click', () => renderSlide(lbIndex - 1));
    if (lbNext) lbNext.addEventListener('click', () => renderSlide(lbIndex + 1));
    if (lbClose) lbClose.addEventListener('click', closeLightbox);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft' && lightboxSlides.length > 1) {
        e.preventDefault();
        renderSlide(lbIndex - 1);
      } else if (e.key === 'ArrowRight' && lightboxSlides.length > 1) {
        e.preventDefault();
        renderSlide(lbIndex + 1);
      }
    });
  }

  // Animate in
  container.style.opacity = '0';
  container.style.transform = 'translateY(30px)';
  requestAnimationFrame(() => {
    container.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
    container.style.opacity = '1';
    container.style.transform = 'translateY(0)';
  });
})();
