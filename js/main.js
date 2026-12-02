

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

  // Stagger children observer
  const staggerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const items = entry.target.querySelectorAll('.stagger-item');
        items.forEach((item, i) => {
          setTimeout(() => item.classList.add('visible'), i * 80);
        });
        staggerObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '-80px 0px' });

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
function createSlider(containerEl, images, folder = 'projects') {
  const validImages = (images || []).filter(img => img && typeof img === 'string' && img.trim() !== '');
  if (validImages.length === 0) return;
  containerEl.classList.add('experience-image-slider');

  const sliderInner = document.createElement('div');
  sliderInner.className = 'slider-container';

  validImages.forEach((img, i) => {
    const image = document.createElement('img');
    image.src = resolveSectionImage(folder, img);
    image.alt = `slide ${i + 1}`;
    if (i > 0) image.loading = 'lazy';
    image.decoding = 'async';
    image.className = 'slider-image' + (i === 0 ? ' active' : '');
    sliderInner.appendChild(image);
  });

  containerEl.appendChild(sliderInner);

  if (validImages.length > 1) {
    let current = 0;
    const allImages = sliderInner.querySelectorAll('.slider-image');

    const counter = document.createElement('span');
    counter.className = 'slider-counter';
    counter.setAttribute('aria-hidden', 'true');
    counter.textContent = `1 / ${allImages.length}`;

    const prevBtn = document.createElement('button');
    prevBtn.className = 'prev-button';
    prevBtn.setAttribute('aria-label', 'Previous slide');
    prevBtn.innerHTML = `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg('chevron-left') : '&lsaquo;'}</span>`;

    const nextBtn = document.createElement('button');
    nextBtn.className = 'next-button';
    nextBtn.setAttribute('aria-label', 'Next slide');
    nextBtn.innerHTML = `<span class="px-icon" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg('chevron-right') : '&rsaquo;'}</span>`;

    function goTo(idx) {
      allImages[current].classList.remove('active');
      current = (idx + allImages.length) % allImages.length;
      allImages[current].classList.add('active');
      counter.textContent = `${current + 1} / ${allImages.length}`;
    }

    prevBtn.addEventListener('click', (e) => { e.preventDefault(); goTo(current - 1); });
    nextBtn.addEventListener('click', (e) => { e.preventDefault(); goTo(current + 1); });

    containerEl.appendChild(prevBtn);
    containerEl.appendChild(nextBtn);
    containerEl.appendChild(counter);
  }
}

// ===== RENDER PROJECTS =====
(function renderProjects() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;

  projectsList.forEach((project, i) => {
    const card = document.createElement('article');
    card.className = 'project-card stagger-item';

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
      <span class="window-index font-mono">${String(i + 1).padStart(2, '0')}</span>
    `;

    // Image / Slider area
    const imageDiv = document.createElement('div');
    imageDiv.className = 'project-image';

    const validSliderImages = (project.sliderImages || []).filter(img => img && typeof img === 'string' && img.trim() !== '');

    if (validSliderImages.length > 0) {
      createSlider(imageDiv, validSliderImages, 'projects');
    } else if (project.mainImage && project.mainImage.trim() !== '') {
      const img = document.createElement('img');
      img.src = resolveSectionImage('projects', project.mainImage);
      img.alt = project.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      imageDiv.appendChild(img);
    } else {
      // Graceful placeholder when screenshots are not yet added
      const placeholder = document.createElement('div');
      placeholder.className = 'image-placeholder';
      placeholder.innerHTML = `
        <span class="px-icon" aria-hidden="true">${window.getPixelIconSvg ? window.getPixelIconSvg('grid') : ''}</span>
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
    contentDiv.innerHTML = `
      <h3>${project.title}</h3>
      ${tagsHtml ? `<div class="project-tags">${tagsHtml}</div>` : ''}
      <p>${project.shortDesc}</p>
      <div class="project-card-footer">
        <a href="project-detail.html?id=${project.id}" onclick="sessionStorage.setItem('selectedProjectId', '${project.id}')" class="project-link">Look Details →</a>
      </div>
    `;

    card.appendChild(windowFrame);
    card.appendChild(contentDiv);
    grid.appendChild(card);
  });

  // Update builds count badge automatically as new projects are added
  const countEl = document.querySelector('.projects-vignette-count');
  if (countEl) {
    countEl.textContent = `${String(projectsList.length).padStart(2, '0')} Builds`;
  }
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
    createSlider(sliderDiv, exp.images, 'experience');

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
