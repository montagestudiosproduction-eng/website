/* =========================================================
   RED SWITCH — INDIVIDUAL PROJECT PRESENTATION CONTROLLER
   Matched to Bottom-Left & Bottom-Right panels of the mockup:
     · Split dark hero (write-up left, hero image fading right)
     · 2-column #FFFFFF editorial body:
         Left:  / THE FILM, / THE STILLS, / NOTES (when supplied)
         Right: italic pull-quote, red /, PROJECT DETAILS, SHARE
     · Fullscreen #000000 keyboard/touch-swipe lightbox
     · Related strip + Prev/Next project navigation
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

    if (!project) {
      document.title = 'Project Not Found | RED SWITCH';
      root.innerHTML = (
        '<section class="sr-archive" style="padding-top:160px;">' +
          '<div class="sr-container">' +
            '<div class="sr-state-panel" role="alert">' +
              '<span class="sr-eyebrow" style="margin-bottom:14px;">Screening Room</span>' +
              '<h1>Project Not Found</h1>' +
              '<p>No entry matched <code>' + escapeHtml(requestedId) + '</code>. Return to the Screening Room to browse all curated work.</p>' +
              '<a href="work.html" class="sr-btn sr-btn-primary">Back to Screening Room</a>' +
            '</div>' +
          '</div>' +
        '</section>'
      );
      return;
    }

    document.title = project.title + ' | Screening Room — RED SWITCH';

    var adj = data.getAdjacentProjects(project.id);
    var related = data.getRelatedProjects(project);
    var hasVideo = !!(project.video && project.video.src);
    var lightboxItems = [];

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

    var durBadge = (project.video && project.video.duration)
      ? ' <span style="opacity:0.78;margin-left:6px;">' + escapeHtml(project.video.duration) + '</span>'
      : '';
    var heroActions = hasVideo
      ? '<a href="#film" class="sr-btn sr-btn-red" id="sr-watch-trigger"><span aria-hidden="true">▶</span> Watch Film' + durBadge + '</a>' +
        (project.sections.some(function (s) { return s.type === 'gallery' && s.items && s.items.length; })
          ? '<a href="#stills" class="sr-btn sr-btn-link-light">View Photography <span aria-hidden="true">↓</span></a>'
          : '')
      : '<a href="#stills" class="sr-btn sr-btn-red">View Photography <span aria-hidden="true">↓</span></a>';

    if (project.galleryLink) {
      heroActions += '<a href="' + escapeHtml(project.galleryLink.href) + '" class="sr-btn sr-btn-link-light">' +
        escapeHtml(project.galleryLink.label) + '</a>';
    }

    var visualClasses = [];
    if (project.heroImage.scopeCrop) visualClasses.push('sr-scope-crop');
    if (project.heroImage.contain) visualClasses.push('is-contain');
    var visualCls = visualClasses.length ? ' class="' + visualClasses.join(' ') + '"' : '';
    var visualPos = project.heroImage.position ? ' style="object-position:' + escapeHtml(project.heroImage.position) + '"' : '';

    var sectionsHtml = (project.sections || []).map(function (sec) {
      if (sec.type === 'video' && hasVideo) {
        var extraVids = Array.isArray(project.extraVideos) ? project.extraVideos : [];
        var allVids = [project.video].concat(extraVids);
        return allVids.map(function (vid, vIdx) {
          var declaredAspect = vid.aspect || '16 / 9';
          var aspectParts = declaredAspect.split('/').map(function (n) { return parseFloat(n.trim()); });
          var isVert = aspectParts.length === 2 && aspectParts[0] > 0 && aspectParts[1] > 0
            ? aspectParts[1] > aspectParts[0]
            : false;
          var stageCls = isVert ? ' is-vertical' : ' is-landscape';
          var vidId = vIdx === 0 ? 'sr-project-video' : 'sr-project-video-' + vIdx;
          var heading = vIdx === 0
            ? (allVids.length > 1 ? 'The Film · Reel 01' : 'The Film')
            : (vid.heading || ('Additional Film · Reel 0' + (vIdx + 1)));
          return (
            '<section class="sr-case-section" id="' + escapeHtml(vIdx === 0 ? sec.id : (sec.id + '-' + (vIdx + 1))) + '">' +
              '<div class="sr-case-label">' + escapeHtml(heading) + '</div>' +
              '<div class="sr-video-stage' + stageCls + '" data-video-stage="' + vidId + '">' +
                '<video id="' + vidId + '" class="sr-aspect-video" controls playsinline preload="metadata"' +
                  ' style="aspect-ratio:' + escapeHtml(declaredAspect) + ';"' +
                  ' poster="' + escapeHtml(vid.poster || project.heroImage.src) + '">' +
                  '<source src="' + escapeHtml(vid.src) + '" type="video/mp4">' +
                  'Your browser does not support HTML5 video playback.' +
                '</video>' +
                '<div class="sr-video-meta">' +
                  '<span>' + escapeHtml(vid.label || project.title) + '</span>' +
                  '<span>Aspect ' + escapeHtml(declaredAspect) + ' · User-Initiated Sound</span>' +
                '</div>' +
              '</div>' +
            '</section>'
          );
        }).join('');
      }

      // BTS sections globally removed from Screening Room presentation
      if (sec.id === 'bts' || sec.type === 'bts') {
        return '';
      }

      if (sec.type === 'gallery' && Array.isArray(sec.items) && sec.items.length) {
        var label = 'The Stills';
        var isPortrait = project.aspect === '2 / 3' || project.aspect === '4 / 5';
        var countCls = (sec.items.length <= 3 || sec.items.length === 5 || sec.items.length === 7 || sec.items.length === 9) ? ' count-' + sec.items.length : '';

        var tiles = sec.items.map(function (item, idx) {
          var gIdx = lightboxItems.length;
          lightboxItems.push({
            src: item.src,
            caption: item.caption || project.title,
            alt: item.alt || item.caption || project.title
          });
          return (
            '<button type="button" class="sr-still-tile' + (isPortrait ? ' is-portrait' : '') + '"' +
              ' data-lightbox-index="' + gIdx + '"' +
              ' aria-label="View full-size image ' + (idx + 1) + ': ' + escapeHtml(item.caption || project.title) + '">' +
              '<img src="' + escapeHtml(item.thumb || item.src) + '"' +
                (sec.scopeCrop ? ' class="sr-scope-crop"' : '') +
                (item.position ? ' style="object-position:' + escapeHtml(item.position) + ';"' : '') +
                ' loading="' + (idx < 4 ? 'eager' : 'lazy') + '" decoding="async"' +
                ' alt="' + escapeHtml(item.alt || item.caption || project.title) + '">' +
            '</button>'
          );
        }).join('');

        return (
          '<section class="sr-case-section" id="' + escapeHtml(sec.id) + '">' +
            '<div class="sr-case-label">' + escapeHtml(label) + '</div>' +
            '<div class="sr-stills-strip' + countCls + '">' + tiles + '</div>' +
          '</section>'
        );
      }

      return '';
    }).join('');

    // Dedicated Notes section — rendered ONLY when real editorial notes are supplied
    var rawNotes = Array.isArray(project.notes)
      ? project.notes.map(function (n) { return String(n || '').trim(); }).filter(Boolean)
      : (typeof project.notes === 'string' && project.notes.trim() ? [project.notes.trim()] : []);

    var notesSectionHtml = rawNotes.length
      ? (
        '<section class="sr-case-section sr-notes-section" id="notes">' +
          '<div class="sr-case-label">Notes</div>' +
          '<div class="sr-notes-body">' +
            rawNotes.map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; }).join('') +
          '</div>' +
        '</section>'
      )
      : '';

    sectionsHtml += notesSectionHtml;

    var detailRows = [];
    if (project.year) detailRows.push({ label: 'Year', value: String(project.year) });
    if (project.location) detailRows.push({ label: 'Location', value: project.location });
    (project.productionDetails || []).forEach(function (d) {
      detailRows.push(d);
    });

    var detailsHtml = detailRows.map(function (d) {
      return (
        '<div class="sr-detail-row">' +
          '<span class="sr-detail-k">' + escapeHtml(d.label) + '</span>' +
          '<span class="sr-detail-v">' + escapeHtml(d.value) + '</span>' +
        '</div>'
      );
    }).join('');

    var noteHtml = project.assetNote
      ? '<p class="sr-archive-note"><strong>Archive Note:</strong> ' + escapeHtml(project.assetNote) + '</p>'
      : '';

    var relatedHtml = related.length
      ? (
        '<section class="sr-related-band" id="related">' +
          '<div class="sr-container">' +
            '<div class="sr-case-label">More in Screening Room</div>' +
            '<div class="sr-related-grid count-' + related.length + '">' +
              related.map(function (r) {
                return (
                  '<a href="project.html?id=' + encodeURIComponent(r.id) + '" class="sr-related-tile">' +
                    '<img src="' + escapeHtml(r.cover.src) + '"' +
                      (r.cover.contain ? ' class="is-contain"' : (r.cover.scopeCrop ? ' class="sr-scope-crop"' : '')) +
                      ' loading="lazy" alt="' + escapeHtml(r.cover.alt || r.title) + '">' +
                    '<div class="sr-related-overlay">' +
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

    var prevNextHtml = (adj.prev || adj.next)
      ? (
        '<div class="sr-prev-next-bar">' +
          '<div class="sr-container sr-prev-next-inner">' +
            (adj.prev
              ? '<a href="project.html?id=' + encodeURIComponent(adj.prev.id) + '" class="sr-pn-link">' +
                  '<span class="sr-pn-label">← Previous Project</span>' +
                  '<span class="sr-pn-title">' + escapeHtml(adj.prev.title) + '</span>' +
                '</a>'
              : '') +
            (adj.next
              ? '<a href="project.html?id=' + encodeURIComponent(adj.next.id) + '" class="sr-pn-link is-next">' +
                  '<span class="sr-pn-label">Next Project →</span>' +
                  '<span class="sr-pn-title">' + escapeHtml(adj.next.title) + '</span>' +
                '</a>'
              : '') +
          '</div>' +
        '</div>'
      )
      : '';

    root.innerHTML = (
      /* Bottom-Left Mockup Split Hero */
      '<section class="sr-spotlight" aria-label="Project introduction">' +
        '<div class="sr-spotlight-inner">' +
          '<div class="sr-spotlight-copy">' +
            '<a href="work.html#' + encodeURIComponent(project.id) + '" class="sr-back-link"><span aria-hidden="true">←</span> Back to Screening Room</a>' +
            '<div class="sr-spotlight-meta">' +
              '<span>' + escapeHtml(project.indexLabel) + '</span>' +
              '<span class="sr-slash-accent" aria-hidden="true">/</span>' +
              '<span>' + escapeHtml(metaParts.join(' · ')) + '</span>' +
            '</div>' +
            '<h1 class="sr-spotlight-title">' + escapeHtml(project.title) + '</h1>' +
            '<p class="sr-spotlight-desc">' + escapeHtml(project.description) + '</p>' +
            '<div class="sr-spotlight-credits" aria-label="Verified credits">' + creditsHtml + '</div>' +
            '<div class="sr-spotlight-actions">' + heroActions + '</div>' +
          '</div>' +
          '<div class="sr-spotlight-visual' + (project.heroImage.contain ? ' has-contain' : '') + '">' +
            '<img src="' + escapeHtml(project.heroImage.src) + '"' + visualCls + visualPos +
              ' alt="' + escapeHtml(project.heroImage.alt || project.title) + '">' +
            '<span class="sr-spotlight-tag">' + escapeHtml(project.classification) + '</span>' +
          '</div>' +
        '</div>' +
      '</section>' +

      /* Bottom-Right Mockup 2-Column Editorial Presentation on #FFFFFF */
      '<section class="sr-case-body">' +
        '<div class="sr-container sr-case-grid">' +
          '<div class="sr-case-main">' + sectionsHtml + '</div>' +
          '<aside class="sr-case-rail" aria-label="Project details and sharing">' +
            '<div>' +
              '<blockquote class="sr-pull-quote">“' + escapeHtml(project.pullQuote || project.shortDescription) + '”</blockquote>' +
              '<span class="sr-quote-slash" aria-hidden="true">/</span>' +
            '</div>' +
            '<div>' +
              '<div class="sr-rail-heading">Project Details</div>' +
              '<div class="sr-detail-table">' + detailsHtml + '</div>' +
            '</div>' +
            noteHtml +
            '<div>' +
              '<div class="sr-rail-heading">Share</div>' +
              '<div class="sr-share-row">' +
                '<button type="button" class="sr-share-btn" id="sr-copy-link">Copy Link</button>' +
                '<a href="https://www.instagram.com/redswitch.studios/" target="_blank" rel="noopener noreferrer" class="sr-share-btn">IG</a>' +
                '<a href="mailto:?subject=' + encodeURIComponent(project.title + ' — RED SWITCH') + '&body=' + encodeURIComponent(window.location.href) + '" class="sr-share-btn">Email</a>' +
              '</div>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</section>' +

      relatedHtml +
      prevNextHtml
    );

    // Watch Film button smoothly scrolls to video and starts user-initiated playback
    // Adapt every video stage dynamically to its source video's real intrinsic aspect ratio
    function syncVideoAspect(videoEl) {
      var stageEl = videoEl.closest('.sr-video-stage');
      if (!stageEl) return;
      var vw = videoEl.videoWidth;
      var vh = videoEl.videoHeight;
      if (!vw || !vh) return;
      videoEl.style.aspectRatio = vw + ' / ' + vh;
      var portrait = vh > vw;
      stageEl.classList.toggle('is-vertical', portrait);
      stageEl.classList.toggle('is-landscape', !portrait);
    }
    root.querySelectorAll('.sr-aspect-video').forEach(function (vEl) {
      if (vEl.readyState >= 1) syncVideoAspect(vEl);
      else vEl.addEventListener('loadedmetadata', function () { syncVideoAspect(vEl); }, { once: true });
    });

    var watchTrigger = document.getElementById('sr-watch-trigger');
    var videoEl = document.getElementById('sr-project-video');
    if (watchTrigger && videoEl) {
      watchTrigger.addEventListener('click', function (e) {
        e.preventDefault();
        var sec = document.getElementById('film');
        if (sec) sec.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        try {
          var p = videoEl.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (_) {}
      });
    }

    // Copy link share button with highlight feedback
    var copyBtn = document.getElementById('sr-copy-link');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var finish = function () {
          copyBtn.classList.add('is-copied');
          copyBtn.textContent = 'Copied ✓';
          setTimeout(function () {
            copyBtn.classList.remove('is-copied');
            copyBtn.textContent = 'Copy Link';
          }, 2200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(window.location.href).then(finish).catch(finish);
        } else {
          finish();
        }
      });
    }

    setupLightbox(lightboxItems);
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
