/* =========================================================
   RED SWITCH — INDIVIDUAL PROJECT PRESENTATION CONTROLLER
   Powers project.html?id=<slug>.
   Supports video-only, photography-only, and mixed-media
   projects with responsive video player, editorial still
   gallery, fullscreen keyboard/touch lightbox, sticky jump
   navigation, related projects, and prev/next navigation.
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

  function initProjectPage() {
    var root = document.getElementById('sr-project-root');
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var requestedId = params.get('id');
    var project = requestedId ? data.getProjectById(requestedId) : data.PROJECTS[0];
    var isNotFound = !project;

    if (isNotFound) {
      renderNotFound(root, requestedId);
      return;
    }

    // Update page title dynamically
    document.title = project.title + ' | Screening Room — RED SWITCH';

    var adj = data.getAdjacentProjects(project.id);
    var related = data.getRelatedProjects(project);
    var hasVideo = !!(project.video && project.video.src);
    var lightboxItems = [];

    // Jump links
    var jumpLinks = [
      { id: 'overview', label: 'Overview' }
    ];
    (project.sections || []).forEach(function (sec) {
      jumpLinks.push({ id: sec.id, label: sec.label });
    });
    if (related.length) {
      jumpLinks.push({ id: 'related', label: 'Related' });
    }

    var jumpHtml = jumpLinks.map(function (l, i) {
      return '<a href="#' + escapeHtml(l.id) + '" class="sr-jump-link' + (i === 0 ? ' active' : '') + '">' + escapeHtml(l.label) + '</a>';
    }).join('');

    var heroActions = hasVideo
      ? '<a href="#film" class="sr-btn sr-btn-primary"><span aria-hidden="true">▶</span> Watch Film</a>'
      : '<a href="#stills" class="sr-btn sr-btn-primary">View Stills <span aria-hidden="true">↓</span></a>';

    if (project.galleryLink) {
      heroActions += '<a href="' + escapeHtml(project.galleryLink.href) + '" class="sr-btn sr-btn-ghost">' +
        escapeHtml(project.galleryLink.label) + '</a>';
    }

    var detailsHtml = (project.year
      ? '<div class="sr-detail-item"><span class="sr-detail-label">Year</span><span class="sr-detail-value">' + escapeHtml(project.year) + '</span></div>'
      : '') +
      (project.productionDetails || []).map(function (d) {
        return (
          '<div class="sr-detail-item">' +
            '<span class="sr-detail-label">' + escapeHtml(d.label) + '</span>' +
            '<span class="sr-detail-value">' + escapeHtml(d.value) + '</span>' +
          '</div>'
        );
      }).join('');

    var creditsHtml = (project.credits || []).map(function (c) {
      return (
        '<div>' +
          '<span class="sr-detail-label">' + escapeHtml(c.role) + '</span>' +
          '<span class="sr-detail-value">' + escapeHtml(c.name) + '</span>' +
        '</div>'
      );
    }).join('');

    var noteHtml = project.assetNote
      ? '<p class="sr-intro-note"><strong>Archive Note:</strong> ' + escapeHtml(project.assetNote) + '</p>'
      : '';

    var sectionsHtml = (project.sections || []).map(function (sec) {
      if (sec.type === 'video' && hasVideo) {
        var isVert = project.video.aspect === '9 / 16';
        return (
          '<section class="sr-proj-section" id="' + escapeHtml(sec.id) + '">' +
            '<div class="sr-container">' +
              '<span class="sr-eyebrow">' + escapeHtml(sec.eyebrow || 'Screening') + '</span>' +
              '<h2 style="margin-top:12px; font-size:clamp(26px,3vw,42px);">' + escapeHtml(sec.title) + '</h2>' +
              '<p style="margin-top:10px; max-width:640px; color:var(--sr-muted); font-size:15px;">' + escapeHtml(sec.copy) + '</p>' +
              '<div class="sr-video-stage">' +
                '<div class="sr-video-frame' + (isVert ? ' is-vertical' : '') + '">' +
                  '<video id="sr-project-video" controls playsinline preload="metadata"' +
                    ' poster="' + escapeHtml(project.video.poster || project.heroImage.src) + '">' +
                    '<source src="' + escapeHtml(project.video.src) + '" type="video/mp4">' +
                    'Your browser does not support HTML5 video playback.' +
                  '</video>' +
                '</div>' +
                '<div class="sr-video-caption">' +
                  '<span>' + escapeHtml(project.video.label || project.title) + '</span>' +
                  '<span>Aspect ' + escapeHtml(project.video.aspect || '16 / 9') + ' · User-Initiated Sound</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</section>'
        );
      }

      if (sec.type === 'gallery' && Array.isArray(sec.items) && sec.items.length) {
        var itemsHtml = sec.items.map(function (item, idx) {
          var globalIdx = lightboxItems.length;
          lightboxItems.push({
            src: item.src,
            caption: item.caption || project.title,
            alt: item.alt || item.caption || project.title
          });
          var isPortraitProject = project.aspect === '2 / 3' || project.aspect === '4 / 5';
          var cls = 'sr-still-item';
          if (sec.items.length === 1) {
            cls += ' is-single' + (isPortraitProject ? ' is-portrait' : '');
          } else if (idx === 0 && sec.items.length >= 3 && !isPortraitProject) {
            cls += ' is-featured';
          } else if (isPortraitProject) {
            cls += ' is-portrait';
          }
          return (
            '<button type="button" class="' + cls + '" data-lightbox-index="' + globalIdx + '"' +
              ' aria-label="View full-size image: ' + escapeHtml(item.caption || item.alt || project.title) + '">' +
              '<div class="sr-still-media">' +
                '<img src="' + escapeHtml(item.src) + '"' +
                  (sec.scopeCrop ? ' class="sr-scope-crop"' : '') +
                  ' loading="' + (idx < 2 ? 'eager' : 'lazy') + '"' +
                  ' decoding="async" alt="' + escapeHtml(item.alt || item.caption || project.title) + '">' +
              '</div>' +
              '<div class="sr-still-caption">' +
                '<span>' + escapeHtml(item.caption || project.title) + '</span>' +
                '<span class="sr-still-num">' + String(idx + 1).padStart(2, '0') + ' / ' + String(sec.items.length).padStart(2, '0') + '</span>' +
              '</div>' +
            '</button>'
          );
        }).join('');

        return (
          '<section class="sr-proj-section" id="' + escapeHtml(sec.id) + '">' +
            '<div class="sr-container">' +
              '<span class="sr-eyebrow">' + escapeHtml(sec.eyebrow || 'Stills') + '</span>' +
              '<h2 style="margin-top:12px; font-size:clamp(26px,3vw,42px);">' + escapeHtml(sec.title) + '</h2>' +
              '<p style="margin-top:10px; max-width:640px; color:var(--sr-muted); font-size:15px;">' + escapeHtml(sec.copy) + '</p>' +
              '<div class="sr-stills-grid">' + itemsHtml + '</div>' +
            '</div>' +
          '</section>'
        );
      }

      return '';
    }).join('');

    var relatedHtml = related.length
      ? (
        '<section class="sr-proj-section" id="related">' +
          '<div class="sr-container">' +
            '<span class="sr-eyebrow">Continue Watching</span>' +
            '<h2 style="margin-top:12px; font-size:clamp(24px,2.8vw,38px);">Related Entries</h2>' +
            '<div class="sr-related-grid">' +
              related.map(function (r) {
                return (
                  '<a href="project.html?id=' + encodeURIComponent(r.id) + '" class="sr-related-card">' +
                    '<img src="' + escapeHtml(r.cover.src) + '" loading="lazy" alt="' + escapeHtml(r.cover.alt || r.title) + '">' +
                    '<div class="sr-related-card-body">' +
                      '<span>' + escapeHtml(r.categoryLabel) + '</span>' +
                      '<h3>' + escapeHtml(r.title) + '</h3>' +
                    '</div>' +
                  '</a>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>'
      )
      : '';

    root.innerHTML = (
      '<section class="sr-proj-hero">' +
        '<div class="sr-proj-hero-media">' +
          '<img src="' + escapeHtml(project.heroImage.src) + '"' +
            (project.heroImage.scopeCrop ? ' class="sr-scope-crop"' : '') +
            (project.heroImage.position ? ' style="object-position:' + escapeHtml(project.heroImage.position) + '"' : '') +
            ' alt="' + escapeHtml(project.heroImage.alt || project.title) + '">' +
        '</div>' +
        '<div class="sr-proj-hero-scrim" aria-hidden="true"></div>' +
        '<div class="sr-proj-hero-content">' +
          '<a href="work.html" class="sr-back-pill"><span aria-hidden="true">←</span> Back to Screening Room</a>' +
          '<div><span class="sr-eyebrow">' + escapeHtml(project.indexLabel) + ' · ' + escapeHtml(project.categoryLabel) + '</span></div>' +
          '<h1 class="sr-proj-title">' + escapeHtml(project.title) + '</h1>' +
          '<p class="sr-proj-lead">' + escapeHtml(project.shortDescription) + '</p>' +
          '<div class="sr-proj-hero-actions">' + heroActions + '</div>' +
        '</div>' +
      '</section>' +

      '<nav class="sr-section-nav" aria-label="Project sections">' +
        '<div class="sr-container sr-section-nav-inner">' +
          '<div class="sr-jump-links">' + jumpHtml + '</div>' +
          '<span class="sr-results-meta">' + escapeHtml(project.classification) + '</span>' +
        '</div>' +
      '</nav>' +

      '<section class="sr-proj-overview" id="overview">' +
        '<div class="sr-container sr-overview-grid">' +
          '<div>' +
            '<span class="sr-eyebrow">About the Work</span>' +
            '<h2>Production Overview</h2>' +
            '<p class="sr-overview-copy">' + escapeHtml(project.description) + '</p>' +
            noteHtml +
            '<div class="sr-credits-grid" aria-label="Verified credits">' + creditsHtml + '</div>' +
          '</div>' +
          '<aside class="sr-detail-list" aria-label="Production metadata">' + detailsHtml + '</aside>' +
        '</div>' +
      '</section>' +

      sectionsHtml +
      relatedHtml +

      '<div class="sr-prev-next-bar">' +
        '<div class="sr-container sr-prev-next-inner">' +
          '<a href="project.html?id=' + encodeURIComponent(adj.prev.id) + '" class="sr-pn-link">' +
            '<span class="sr-pn-label">← Previous Project</span>' +
            '<span class="sr-pn-title">' + escapeHtml(adj.prev.title) + '</span>' +
          '</a>' +
          '<a href="project.html?id=' + encodeURIComponent(adj.next.id) + '" class="sr-pn-link is-next">' +
            '<span class="sr-pn-label">Next Project →</span>' +
            '<span class="sr-pn-title">' + escapeHtml(adj.next.title) + '</span>' +
          '</a>' +
        '</div>' +
      '</div>'
    );

    setupJumpNavigation();
    setupLightbox(lightboxItems);
  }

  function renderNotFound(root, badId) {
    document.title = 'Project Not Found | RED SWITCH';
    root.innerHTML = (
      '<section class="sr-collection" style="padding-top:160px;">' +
        '<div class="sr-container">' +
          '<div class="sr-state-panel" role="alert">' +
            '<span class="sr-eyebrow" style="margin-bottom:16px;">Screening Room</span>' +
            '<h1>Project Not Found</h1>' +
            '<p>No entry matched <code>' + escapeHtml(badId) + '</code>. Return to the Screening Room to browse all curated work.</p>' +
            '<a href="work.html" class="sr-btn sr-btn-primary">Back to Screening Room</a>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function setupJumpNavigation() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.sr-jump-link'));
    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var targetId = (link.getAttribute('href') || '').replace(/^#/, '');
        var el = document.getElementById(targetId);
        if (el) {
          e.preventDefault();
          links.forEach(function (l) { l.classList.remove('active'); });
          link.classList.add('active');
          el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });

    // Scroll-position tracking for sticky section nav (avoids IntersectionObserver mis-firing at scrollY=0)
    var sections = links
      .map(function (l) { return { link: l, el: document.getElementById((l.getAttribute('href') || '').replace(/^#/, '')) }; })
      .filter(function (item) { return !!item.el; });

    function syncActive() {
      var y = window.scrollY + 180;
      var activeItem = sections[0];
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].el.offsetTop <= y) activeItem = sections[i];
      }
      links.forEach(function (l) {
        l.classList.toggle('active', activeItem && l === activeItem.link);
      });
    }
    window.addEventListener('scroll', syncActive, { passive: true });
    syncActive();
  }

  function setupLightbox(items) {
    var lb = document.getElementById('sr-lightbox');
    if (!lb || !items.length) return;

    var imgEl = document.getElementById('sr-lightbox-img');
    var capEl = document.getElementById('sr-lightbox-caption');
    var cntEl = document.getElementById('sr-lightbox-counter');
    var closeBtn = document.getElementById('sr-lightbox-close');
    var prevBtn = document.getElementById('sr-lightbox-prev');
    var nextBtn = document.getElementById('sr-lightbox-next');

    var current = 0;
    var triggerEl = null;

    function show(idx) {
      current = (idx + items.length) % items.length;
      var item = items[current];
      imgEl.src = item.src;
      imgEl.alt = item.alt;
      capEl.textContent = item.caption;
      cntEl.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
      var multi = items.length > 1;
      if (prevBtn) prevBtn.style.display = multi ? 'inline-flex' : 'none';
      if (nextBtn) nextBtn.style.display = multi ? 'inline-flex' : 'none';
    }

    function open(idx, sourceEl) {
      triggerEl = sourceEl || null;
      show(idx);
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function close() {
      if (!lb.classList.contains('is-open')) return;
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (triggerEl && typeof triggerEl.focus === 'function') {
        triggerEl.focus({ preventScroll: true });
      }
    }

    document.querySelectorAll('[data-lightbox-index]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        open(parseInt(btn.getAttribute('data-lightbox-index'), 10) || 0, btn);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', close);
    if (prevBtn) prevBtn.addEventListener('click', function () { show(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { show(current + 1); });

    lb.addEventListener('click', function (e) {
      if (e.target === lb) close();
    });

    // Touch swipe support on mobile
    var touchStartX = null;
    lb.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchStartX == null || !e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 48 && items.length > 1) {
        show(dx < 0 ? current + 1 : current - 1);
      }
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        e.preventDefault();
        show(current + 1);
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        e.preventDefault();
        show(current - 1);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProjectPage);
  } else {
    initProjectPage();
  }
})();
