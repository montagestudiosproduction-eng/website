/* =========================================================
   RED SWITCH — SCREENING ROOM LANDING CONTROLLER
   Fresh, clean data-driven controller for work.html.
   Renders ONLY verified projects from RS_SCREENING_ROOM.PROJECTS
   (starting with the approved master project: Duet Saree).
   ========================================================= */

(function () {
  'use strict';

  var data = window.RS_SCREENING_ROOM;
  if (!data || !Array.isArray(data.PROJECTS)) return;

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

  function initHeroVideo() {
    var video = document.getElementById('sr-hero-video');
    if (!video) return;

    // Guarantee uninterrupted muted looping inline playback (never autoplay with sound)
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;

    // Use lightweight 720p stream on narrow mobile viewports
    var isMobile = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
    var desiredSrc = isMobile
      ? video.getAttribute('data-src-mobile')
      : video.getAttribute('data-src-desktop');
    var sourceEl = video.querySelector('source');
    if (desiredSrc && sourceEl && sourceEl.getAttribute('src') !== desiredSrc) {
      sourceEl.setAttribute('src', desiredSrc);
      video.poster = isMobile
        ? 'assets/portfolio/showreel/cover/poster-web-bg-sr-mobile.webp'
        : 'assets/portfolio/showreel/cover/poster-web-bg-sr.webp';
      video.load();
    }

    function markReady() {
      video.classList.add('is-ready');
    }

    if (video.readyState >= 2) {
      markReady();
    } else {
      video.addEventListener('loadeddata', markReady, { once: true });
      video.addEventListener('canplay', markReady, { once: true });
    }

    if (prefersReducedMotion) {
      try { video.pause(); } catch (_) {}
      return;
    }

    try {
      var playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(markReady).catch(function () {});
      }
    } catch (_) {}
  }

  function initLanding() {
    initHeroVideo();
    var listEl = document.getElementById('sr-featured-list');
    var playerWrap = document.getElementById('sr-landing-player');
    var playerLabel = document.getElementById('sr-landing-player-label');
    var playerVideo = document.getElementById('sr-landing-video');
    var playerClose = document.getElementById('sr-landing-player-close');

    if (!listEl) return;

    if (!data.PROJECTS.length) {
      listEl.innerHTML =
        '<div class="sr-state-panel" role="status">' +
          '<h3>New Productions Coming Soon</h3>' +
          '<p>The Screening Room is being curated with verified studio releases.</p>' +
        '</div>';
      return;
    }

    function stopVideo() {
      if (playerVideo) {
        try { playerVideo.pause(); } catch (_) {}
      }
      if (playerWrap) playerWrap.hidden = true;
    }

    function applyInlineAspect(vw, vh) {
      if (!playerWrap || !playerVideo || !vw || !vh) return;
      playerVideo.style.aspectRatio = vw + ' / ' + vh;
      var portrait = vh > vw;
      playerWrap.classList.toggle('is-vertical', portrait);
      playerWrap.classList.toggle('is-landscape', !portrait);
    }

    function playProjectVideo(project) {
      if (!project || !project.video || !project.video.src || !playerWrap || !playerVideo) return;
      if (playerLabel) {
        playerLabel.textContent = project.title + ' — ' + (project.video.label || 'Film');
      }
      var declared = project.video.aspect || '16 / 9';
      var parts = declared.split('/').map(function (n) { return parseFloat(n.trim()); });
      if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
        applyInlineAspect(parts[0], parts[1]);
      }
      playerVideo.poster = project.video.poster || project.heroImage.src;
      playerVideo.src = project.video.src;
      playerVideo.onloadedmetadata = function () {
        applyInlineAspect(playerVideo.videoWidth, playerVideo.videoHeight);
      };
      playerWrap.hidden = false;
      playerWrap.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
      try {
        var p = playerVideo.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (_) {}
    }

    if (playerClose) {
      playerClose.addEventListener('click', stopVideo);
    }

    var activeHash = (window.location.hash || '').replace(/^#/, '');

    listEl.innerHTML = data.PROJECTS.map(function (project) {
      var hasVideo = !!(project.video && project.video.src);
      var hasStills = (project.sections || []).some(function (s) {
        return s.type === 'gallery' && Array.isArray(s.items) && s.items.length > 0;
      });
      var isHighlighted = activeHash === project.id;
      var metaParts = [project.categoryLabel];
      if (project.year) metaParts.push(String(project.year));

      var durBadge = (hasVideo && project.video.duration)
        ? ' <span style="opacity:0.82;margin-left:6px;">' + escapeHtml(project.video.duration) + '</span>'
        : '';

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

      var watchBtn = hasVideo
        ? '<button type="button" class="sr-btn sr-btn-red" data-watch-id="' + escapeHtml(project.id) + '">' +
            '<span aria-hidden="true">▶</span> Watch Film' + durBadge +
          '</button>'
        : '';

      var photosBtn = hasStills
        ? '<a href="project.html?id=' + encodeURIComponent(project.id) + '#stills" class="sr-btn sr-btn-link-light">' +
            'View Photography' +
          '</a>'
        : '';

      var exploreBtn =
        '<a href="project.html?id=' + encodeURIComponent(project.id) + '" class="sr-btn sr-btn-link-light">' +
          'Explore Project <span aria-hidden="true">→</span>' +
        '</a>';

      var imgCls = project.cover.contain ? ' class="is-contain"' : '';

      return (
        '<article class="sr-feature-plate' + (isHighlighted ? ' is-highlighted' : '') + '" id="' + escapeHtml(project.id) + '" data-project-id="' + escapeHtml(project.id) + '">' +
          '<a href="project.html?id=' + encodeURIComponent(project.id) + '" class="sr-feature-media" aria-label="Open ' + escapeHtml(project.title) + ' presentation">' +
            '<img src="' + escapeHtml(project.cover.src) + '"' +
              (project.cover.srcset ? ' srcset="' + escapeHtml(project.cover.srcset) + '"' : '') +
              (project.cover.sizes ? ' sizes="' + escapeHtml(project.cover.sizes) + '"' : '') +
              imgCls + ' loading="eager" decoding="async"' +
              ' alt="' + escapeHtml(project.cover.alt || project.title) + '">' +
            '<span class="sr-spotlight-tag">' + escapeHtml(project.classification) + '</span>' +
          '</a>' +
          '<div class="sr-feature-copy">' +
            '<div class="sr-spotlight-meta">' +
              '<span>' + escapeHtml(project.indexLabel) + '</span>' +
              '<span class="sr-slash-accent" aria-hidden="true">/</span>' +
              '<span>' + escapeHtml(metaParts.join(' · ')) + '</span>' +
            '</div>' +
            '<h3 class="sr-spotlight-title">' +
              '<a href="project.html?id=' + encodeURIComponent(project.id) + '">' + escapeHtml(project.title) + '</a>' +
            '</h3>' +
            '<p class="sr-spotlight-desc">' + escapeHtml(project.shortDescription) + '</p>' +
            '<div class="sr-spotlight-credits" aria-label="Verified details">' + creditsHtml + '</div>' +
            '<div class="sr-spotlight-actions">' + watchBtn + photosBtn + exploreBtn + '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    listEl.querySelectorAll('[data-watch-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var proj = data.getProjectById(btn.getAttribute('data-watch-id'));
        playProjectVideo(proj);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLanding);
  } else {
    initLanding();
  }
})();
