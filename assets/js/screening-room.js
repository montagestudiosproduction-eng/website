/* =========================================================
   RED SWITCH — SCREENING ROOM INTERACTIVE CONTROLLER
   Powers work.html (matched to the approved 4-panel mockup):
     · Interactive Split Spotlight Hero (image + write-up)
     · Click ANY tile/row -> highlights it in #DC0915 and
       updates the Spotlight Hero immediately!
     · Slash-separated category filters (active highlighted)
     · Functional GRID / LIST toggle (active highlighted)
     · Inline Watch Film player + link to full project.html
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

  function initScreeningRoom() {
    var spotlightEl = document.getElementById('sr-spotlight');
    var spotCopy = document.getElementById('sr-spotlight-copy');
    var spotVisual = document.getElementById('sr-spotlight-visual');
    var playerWrap = document.getElementById('sr-spotlight-player');
    var playerLabel = document.getElementById('sr-spotlight-player-label');
    var playerVideo = document.getElementById('sr-spotlight-video');
    var playerClose = document.getElementById('sr-spotlight-player-close');

    var filterRow = document.getElementById('sr-filter-row');
    var grid = document.getElementById('sr-project-grid');
    var countEl = document.getElementById('sr-results-meta');
    var viewBtns = Array.prototype.slice.call(document.querySelectorAll('.sr-view-btn'));

    if (!grid || !filterRow || !spotCopy || !spotVisual) return;

    var activeFilter = 'all';
    var activeView = 'grid';
    var selectedId = data.PROJECTS[0].id;

    // Resolve optional ?filter= and #<slug>
    try {
      var params = new URLSearchParams(window.location.search);
      var qFilter = params.get('filter');
      if (qFilter && data.CATEGORIES.some(function (c) { return c.id === qFilter; })) {
        activeFilter = qFilter;
      }
      var hashId = (window.location.hash || '').replace(/^#/, '');
      if (hashId && data.getProjectById(hashId)) {
        selectedId = hashId;
      }
    } catch (_) {}

    function stopSpotlightVideo() {
      if (playerVideo) {
        try { playerVideo.pause(); } catch (_) {}
      }
      if (playerWrap) playerWrap.hidden = true;
    }

    function playSpotlightVideo(project) {
      if (!project || !project.video || !project.video.src || !playerWrap || !playerVideo) return;
      if (playerLabel) playerLabel.textContent = project.title + ' — ' + (project.video.label || 'Film');
      playerVideo.poster = project.video.poster || project.heroImage.src;
      playerVideo.src = project.video.src;
      playerWrap.hidden = false;
      playerWrap.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
      try {
        var p = playerVideo.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (_) {}
    }

    if (playerClose) {
      playerClose.addEventListener('click', stopSpotlightVideo);
    }

    function renderSpotlight(project, shouldScroll) {
      if (!project) return;
      selectedId = project.id;
      stopSpotlightVideo();

      var hasVideo = !!(project.video && project.video.src);
      var metaParts = [project.categoryLabel];
      if (project.year) metaParts.push(String(project.year));

      var credits = (project.credits || []).concat(
        (project.productionDetails || []).slice(0, 2).map(function (d) {
          return { role: d.label, name: d.value };
        })
      ).slice(0, 4);

      var creditsHtml = credits.map(function (c) {
        return (
          '<div class="sr-credit-row">' +
            '<span class="sr-credit-role">' + escapeHtml(c.role) + '</span>' +
            '<span class="sr-credit-name">' + escapeHtml(c.name) + '</span>' +
          '</div>'
        );
      }).join('');

      var durationBadge = (project.video && project.video.duration)
        ? ' <span style="opacity:0.78;margin-left:6px;">' + escapeHtml(project.video.duration) + '</span>'
        : '';
      var watchBtn = hasVideo
        ? '<button type="button" class="sr-btn sr-btn-red" id="sr-spot-watch"><span aria-hidden="true">▶</span> Watch Film' + durationBadge + '</button>'
        : '';

      var hasStills = (project.sections || []).some(function (s) { return s.type === 'gallery' && s.items && s.items.length; });
      var exploreBtn =
        '<a href="project.html?id=' + encodeURIComponent(project.id) + '" class="sr-btn ' + (hasVideo ? 'sr-btn-link-light' : 'sr-btn-red') + '">' +
          'Explore Project <span aria-hidden="true">→</span>' +
        '</a>';
      var photosBtn = (hasVideo && hasStills)
        ? '<a href="project.html?id=' + encodeURIComponent(project.id) + '#stills" class="sr-btn sr-btn-link-light">View Photography</a>'
        : '';

      var visualClasses = [];
      if (project.heroImage.scopeCrop) visualClasses.push('sr-scope-crop');
      if (project.heroImage.contain) visualClasses.push('is-contain');
      var visualCls = visualClasses.length ? ' class="' + visualClasses.join(' ') + '"' : '';
      var visualPos = project.heroImage.position ? ' style="object-position:' + escapeHtml(project.heroImage.position) + '"' : '';

      spotCopy.classList.add('is-updating');
      spotVisual.classList.add('is-updating');

      setTimeout(function () {
        spotCopy.innerHTML = (
          '<a href="#screening-catalog" class="sr-back-link"><span aria-hidden="true">↓</span> Browse Archive</a>' +
          '<div class="sr-spotlight-meta">' +
            '<span>' + escapeHtml(project.indexLabel) + '</span>' +
            '<span class="sr-slash-accent" aria-hidden="true">/</span>' +
            '<span>' + escapeHtml(metaParts.join(' · ')) + '</span>' +
          '</div>' +
          '<h2 class="sr-spotlight-title" id="sr-spotlight-title">' + escapeHtml(project.title) + '</h2>' +
          '<p class="sr-spotlight-desc">' + escapeHtml(project.shortDescription) + '</p>' +
          '<div class="sr-spotlight-credits" aria-label="Verified details and credits">' + creditsHtml + '</div>' +
          '<div class="sr-spotlight-actions">' + watchBtn + photosBtn + exploreBtn + '</div>'
        );

        spotVisual.classList.toggle('has-contain', !!project.heroImage.contain);
        spotVisual.innerHTML = (
          '<img src="' + escapeHtml(project.heroImage.src) + '"' + visualCls + visualPos +
            ' alt="' + escapeHtml(project.heroImage.alt || project.title) + '">' +
          '<span class="sr-spotlight-tag">' + escapeHtml(project.classification) + '</span>'
        );

        var watchTrigger = document.getElementById('sr-spot-watch');
        if (watchTrigger) {
          watchTrigger.addEventListener('click', function () {
            playSpotlightVideo(project);
          });
        }

        spotCopy.classList.remove('is-updating');
        spotVisual.classList.remove('is-updating');
      }, 90);

      syncSelectionHighlight();

      try {
        var url = new URL(window.location.href);
        window.history.replaceState({}, '', url.pathname + url.search + '#' + project.id);
      } catch (_) {}

      if (shouldScroll && spotlightEl) {
        var rect = spotlightEl.getBoundingClientRect();
        if (rect.top < -80 || rect.bottom < 160) {
          spotlightEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
      }
    }

    function syncSelectionHighlight() {
      grid.querySelectorAll('[data-project-id]').forEach(function (el) {
        var isSel = el.getAttribute('data-project-id') === selectedId;
        el.classList.toggle('is-selected', isSel);
        el.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      });
    }

    function renderFilters() {
      var cats = data.CATEGORIES.filter(function (c) {
        return c.id === 'all' || data.filterProjects(c.id).length > 0;
      });
      filterRow.innerHTML = cats.map(function (cat, i) {
        var isActive = cat.id === activeFilter;
        var sep = i > 0 ? '<span class="sr-slash-sep" aria-hidden="true">/</span>' : '';
        var count = data.filterProjects(cat.id).length;
        return (
          sep +
          '<button type="button" class="sr-filter-link' + (isActive ? ' active' : '') + '"' +
            ' data-filter="' + escapeHtml(cat.id) + '"' +
            ' aria-pressed="' + (isActive ? 'true' : 'false') + '">' +
            '<span>' + escapeHtml(cat.label) + '</span>' +
            '<span class="sr-filter-count">' + String(count).padStart(2, '0') + '</span>' +
          '</button>'
        );
      }).join('');

      filterRow.querySelectorAll('.sr-filter-link').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var next = btn.getAttribute('data-filter') || 'all';
          if (next === activeFilter) return;
          activeFilter = next;
          filterRow.querySelectorAll('.sr-filter-link').forEach(function (b) {
            var match = b.getAttribute('data-filter') === activeFilter;
            b.classList.toggle('active', match);
            b.setAttribute('aria-pressed', match ? 'true' : 'false');
          });
          renderCollection();
          try {
            var url = new URL(window.location.href);
            if (activeFilter === 'all') url.searchParams.delete('filter');
            else url.searchParams.set('filter', activeFilter);
            window.history.replaceState({}, '', url.pathname + url.search + url.hash);
          } catch (_) {}
        });
      });
    }

    viewBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var view = btn.getAttribute('data-view') || 'grid';
        if (view === activeView) return;
        activeView = view;
        viewBtns.forEach(function (b) {
          var match = b.getAttribute('data-view') === activeView;
          b.classList.toggle('active', match);
          b.setAttribute('aria-pressed', match ? 'true' : 'false');
        });
        renderCollection();
      });
    });

    function tileSlotClass(idx, isFiltered) {
      if (isFiltered) return 'slot-row';
      if (idx === 0) return 'slot-tall';
      if (idx <= 4) return 'slot-rect';
      return 'slot-row';
    }

    function renderGridTile(project, idx, isFiltered) {
      var isSel = project.id === selectedId;
      var hasVideo = !!(project.video && project.video.src);
      var slot = tileSlotClass(idx, isFiltered);
      var wideCls = project.cover.width > project.cover.height ? ' is-wide-frame' : '';
      var scopeCls = project.cover.scopeCrop ? ' sr-scope-crop' : '';
      var previewHtml = (hasVideo && project.video.preview && !prefersReducedMotion)
        ? '<video class="sr-tile-preview" muted loop playsinline preload="none" poster="' +
            escapeHtml(project.video.poster || project.cover.src) + '" data-src="' +
            escapeHtml(project.video.src) + '" aria-hidden="true"></video>'
        : '';

      return (
        '<div role="button" tabindex="0" class="sr-tile ' + slot + wideCls + (isSel ? ' is-selected' : '') + '"' +
          ' data-project-id="' + escapeHtml(project.id) + '"' +
          ' aria-pressed="' + (isSel ? 'true' : 'false') + '"' +
          ' aria-label="Select and highlight ' + escapeHtml(project.title) + '"' +
          ' style="animation-delay:' + Math.min(idx * 45, 280) + 'ms">' +
          '<img src="' + escapeHtml(project.cover.src) + '" class="' + scopeCls.trim() + '"' +
            (project.cover.srcset ? ' srcset="' + escapeHtml(project.cover.srcset) + '"' : '') +
            ' loading="' + (idx < 5 ? 'eager' : 'lazy') + '" decoding="async"' +
            ' alt="' + escapeHtml(project.cover.alt || project.title) + '">' +
          previewHtml +
          '<div class="sr-tile-scrim" aria-hidden="true"></div>' +
          '<span class="sr-tile-selected-badge">Viewing</span>' +
          '<a href="project.html?id=' + encodeURIComponent(project.id) + '" class="sr-tile-open-link" aria-label="Open full page for ' + escapeHtml(project.title) + '">Full Page ↗</a>' +
          '<div class="sr-tile-overlay">' +
            '<div>' +
              '<h3 class="sr-tile-title">' + escapeHtml(project.title) + '</h3>' +
              '<div class="sr-tile-cat">' + escapeHtml(project.categoryLabel) + (project.year ? ' · ' + escapeHtml(project.year) : '') + '</div>' +
            '</div>' +
            (hasVideo ? '<span class="sr-tile-play" aria-hidden="true">▶</span>' : '') +
          '</div>' +
        '</div>'
      );
    }

    function renderListRow(project) {
      var isSel = project.id === selectedId;
      var hasVideo = !!(project.video && project.video.src);
      return (
        '<button type="button" class="sr-list-row' + (isSel ? ' is-selected' : '') + '"' +
          ' data-project-id="' + escapeHtml(project.id) + '"' +
          ' aria-pressed="' + (isSel ? 'true' : 'false') + '">' +
          '<div class="sr-list-thumb">' +
            '<img src="' + escapeHtml(project.cover.src) + '"' +
              (project.cover.scopeCrop ? ' class="sr-scope-crop"' : '') +
              ' loading="lazy" alt="' + escapeHtml(project.cover.alt || project.title) + '">' +
          '</div>' +
          '<span class="sr-list-title">' + escapeHtml(project.title) + '</span>' +
          '<span class="sr-list-cat">' + escapeHtml(project.categoryLabel) + (hasVideo ? ' · Film' : ' · Stills') + '</span>' +
          '<span class="sr-list-action">' + (isSel ? 'Viewing ●' : 'Select →') + '</span>' +
        '</button>'
      );
    }

    function bindItemEvents() {
      grid.querySelectorAll('[data-project-id]').forEach(function (el) {
        var id = el.getAttribute('data-project-id');

        var selectItem = function () {
          var project = data.getProjectById(id);
          if (!project) return;
          renderSpotlight(project, true);
          if (activeView === 'list') {
            grid.querySelectorAll('.sr-list-action').forEach(function (a) {
              var parent = a.closest('[data-project-id]');
              a.textContent = parent && parent.getAttribute('data-project-id') === selectedId ? 'Viewing ●' : 'Select →';
            });
          }
        };

        el.addEventListener('click', function (e) {
          if (e.target && e.target.closest && e.target.closest('.sr-tile-open-link')) return;
          selectItem();
        });

        el.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            if (e.target && e.target.closest && e.target.closest('.sr-tile-open-link')) return;
            e.preventDefault();
            selectItem();
          }
        });

        var pv = el.querySelector('.sr-tile-preview');
        if (pv && !prefersReducedMotion) {
          el.addEventListener('mouseenter', function () {
            if (!pv.getAttribute('src')) pv.setAttribute('src', pv.getAttribute('data-src'));
            var p = pv.play();
            if (p && typeof p.then === 'function') {
              p.then(function () { el.classList.add('is-previewing'); }).catch(function () {});
            } else {
              el.classList.add('is-previewing');
            }
          });
          el.addEventListener('mouseleave', function () {
            el.classList.remove('is-previewing');
            try { pv.pause(); } catch (_) {}
          });
        }
      });
    }

    function renderCollection() {
      var list = data.filterProjects(activeFilter);
      var isFiltered = activeFilter !== 'all';

      grid.classList.toggle('is-filtered', isFiltered && activeView === 'grid');
      grid.classList.toggle('is-list', activeView === 'list');

      if (countEl) {
        countEl.textContent = isFiltered
          ? list.length + ' of ' + data.PROJECTS.length
          : data.PROJECTS.length + ' entries';
      }

      if (!list.length) {
        grid.innerHTML = (
          '<div class="sr-state-panel" role="status">' +
            '<h3>No entries in this filter</h3>' +
            '<p>Reset to browse the full Screening Room catalog.</p>' +
            '<button type="button" class="sr-btn sr-btn-primary" id="sr-reset-filter">View All</button>' +
          '</div>'
        );
        var rb = document.getElementById('sr-reset-filter');
        if (rb) {
          rb.addEventListener('click', function () {
            activeFilter = 'all';
            renderFilters();
            renderCollection();
          });
        }
        return;
      }

      grid.innerHTML = activeView === 'list'
        ? list.map(renderListRow).join('')
        : list.map(function (p, i) { return renderGridTile(p, i, isFiltered); }).join('');

      bindItemEvents();
    }

    renderFilters();
    renderCollection();
    renderSpotlight(data.getProjectById(selectedId) || data.PROJECTS[0], false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScreeningRoom);
  } else {
    initScreeningRoom();
  }
})();
