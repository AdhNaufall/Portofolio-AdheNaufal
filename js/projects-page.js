// ===== ALL PROJECTS ARCHIVE PAGE =====
(function initAllProjectsPage() {
  'use strict';

  const header = document.getElementById('header');
  const progressBar = document.getElementById('header-progress-bar');
  const toggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  const menuIcon = document.getElementById('menu-icon');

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

  let rafPending = false;
  function scheduleUpdate() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(() => {
      rafPending = false;
      updateHeader();
    });
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  updateHeader();

  if (toggle && navLinks) {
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
  }

  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const grid = document.getElementById('projects-all-grid');
  if (!grid || typeof projectsList === 'undefined' || typeof window.createProjectCard !== 'function') return;

  const totalStr = `${String(projectsList.length).padStart(2, '0')} Builds`;
  document.querySelectorAll('.projects-count-pill, #projects-total-badge').forEach((el) => {
    el.textContent = totalStr;
  });

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  grid.innerHTML = '';

  projectsList.forEach((project, idx) => {
    const card = window.createProjectCard(project, {
      globalIdx: idx,
      staggerIdx: Math.min(idx, 11),
      direction: prefersReduced ? null : 'all',
      hasShownCards: true,
      returnUrl: 'projects.html'
    });
    grid.appendChild(card);
  });

  if (!prefersReduced) {
    const clearMs = 120 + (Math.min(projectsList.length, 12) * 28) + 320;
    window.setTimeout(() => {
      grid.querySelectorAll('.project-card').forEach((c) => {
        c.classList.remove('is-enter-all');
        c.style.removeProperty('--pg-i');
      });
    }, clearMs);
  }
})();
