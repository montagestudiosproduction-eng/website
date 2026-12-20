/* =========================================================
   RED SWITCH — SCREENING ROOM LANDING & INTRO CONTROLLER
   Powers work.html: mixed-media editorial grid, instant
   filtering, muted hover previews, and Project Introduction
   modal/sheet with Watch Film + Explore Full Project flow.
   ========================================================= */

(function () {
  'use strict';

  var data = window.RS_SCREENING_ROOM;
  if (!data) return;

  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mediaBadgeLabel(project) {
    if (project.contentMode === 'video-only') return 'Film Study';
    if (project.contentMode === 'mixed-media') return 'Film + Stills';
    var count = 0;
    (project.sections || []).forEach(function (s) {
      if (s.type === 'gallery' && Array.isArray(s.items)) count += s.items.length;
    });
    return count > 1 ? count + ' Stills' : 'Still Plate';
  }

  function initScreeningRoom() {
    var filterRow = document.getElementById('sr-filter-row');
    var grid = document.getElementById('sr-project-grid');
    var countEl = document.getElementById('sr-results-meta');
    var modal = document.getElementById('sr-intro-modal');
    var sheet = document.getElementById('sr-intro-sheet');

    if (!grid || !filterRow) return;

    var activeFilter = 'all';
    var activeProjectId = null;
    var lastTriggerEl = null;

    // Resolve optional ?filter=<id>
    try {
      var params = new URLSearchParams(window.location.search);
      var qFilter = params.get('filter');
      if (qFilter && data.CATEGORIES.some(function (c) { return c.id === qFilter; })) {
        activeFilter = qFilter;
      }
    } catch (_) {}

    function renderFilters() {
      var html = data.CATEGORIES.map(function (cat) {
        var count = data.filterProjects(cat.id).length;
        if (cat.id !== 'all' && count === 0) return '';
        var isActive = cat.id === activeFilter;
        return (
          '<button type="button" class="sr-filter-btn' + (isActive ? ' active' : '') + '"' +
          ' data-filter="' + escapeHtml(cat.id) + '"' +
          ' aria-pressed="' + (isActive ? 'true' : 'false') + '">' +
          '<span>' + escapeHtml(cat.label) + '</span>' +
          '<span class="sr-filter-count">' + String(count).padStart(2, '0') + '</span>' +
          '</button>'
        );
      }).join('');
      filterRow.innerHTML = html;

      filterRow.querySelectorAll('.sr-filter-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var next = btn.getAttribute('data-filter') || 'all';
          if (next === activeFilter) return;
          activeFilter = next;
          updateFilterButtons();
          renderGrid();
          syncFilterQuery();
        });
      });
    }

    function updateFilterButtons() {
      filterRow.querySelectorAll('.sr-filter-btn').forEach(function (btn) {
        var isMatch = btn.getAttribute('data-filter') === activeFilter;
        btn.classList.toggle('active', isMatch);
        btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      });
    }

    function syncFilterQuery() {
      try {
        var url = new URL(window.location.href);
        if (activeFilter === 'all') {
          url.searchParams.delete('filter');
        } else {
          url.searchParams.set('filter', activeFilter);
        }
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      } catch (_) {}
    }

    function renderCard(project, idx) {
      var isPhoto = project.contentMode === 'photography-only';
      var badge = mediaBadgeLabel(project);
      var yearHtml = project.year
        ? '<span class="sr-card-year">' + escapeHtml(project.year) + '</span>'
        : '';
      var previewHtml = (project.video && project.video.preview && !prefersReducedMotion)
        ? '<video class="sr-card-preview-video" muted loop playsinline preload="none" poster="' +
            escapeHtml(project.video.poster || project.cover.src) + '" data-src="' +
            escapeHtml(project.video.src) + '" aria-hidden="true"></video>'
        : '';
      var eager = idx < 2;

      return (
        '<button type="button" class="sr-card ' + escapeHtml(project.layoutSpan || 'span-third') + '"' +
        ' data-project-id="' + escapeHtml(project.id) + '"' +
        ' style="animation-delay:' + Math.min(idx * 55, 360) + 'ms"' +
        ' aria-label="Open ' + escapeHtml(project.title) + ' — ' + escapeHtml(project.categoryLabel) + '">' +
          '<div class="sr-card-media">' +
            '<img src="' + escapeHtml(project.cover.src) + '"' +
              (project.cover.scopeCrop ? ' class="sr-scope-crop"' : '') +
              (project.cover.srcset ? ' srcset="' + escapeHtml(project.cover.srcset) + '"' : '') +
              (project.cover.sizes ? ' sizes="' + escapeHtml(project.cover.sizes) + '"' : '') +
              ' width="' + escapeHtml(project.cover.width || 1200) + '"' +
              ' height="' + escapeHtml(project.cover.height || 800) + '"' +
              ' loading="' + (eager ? 'eager' : 'lazy') + '"' +
              ' decoding="async"' +
              ' alt="' + escapeHtml(project.cover.alt || project.title) + '">' +
            previewHtml +
            '<div class="sr-card-media-shade" aria-hidden="true"></div>' +
            '<div class="sr-card-badges">' +
              '<span class="sr-index-tag">' + escapeHtml(project.indexLabel) + '</span>' +
              '<span class="sr-media-chip' + (isPhoto ? ' is-photo' : '') + '">' + escapeHtml(badge) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="sr-card-body">' +
            '<div class="sr-card-meta-row">' +
              '<span>' + escapeHtml(project.categoryLabel) + '</span>' +
              yearHtml +
            '</div>' +
            '<h3 class="sr-card-title">' + escapeHtml(project.title) + '</h3>' +
            '<p class="sr-card-desc">' + escapeHtml(project.shortDescription) + '</p>' +
            '<div class="sr-card-foot">' +
              '<span class="sr-card-class">' + escapeHtml(project.classification) + '</span>' +
              '<span class="sr-card-action">Inspect <span aria-hidden="true">→</span></span>' +
            '</div>' +
          '</div>' +
        '</button>'
      );
    }

    function bindCardInteractions() {
      grid.querySelectorAll('.sr-card').forEach(function (card) {
        var id = card.getAttribute('data-project-id');
        card.addEventListener('click', function () {
          lastTriggerEl = card;
          openIntro(id);
        });

        var previewVideo = card.querySelector('.sr-card-preview-video');
        if (previewVideo && !prefersReducedMotion) {
          var startPreview = function () {
            if (!previewVideo.getAttribute('src')) {
              previewVideo.setAttribute('src', previewVideo.getAttribute('data-src'));
            }
            var playPromise = previewVideo.play();
            if (playPromise && typeof playPromise.then === 'function') {
              playPromise.then(function () {
                card.classList.add('is-previewing');
              }).catch(function () {});
            } else {
              card.classList.add('is-previewing');
            }
          };
          var stopPreview = function () {
            card.classList.remove('is-previewing');
            try { previewVideo.pause(); } catch (_) {}
          };
          card.addEventListener('mouseenter', startPreview);
          card.addEventListener('mouseleave', stopPreview);
          card.addEventListener('focus', startPreview);
          card.addEventListener('blur', stopPreview);
        }
      });
    }

    function renderGrid() {
      var list = data.filterProjects(activeFilter);
      grid.classList.toggle('is-filtered', activeFilter !== 'all');

      if (countEl) {
        var total = data.PROJECTS.length;
        countEl.textContent = activeFilter === 'all'
          ? 'Showing ' + total + ' curated entries'
          : 'Showing ' + list.length + ' of ' + total + ' entries';
      }

      if (list.length === 0) {
        grid.innerHTML = (
          '<div class="sr-state-panel" role="status">' +
            '<h3>No projects in this selection</h3>' +
            '<p>Try another category or reset to view the full Screening Room catalog.</p>' +
            '<button type="button" class="sr-btn sr-btn-ghost" id="sr-reset-filter">View All Entries</button>' +
          '</div>'
        );
        var resetBtn = document.getElementById('sr-reset-filter');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            activeFilter = 'all';
            updateFilterButtons();
            renderGrid();
            syncFilterQuery();
          });
        }
        return;
      }

      grid.innerHTML = list.map(renderCard).join('');
      bindCardInteractions();
    }

    /* ----- Project Introduction Modal / Sheet ----- */
    function renderIntroContent(project) {
      if (!sheet) return;
      var adj = data.getAdjacentProjects(project.id);
      var hasVideo = !!(project.video && project.video.src);
      var yearRow = project.year
        ? '<div class="sr-detail-item"><span class="sr-detail-label">Year</span><span class="sr-detail-value">' + escapeHtml(project.year) + '</span></div>'
        : '';

      var detailsHtml = (project.productionDetails || []).map(function (d) {
        return (
          '<div class="sr-detail-item">' +
            '<span class="sr-detail-label">' + escapeHtml(d.label) + '</span>' +
            '<span class="sr-detail-value">' + escapeHtml(d.value) + '</span>' +
          '</div>'
        );
      }).join('');

      var creditsHtml = (project.credits || []).map(function (c) {
        return (
          '<div class="sr-detail-item">' +
            '<span class="sr-detail-label">' + escapeHtml(c.role) + '</span>' +
            '<span class="sr-detail-value">' + escapeHtml(c.name) + '</span>' +
          '</div>'
        );
      }).join('');

      var watchBtn = hasVideo
        ? '<button type="button" class="sr-btn sr-btn-primary" id="sr-intro-watch">' +
            '<span aria-hidden="true">▶</span> Watch Film' +
          '</button>'
        : '';

      var assetNotice = project.assetNote
        ? '<p class="sr-intro-note"><strong>Archive Note:</strong> ' + escapeHtml(project.assetNote) + '</p>'
        : '';

      var inlinePlayerHtml = hasVideo
        ? '<div class="sr-inline-player-wrap" id="sr-inline-player-wrap">' +
            '<video id="sr-inline-video" controls playsinline preload="metadata"' +
              ' poster="' + escapeHtml(project.video.poster || project.heroImage.src) + '">' +
              '<source src="' + escapeHtml(project.video.src) + '" type="video/mp4">' +
              'Your browser does not support embedded video playback.' +
            '</video>' +
          '</div>'
        : '';

      sheet.innerHTML = (
        '<div class="sr-intro-topbar">' +
          '<div class="sr-intro-crumbs">Screening Room / <strong>' + escapeHtml(project.indexLabel) + ' · ' + escapeHtml(project.title) + '</strong></div>' +
          '<button type="button" class="sr-icon-btn" id="sr-intro-close" aria-label="Close project introduction">' +
            'Close <span aria-hidden="true">✕</span>' +
          '</button>' +
        '</div>' +
        '<div class="sr-intro-hero">' +
          '<img src="' + escapeHtml(project.heroImage.src) + '"' +
            (project.heroImage.scopeCrop ? ' class="sr-scope-crop"' : '') +
            (project.heroImage.position ? ' style="object-position:' + escapeHtml(project.heroImage.position) + '"' : '') +
            ' alt="' + escapeHtml(project.heroImage.alt || project.title) + '">' +
          '<div class="sr-intro-hero-scrim" aria-hidden="true"></div>' +
          '<div class="sr-intro-hero-copy">' +
            '<span class="sr-eyebrow">' + escapeHtml(project.categoryLabel) + '</span>' +
            '<h2 id="sr-intro-title">' + escapeHtml(project.title) + '</h2>' +
          '</div>' +
        '</div>' +
        '<div class="sr-intro-body">' +
          '<div>' +
            '<p class="sr-intro-desc">' + escapeHtml(project.description) + '</p>' +
            assetNotice +
            '<div class="sr-intro-actions">' +
              watchBtn +
              '<a href="project.html?id=' + encodeURIComponent(project.id) + '" class="sr-btn ' + (hasVideo ? 'sr-btn-crimson' : 'sr-btn-primary') + '">' +
                'Explore Project <span aria-hidden="true">→</span>' +
              '</a>' +
            '</div>' +
          '</div>' +
          '<aside class="sr-detail-list" aria-label="Production details and verified credits">' +
            yearRow +
            detailsHtml +
            creditsHtml +
          '</aside>' +
        '</div>' +
        inlinePlayerHtml +
        '<div class="sr-intro-footer-nav">' +
          '<button type="button" class="sr-icon-btn" data-jump-project="' + escapeHtml(adj.prev.id) + '">' +
            '<span aria-hidden="true">←</span> ' + escapeHtml(adj.prev.title) +
          '</button>' +
          '<button type="button" class="sr-icon-btn" data-jump-project="' + escapeHtml(adj.next.id) + '">' +
            escapeHtml(adj.next.title) + ' <span aria-hidden="true">→</span>' +
          '</button>' +
        '</div>'
      );

      sheet.scrollTop = 0;

      var closeBtn = document.getElementById('sr-intro-close');
      if (closeBtn) closeBtn.addEventListener('click', closeIntro);

      var watchTrigger = document.getElementById('sr-intro-watch');
      var playerWrap = document.getElementById('sr-inline-player-wrap');
      var inlineVideo = document.getElementById('sr-inline-video');
      if (watchTrigger && playerWrap && inlineVideo) {
        watchTrigger.addEventListener('click', function () {
          playerWrap.classList.add('is-active');
          playerWrap.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
          try {
            var p = inlineVideo.play();
            if (p && typeof p.catch === 'function') p.catch(function () {});
          } catch (_) {}
        });
      }

      sheet.querySelectorAll('[data-jump-project]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          stopInlineVideo();
          openIntro(btn.getAttribute('data-jump-project'));
        });
      });

      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function stopInlineVideo() {
      var v = document.getElementById('sr-inline-video');
      if (v) {
        try { v.pause(); } catch (_) {}
      }
    }

    function openIntro(id) {
      var project = data.getProjectById(id);
      if (!project || !modal) return;
      activeProjectId = project.id;
      renderIntroContent(project);
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      try {
        window.history.replaceState({}, '', window.location.pathname + window.location.search + '#' + project.id);
      } catch (_) {}
    }

    function closeIntro() {
      if (!modal || !modal.classList.contains('is-open')) return;
      stopInlineVideo();
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      activeProjectId = null;
      try {
        window.history.replaceState({}, '', window.location.pathname + window.location.search);
      } catch (_) {}
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus({ preventScroll: true });
      }
    }

    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeIntro();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (!modal || !modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeIntro();
      } else if (e.key === 'ArrowRight' && activeProjectId) {
        e.preventDefault();
        stopInlineVideo();
        openIntro(data.getAdjacentProjects(activeProjectId).next.id);
      } else if (e.key === 'ArrowLeft' && activeProjectId) {
        e.preventDefault();
        stopInlineVideo();
        openIntro(data.getAdjacentProjects(activeProjectId).prev.id);
      }
    });

    // Render UI
    renderFilters();
    renderGrid();

    // Open deep-linked project intro if URL has #<slug>
    var hashId = (window.location.hash || '').replace(/^#/, '');
    if (hashId && data.getProjectById(hashId)) {
      openIntro(hashId);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScreeningRoom);
  } else {
    initScreeningRoom();
  }
})();
