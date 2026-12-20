/* =========================================================
   RED SWITCH — SCREENING ROOM PROJECT CATALOG
   Single structured source of truth for work.html & project.html.
   MASTER PROJECT: duet-saree (approved reference template).
   Add future real productions by placing media under
   assets/portfolio/<slug>/ and appending one entry to PROJECTS.
   Never add unverified clients, crew names, awards, or years.
   ========================================================= */

(function (global) {
  'use strict';

  var PROJECTS = [
    {
      id: 'duet-saree',
      indexLabel: '01',
      title: 'Duet Saree',
      categoryLabel: 'Fashion / Saree Editorial',
      classification: 'Film + 9 Studio Portraits',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography', 'campaigns'],
      year: null,
      location: null,
      pullQuote: 'Two sarees, shifting window shadow, and paired studio poise across sand and teal.',
      shortDescription:
        'A studio fashion duet combining a 22-second vertical motion film with nine portraits across warm sand and deep teal backdrops.',
      description:
        'Presented in two distinct studio chapters — shimmering sage-green drape against warm sand and olive-gold silk with crimson accents against deep teal — paired with a vertical duet motion film uniting both looks beneath hard window-shadow light.',
      cover: {
        src: 'assets/portfolio/duet-saree/cover/cover-card.webp',
        srcset: 'assets/portfolio/duet-saree/thumbnails/cover-sm.webp 600w, assets/portfolio/duet-saree/cover/cover-card.webp 900w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 900,
        height: 1600,
        contain: true,
        alt: 'Two women posed together in sage-green and olive-gold sarees against a deep teal studio backdrop'
      },
      heroImage: {
        src: 'assets/portfolio/duet-saree/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'Duet Saree hero portrait showing both models lit by window shadows against a teal studio wall'
      },
      video: {
        src: 'assets/portfolio/duet-saree/film/duet-saree.mp4',
        poster: 'assets/portfolio/duet-saree/film/poster.webp',
        duration: '0:22',
        preview: false,
        localOnly: true,
        label: 'Duet Saree Film (1080×1920)',
        aspect: '9 / 16'
      },
      productionDetails: [
        { label: 'Format', value: 'Vertical Film (0:22) + 9 Stills' },
        { label: 'Film Spec', value: '1080×1920 · 22.1s MP4 (9:16)' },
        { label: 'Photography', value: '9 Studio Portraits (1024×1536 WebP)' },
        { label: 'BTS Media', value: 'None Supplied (Section Hidden)' }
      ],
      credits: [
        { role: 'Production', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'film',
          label: 'The Film',
          type: 'video'
        },
        {
          id: 'stills',
          label: 'Photography',
          type: 'gallery',
          items: [
            {
              src: 'assets/portfolio/duet-saree/photography/duet-sage-01.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-sage-01-sm.webp',
              caption: 'Look 01 — Sage saree portrait against warm sand backdrop',
              alt: 'Portrait in sage-green embroidered saree with dark green blouse against warm beige wall'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-sage-02.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-sage-02-sm.webp',
              caption: 'Look 01 — Three-quarter glance under window shadow',
              alt: 'Three-quarter portrait in sage saree with diagonal window light on backdrop'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-sage-03.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-sage-03-sm.webp',
              caption: 'Look 01 — Quiet downward gaze',
              alt: 'Serene studio portrait in sage-green saree looking downward'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-sage-04.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-sage-04-sm.webp',
              caption: 'Look 01 — Editorial movement study',
              alt: 'Editorial studio portrait with raised arms in sage-green saree'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-sage-05.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-sage-05-sm.webp',
              caption: 'Look 01 — Close portrait framing',
              alt: 'Close studio portrait in shimmering sage-green saree'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-teal-01.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-teal-01-sm.webp',
              caption: 'Look 02 — Olive-gold saree against deep teal backdrop',
              alt: 'Portrait in olive-gold saree and magenta-red blouse against teal studio backdrop'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-teal-02.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-teal-02-sm.webp',
              caption: 'Look 02 — Standing studio frame',
              alt: 'Standing studio portrait in olive-gold saree with window-shadow pattern'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-teal-03.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-teal-03-sm.webp',
              caption: 'Look 02 — Alternate studio select',
              alt: 'Alternate portrait framing in olive-gold saree against teal wall'
            },
            {
              src: 'assets/portfolio/duet-saree/photography/duet-teal-04.webp',
              thumb: 'assets/portfolio/duet-saree/thumbnails/duet-teal-04-sm.webp',
              caption: 'Look 02 — Sweeping drape study',
              alt: 'Portrait displaying sweeping drape of olive-gold saree against teal backdrop'
            }
          ]
        }
      ],
      assetNote: 'Source master Couple Saree 2.mp4 (43.88 MB) is kept outside Git for local preview only — host externally before production deploy. Confirm client name, talent credits, and shoot year before public release.',
      relatedIds: []
    }
  ];

  function getProjectById(id) {
    if (!id) return null;
    for (var i = 0; i < PROJECTS.length; i++) {
      if (PROJECTS[i].id === id) return PROJECTS[i];
    }
    return null;
  }

  function getAdjacentProjects(id) {
    if (PROJECTS.length <= 1) return { prev: null, next: null };
    var idx = PROJECTS.findIndex(function (p) { return p.id === id; });
    if (idx === -1) return { prev: null, next: null };
    return {
      prev: PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length],
      next: PROJECTS[(idx + 1) % PROJECTS.length]
    };
  }

  function getRelatedProjects(project) {
    if (!project || !Array.isArray(project.relatedIds)) return [];
    return project.relatedIds
      .map(getProjectById)
      .filter(function (p) { return p && p.id !== project.id; });
  }

  var api = {
    PROJECTS: PROJECTS,
    getProjectById: getProjectById,
    getAdjacentProjects: getAdjacentProjects,
    getRelatedProjects: getRelatedProjects
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.RS_SCREENING_ROOM = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
