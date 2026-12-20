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
      relatedIds: ['moyna', 'sonar-bangla', 'o-sajan']
    },
    {
      id: 'moyna',
      indexLabel: '02',
      title: 'MoYna',
      categoryLabel: 'Music Video',
      classification: 'Music Video + 8 Photographs',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography'],
      year: 2026,
      location: null,
      pullQuote: 'Warm amber light, stark monochrome cuts, crimson flashes, and a room held close around the mic.',
      shortDescription:
        'An intimate, high-contrast music video by BEATURTLE moving between warm amber portraits, live-room performance energy, monochrome cuts, and bold red visual bursts.',
      description:
        'Presented by RED SWITCH Studios, MoYna pairs an unguarded vocal performance before a seated room with sharp shifts in rhythm and palette — amber-lit close-ups giving way to stark black-and-white frames, backlit silhouettes, and vivid crimson kinetic type. Eight accompanying photographs follow the artist from quiet pre-set pauses to facing the room beneath studio chandeliers and rim light.',
      cover: {
        src: 'assets/portfolio/moyna/cover/cover-card.webp',
        srcset: 'assets/portfolio/moyna/thumbnails/cover-sm.webp 640w, assets/portfolio/moyna/cover/cover-card.webp 1200w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 1200,
        height: 800,
        contain: true,
        alt: 'Artist standing on a lit indoor stage facing a seated live audience beneath studio chandeliers during MoYna'
      },
      heroImage: {
        src: 'assets/portfolio/moyna/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'Wide stage perspective of MoYna facing the live seated crowd under dual key lights and warm hall chandeliers'
      },
      video: {
        src: 'assets/portfolio/moyna/film/moyna.mp4',
        poster: 'assets/portfolio/moyna/film/poster.webp',
        duration: '1:27',
        preview: false,
        localOnly: true,
        label: 'MoYna — Official Music Video (1920×1080)',
        aspect: '16 / 9'
      },
      productionDetails: [
        { label: 'Format', value: 'Music Video (1:27) + 8 Stills' },
        { label: 'Film Spec', value: '1920×1080 · 86.9s MP4 (23.976 fps)' },
        { label: 'Photography', value: '8 Production Portraits (WebP)' },
        { label: 'BTS Media', value: 'None Supplied (Section Hidden)' }
      ],
      credits: [
        { role: 'Artist', name: 'BEATURTLE' },
        { role: 'Shot & Edited', name: 'MIDNIB_EDITOR' },
        { role: 'Executive Producer', name: 'BOSHOW' },
        { role: 'Color Grading', name: 'SUBHRATA DUTTA' },
        { role: 'Presented By', name: 'RED SWITCH Studios' }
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
              src: 'assets/portfolio/moyna/photography/moyna-01.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-01-sm.webp',
              caption: 'Wide stage frame facing the seated live audience beneath twin key lights',
              alt: 'Backlit wide shot of the artist facing a seated audience during MoYna'
            },
            {
              src: 'assets/portfolio/moyna/photography/moyna-02.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-02-sm.webp',
              portrait: true,
              caption: 'Profile frame at the microphone under soft rim lighting',
              alt: 'Side profile of the artist singing into a handheld microphone'
            },
            {
              src: 'assets/portfolio/moyna/photography/moyna-03.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-03-sm.webp',
              portrait: true,
              caption: 'Seated warm amber portrait inside the venue',
              alt: 'Smiling portrait of the artist in glasses against warm amber textured wall'
            },
            {
              src: 'assets/portfolio/moyna/photography/moyna-04.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-04-sm.webp',
              portrait: true,
              caption: 'Pre-set pause before stepping into the room',
              alt: 'Candid portrait holding a black cap prior to performing'
            },
            {
              src: 'assets/portfolio/moyna/photography/moyna-05.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-05-sm.webp',
              portrait: true,
              caption: 'Quiet reflection seated along the wall edge',
              alt: 'Side view of the artist seated with head bowed in quiet pause'
            },
            {
              src: 'assets/portfolio/moyna/photography/moyna-06.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-06-sm.webp',
              portrait: true,
              caption: 'Backstage corridor profile under muted studio light',
              alt: 'Side portrait in cap standing in an interior hallway'
            },
            {
              src: 'assets/portfolio/moyna/photography/moyna-07.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-07-sm.webp',
              portrait: true,
              caption: 'Over-the-shoulder cap adjustment ahead of performance',
              alt: 'Rear close-up of the artist adjusting a black cap under backlit haze'
            },
            {
              src: 'assets/portfolio/moyna/photography/moyna-08.webp',
              thumb: 'assets/portfolio/moyna/thumbnails/moyna-08-sm.webp',
              portrait: true,
              caption: 'Vertical stage perspective looking out across the crowd',
              alt: 'Vertical wide frame behind the artist looking toward the seated audience'
            }
          ]
        }
      ],
      assetNote: 'Credits and 2026 copyright verified directly from the burned-in title card in MOYNA 2.mp4. Local web film (30.27 MB, transcoded from 772.19 MB master) is kept outside Git — host externally before production deploy.',
      relatedIds: ['duet-saree', 'sonar-bangla', 'o-sajan']
    },
    {
      id: 'sonar-bangla',
      indexLabel: '03',
      title: 'Sonar Bangla',
      categoryLabel: 'Hotel Commercial / Hospitality Film',
      classification: 'Hospitality Film + 7 Architectural Stills',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography', 'campaigns'],
      year: null,
      location: null,
      pullQuote: 'Bougainvillea over still water, timber verandas, and unhurried dining framed for the guest’s arrival.',
      shortDescription:
        'A hospitality commercial and architectural still series capturing shaded garden pavilions, poolside dining, guest rooms, and traditional thali and evening table service.',
      description:
        'Filmed as a slow, sensory walk-through of the property, Sonar Bangla moves from a painted café facade and arched white villa entrance into guest rooms, wrought-iron stairwells, garden fountains, and both traditional brass-thali lunches and evening dining inside the glass-walled circular restaurant. Seven architectural photographs pair dense foliage, terracotta trim, timber verandas, and the bougainvillea-framed curved pool.',
      cover: {
        src: 'assets/portfolio/sonar-bangla/cover/cover-card.webp',
        srcset: 'assets/portfolio/sonar-bangla/thumbnails/cover-sm.webp 640w, assets/portfolio/sonar-bangla/cover/cover-card.webp 1200w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 1200,
        height: 960,
        contain: true,
        alt: 'Curved swimming pool bordered by warm timber decking beneath an overflowing canopy of pink and white bougainvillea'
      },
      heroImage: {
        src: 'assets/portfolio/sonar-bangla/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'Sonar Bangla curved timber-deck pool shaded by blooming bougainvillea vines'
      },
      video: {
        src: 'assets/portfolio/sonar-bangla/film/sonar-bangla.mp4',
        poster: 'assets/portfolio/sonar-bangla/film/poster.webp',
        duration: '2:20',
        preview: false,
        localOnly: true,
        label: 'Sonar Bangla — Hospitality Film (1920×1080)',
        aspect: '16 / 9'
      },
      productionDetails: [
        { label: 'Format', value: 'Hospitality Film (2:20) + 7 Stills' },
        { label: 'Film Spec', value: '1920×1080 · 140.4s MP4 (24 fps)' },
        { label: 'Photography', value: '7 Property Stills (5:4 WebP)' },
        { label: 'Visible Space', value: 'Neel Akasher Niche (Open Air Restaurant)' }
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
              src: 'assets/portfolio/sonar-bangla/photography/sonar-bangla-01.webp',
              thumb: 'assets/portfolio/sonar-bangla/thumbnails/sonar-bangla-01-sm.webp',
              caption: 'Timber-deck curved pool beneath blooming bougainvillea',
              alt: 'Curved blue swimming pool next to wooden deck and flowering bougainvillea canopy'
            },
            {
              src: 'assets/portfolio/sonar-bangla/photography/sonar-bangla-02.webp',
              thumb: 'assets/portfolio/sonar-bangla/thumbnails/sonar-bangla-02-sm.webp',
              caption: 'Glass-walled dining conservatory alongside the pool',
              alt: 'Blue-roofed glass dining enclosure beside swimming pool and rounded pavilion'
            },
            {
              src: 'assets/portfolio/sonar-bangla/photography/sonar-bangla-03.webp',
              thumb: 'assets/portfolio/sonar-bangla/thumbnails/sonar-bangla-03-sm.webp',
              caption: 'Traditional pitched-roof garden gazebo framed by crimson foliage',
              alt: 'Open-sided pitched-roof garden pavilion with red trim behind warm red leaves'
            },
            {
              src: 'assets/portfolio/sonar-bangla/photography/sonar-bangla-04.webp',
              thumb: 'assets/portfolio/sonar-bangla/thumbnails/sonar-bangla-04-sm.webp',
              caption: 'Tiled-roof brick archway opening onto the lawn',
              alt: 'Brick-pillared garden gate with terracotta tile roof looking out to open lawn'
            },
            {
              src: 'assets/portfolio/sonar-bangla/photography/sonar-bangla-05.webp',
              thumb: 'assets/portfolio/sonar-bangla/thumbnails/sonar-bangla-05-sm.webp',
              caption: 'Circular glass-walled pavilion — Neel Akasher Niche Open Air Restaurant',
              alt: 'Two-level circular exterior restaurant building with spiral stair and wall signage'
            },
            {
              src: 'assets/portfolio/sonar-bangla/photography/sonar-bangla-06.webp',
              thumb: 'assets/portfolio/sonar-bangla/thumbnails/sonar-bangla-06-sm.webp',
              caption: 'Palm-framed timber cottage entrance with scalloped crimson trim',
              alt: 'Shaded wooden cottage doorway surrounded by dense palm fronds'
            },
            {
              src: 'assets/portfolio/sonar-bangla/photography/sonar-bangla-07.webp',
              thumb: 'assets/portfolio/sonar-bangla/thumbnails/sonar-bangla-07-sm.webp',
              caption: 'Two-storey timber veranda with painted white balustrades',
              alt: 'Exterior wooden lodge facade with white staircase railings set against tall trees'
            }
          ]
        }
      ],
      assetNote: 'Source video file is named Bawali WEB.mp4 (612.67 MB master; transcoded 39.34 MB local preview kept outside Git). Confirm official property name/location, release year, and client/crew credits before public release.',
      relatedIds: ['duet-saree', 'moyna', 'o-sajan']
    },
    {
      id: 'o-sajan',
      indexLabel: '04',
      title: 'O Sajan',
      categoryLabel: 'Music Video',
      classification: 'Music Video + 3 Editorial Portraits',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography'],
      year: null,
      location: null,
      pullQuote: 'Daylight rooftops, still blue water, and warm-lit night frames tracing a quiet story of closeness.',
      shortDescription:
        'A romantic music video moving from bright rooftop pool daylight into crimson-toned evening scenes, paired with three garden and skyline editorial portraits.',
      description:
        'O Sajan unfolds across two contrasting light worlds — open-air daylight above the city skyline beside still pool water, shifting into warm lantern-lit night frames, intimate cafe moments, and crimson-accented solo portraits. Vocal performance, movement, and lyric-driven pacing carry the narrative from quiet tension to evening celebration, accompanied by three companion editorial portraits framed against lush rooftop greenery and open sky.',
      cover: {
        src: 'assets/portfolio/o-sajan/cover/cover-card.webp',
        srcset: 'assets/portfolio/o-sajan/thumbnails/cover-sm.webp 640w, assets/portfolio/o-sajan/cover/cover-card.webp 1200w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 1200,
        height: 800,
        contain: true,
        alt: 'Two leads posed on a stone rooftop bench against dense green garden foliage and open blue sky for O Sajan'
      },
      heroImage: {
        src: 'assets/portfolio/o-sajan/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'Editorial rooftop garden portrait duo from O Sajan set against bright greenery and blue sky'
      },
      video: {
        src: 'assets/portfolio/o-sajan/film/o-sajan.mp4',
        poster: 'assets/portfolio/o-sajan/film/poster.webp',
        duration: '3:15',
        preview: false,
        localOnly: true,
        label: 'O Sajan — Official Music Video (1920×1080)',
        aspect: '16 / 9'
      },
      productionDetails: [
        { label: 'Format', value: 'Music Video (3:15) + 3 Portraits' },
        { label: 'Film Spec', value: '1920×1080 · 195.2s MP4 (25 fps)' },
        { label: 'Photography', value: '3 Rooftop & Garden Portraits (WebP)' },
        { label: 'BTS Media', value: 'None Supplied (Section Hidden)' }
      ],
      credits: [
        { role: 'Singer', name: 'Afrin Aura' },
        { role: 'Lyrics / Composer / Mix', name: 'Abhishek Saha' },
        { role: 'Rap', name: 'Yash' },
        { role: 'Directed By', name: 'Amit Chakraborty' },
        { role: 'Executive Producer', name: 'Bipasha Saha' },
        { role: 'Cinematography & Color', name: 'Rishi Dhar' },
        { role: 'Editing', name: 'Avirup Biswas' },
        { role: 'Makeup', name: 'Ratna Das' }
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
              src: 'assets/portfolio/o-sajan/photography/o-sajan-01.webp',
              thumb: 'assets/portfolio/o-sajan/thumbnails/o-sajan-01-sm.webp',
              caption: 'Rooftop garden duo framed on stone seating against bamboo greenery',
              alt: 'Editorial duo seated on a grey stone garden bench beneath blue sky'
            },
            {
              src: 'assets/portfolio/o-sajan/photography/o-sajan-02.webp',
              thumb: 'assets/portfolio/o-sajan/thumbnails/o-sajan-02-sm.webp',
              portrait: true,
              position: 'center 62%',
              caption: 'Full-length daylight terrace fashion portrait',
              alt: 'Vertical garden terrace portrait showing both leads beneath open blue sky'
            },
            {
              src: 'assets/portfolio/o-sajan/photography/o-sajan-03.webp',
              thumb: 'assets/portfolio/o-sajan/thumbnails/o-sajan-03-sm.webp',
              portrait: true,
              position: 'center 78%',
              caption: 'Close rooftop gaze above the blurred city horizon',
              alt: 'Close romantic profile portrait of both leads with soft city skyline behind'
            }
          ]
        }
      ],
      assetNote: 'Credits verified directly from the end-credit cards in O Sajan Final.mp4 (originally released under our legacy banner, Montage Studios Production). Local web film is kept outside Git — host externally before production deploy. Confirm release year and shoot location before publishing.',
      relatedIds: ['duet-saree', 'moyna', 'sonar-bangla']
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
