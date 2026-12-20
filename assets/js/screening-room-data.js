/* =========================================================
   RED SWITCH — SCREENING ROOM PROJECT CATALOG
   Single structured source of truth for work.html & project.html.
   NOTE: Only verified studio details and real repository assets are
   listed here. No unverified clients, crew roles, awards, or years
   are fabricated. Fields requiring owner confirmation are omitted
   or marked clearly in assetNote for review before production.
   ========================================================= */

(function (global) {
  'use strict';

  var CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'films-motion', label: 'Motion' },
    { id: 'photography', label: 'Stills' },
    { id: 'campaigns', label: 'Campaigns' },
    { id: 'bts', label: 'BTS' },
    { id: 'experiments', label: 'Experiments' }
  ];

  var PROJECTS = [
    {
      id: 'duet-saree',
      indexLabel: '01',
      title: 'Duet Saree',
      categoryLabel: 'Fashion / Saree Editorial',
      classification: 'Film + 9 Studio Portraits',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography', 'campaigns'],
      layoutSpan: 'span-lead',
      aspect: '2 / 3',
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
        sizes: '(max-width: 768px) 100vw, 33vw',
        width: 900,
        height: 1600,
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
      relatedIds: ['heritage-saree-series', 'crimson-portrait-study', 'yash-visual-film']
    },
    {
      id: 'yash-visual-film',
      indexLabel: '02',
      title: 'Yash — Selected Frames',
      categoryLabel: 'Film Stills / Music Visuals',
      classification: 'Verified Production Stills',
      contentMode: 'photography-only',
      categories: ['films-motion', 'photography', 'experiments'],
      layoutSpan: 'span-lead',
      aspect: '16 / 10',
      year: null,
      location: 'On Location',
      pullQuote: 'Candlelight, woodland shadow, and coastal twilight held in quiet widescreen balance.',
      shortDescription:
        'A curated sequence of widescreen narrative stills from the Yash production archive — low-key candlelight, woodland silhouettes, and coastal twilight frames.',
      description:
        'Selected from the 77-frame Yash archive held in the RED SWITCH visual library. Spanning candlelit interiors, dense woodland exteriors, chiaroscuro studio portraits, and dusk shoreline tableaux, the sequence highlights atmospheric lighting and restrained widescreen framing.',
      cover: {
        src: 'yash/yash_60.webp',
        srcset: 'yash/yash_60.webp 1200w',
        sizes: '(max-width: 768px) 100vw, 66vw',
        width: 1200,
        height: 675,
        scopeCrop: true,
        alt: 'Silhouette holding a warm lantern inside dark woodland — Yash film still'
      },
      heroImage: {
        src: 'yash/yash_10.webp',
        position: 'center 42%',
        scopeCrop: true,
        alt: 'Dusk silhouette on an open shoreline with dark box prop — Yash film still'
      },
      video: null,
      productionDetails: [
        { label: 'Format', value: 'Widescreen Stills (1200×675 WebP)' },
        { label: 'Archive Depth', value: '77 Frames (12 Curated Here)' },
        { label: 'Origin', value: 'RED SWITCH Production Archive' },
        { label: 'Media Status', value: 'Final Stills · Master Video Pending Link' }
      ],
      credits: [
        { role: 'Production House', name: 'RED SWITCH' },
        { role: 'Archive Label', name: 'Yash Series' }
      ],
      sections: [
        {
          id: 'stills',
          label: 'Selected Stills',
          eyebrow: '01 // Sequence',
          title: 'Widescreen Narrative Stills',
          copy: 'Twelve frames selected across the interior, woodland, portrait, and coastal chapters of the Yash archive. Click any frame to inspect full-screen.',
          type: 'gallery',
          scopeCrop: true,
          items: [
            { src: 'yash/yash_60.webp', caption: 'Lantern passage — low-key woodland study', alt: 'Figure holding a warm lantern in dark woods' },
            { src: 'yash/yash_50.webp', caption: 'Shoreline dusk — wide horizon framing', alt: 'Figure in overcoat with briefcase on twilight beach' },
            { src: 'yash/yash_20.webp', caption: 'Candlelit table — practical tungsten light', alt: 'Man lighting cigarette by candlelight' },
            { src: 'yash/yash_75.webp', caption: 'Dual portrait — chiaroscuro contrast study', alt: 'Two figures lit softly against pure black backdrop' },
            { src: 'yash/yash_10.webp', caption: 'Last light — coastal silhouette', alt: 'Figure arching back toward setting sun on shoreline' },
            { src: 'yash/yash_25.webp', caption: 'Sea breeze — natural daylight close-up', alt: 'Portrait of woman by open sea in soft afternoon light' },
            { src: 'yash/yash_37.webp', caption: 'Into the thicket — overcast forest tone', alt: 'Figure in long coat framed by leafless woodland branches' },
            { src: 'yash/yash_55.webp', caption: 'Lantern close — warm-cool separation', alt: 'Low-key close portrait beside ornate glowing lantern' },
            { src: 'yash/yash_68.webp', caption: 'Shadow study — single-source portrait', alt: 'Portrait emerging from total darkness with rim light' },
            { src: 'yash/yash_15.webp', caption: 'Inverted shore — experimental angle', alt: 'Overhead inverted portrait lying on rippled sand' },
            { src: 'yash/yash_30.webp', caption: 'Tide line — muted teal color grade', alt: 'Woman standing waist-deep in calm coastal water' },
            { src: 'yash/yash_0.webp', caption: 'Empty shore — minimalist wide frame', alt: 'Figure standing beside wooden chair on misty flat beach' }
          ]
        }
      ],
      galleryLink: {
        label: 'View All 77 Frames in Visual Gallery',
        href: 'visual-gallery.html'
      },
      assetNote: 'Final stills verified in repository (yash/). External master film link can be attached here once provided by the producer.',
      relatedIds: ['studio-sessions-bts', 'crimson-portrait-study', 'heritage-saree-series']
    },
    {
      id: 'crimson-portrait-study',
      indexLabel: '03',
      title: 'Nocturne in Crimson',
      categoryLabel: 'Photography / Editorial',
      classification: 'Editorial Portrait Study',
      contentMode: 'photography-only',
      categories: ['photography', 'campaigns'],
      layoutSpan: 'span-portrait',
      aspect: '2 / 3',
      year: null,
      location: 'Studio',
      pullQuote: 'Metallic drapery, emerald stone, and crimson roses isolated in pure stillness.',
      shortDescription:
        'Controlled dark-backdrop portrait photography centering metallic silk drapery, fine jewelry detail, and a single cluster of deep crimson roses.',
      description:
        'A studio portrait study isolating specular textures and warm skin tones against pure negative space. Built around minimal lighting geometry and restrained color contrast.',
      cover: {
        src: 'assets/images/sr/photo3-800.webp',
        srcset: 'assets/images/sr/photo3-800.webp 800w, Photo3.webp 1280w',
        sizes: '(max-width: 768px) 100vw, 33vw',
        width: 800,
        height: 1200,
        alt: 'Dark-studio portrait wearing emerald-tone jewelry holding deep red roses'
      },
      heroImage: {
        src: 'Photo3.webp',
        position: 'center 24%',
        alt: 'Dark-studio high-jewelry portrait with crimson roses'
      },
      video: null,
      productionDetails: [
        { label: 'Format', value: 'Editorial Portrait (1280×1920 WebP)' },
        { label: 'Medium', value: 'Still Photography' },
        { label: 'Setting', value: 'Low-Key Studio' },
        { label: 'Client / Year', value: 'Unverified — Studio Archive' }
      ],
      credits: [
        { role: 'Production House', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'stills',
          label: 'Editorial Plate',
          eyebrow: '01 // Plate',
          title: 'Studio Portrait',
          copy: 'High-contrast portrait frame from the studio editorial archive. Additional selects from this shoot can be added when released.',
          type: 'gallery',
          items: [
            { src: 'Photo3.webp', caption: 'Primary studio portrait — low-key drapery and roses', alt: 'Dark-studio portrait holding red roses with fine jewelry' }
          ]
        }
      ],
      assetNote: 'Single frame currently in repository (Photo3.webp). Confirm client credit, release year, and any additional selects.',
      relatedIds: ['heritage-saree-series', 'resort-daylight', 'yash-visual-film']
    },
    {
      id: 'heritage-saree-series',
      indexLabel: '04',
      title: 'Calcutta Doorways',
      categoryLabel: 'Fashion / Heritage Campaign',
      classification: 'Mixed-Media Saree Series',
      contentMode: 'mixed-media',
      categories: ['photography', 'campaigns', 'films-motion'],
      layoutSpan: 'span-editorial-sm',
      aspect: '4 / 5',
      year: null,
      location: 'Kolkata',
      pullQuote: 'Woven color framed against lime-washed doorways and late afternoon brick.',
      shortDescription:
        'Heritage Indian textile portraiture and short-form motion set against weathered pastel doorways, terracotta plaster, and sunlit alleys.',
      description:
        'A mixed-media editorial series pairing contemporary saree styling with the color palette and architectural texture of older city facades — delivered across vertical motion and crisp still frames.',
      cover: {
        src: 'assets/images/sr/photo2-800.webp',
        srcset: 'assets/images/sr/photo2-800.webp 800w, Photo2.webp 1280w',
        sizes: '(max-width: 768px) 100vw, 42vw',
        width: 800,
        height: 1200,
        alt: 'Woman in pink and marigold saree seated before a weathered cyan wooden doorway'
      },
      heroImage: {
        src: 'Photo2.webp',
        position: 'center 76%',
        alt: 'Heritage saree portrait in front of pastel cyan doorway'
      },
      video: {
        src: 'assets/videos/saree2.mp4',
        poster: 'assets/images/sr/saree-1000.webp',
        preview: true,
        label: 'Saree Motion Preview',
        aspect: '9 / 16'
      },
      productionDetails: [
        { label: 'Format', value: 'Motion Reel + Vertical Stills' },
        { label: 'Video File', value: 'saree2.mp4 (1.01 MB)' },
        { label: 'Location Cue', value: 'Kolkata Architectural Exteriors' },
        { label: 'Client / Year', value: 'Unverified — Confirm Before Publish' }
      ],
      credits: [
        { role: 'Production House', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'film',
          label: 'Motion Reel',
          eyebrow: '01 // Motion',
          title: 'Heritage Saree Motion Study',
          copy: 'Vertical motion cut paired with the location still sequence. Plays muted only on user action — click play to view with native controls.',
          type: 'video'
        },
        {
          id: 'stills',
          label: 'Campaign Stills',
          eyebrow: '02 // Stills',
          title: 'Location Portraits',
          copy: 'Three natural-light frames pairing rich silk drapes with distressed lime-washed doorways and warm brick textures.',
          type: 'gallery',
          items: [
            { src: 'Photo2.webp', caption: 'Cyan doorway — magenta and marigold drape', alt: 'Woman in magenta saree seated before pastel blue doorway' },
            { src: 'Photo5.webp', caption: 'Sunlit wall — teal weave and dark eyewear', alt: 'Portrait in teal saree beside weathered wall with painted leaves' },
            { src: 'assets/images/sr/saree-1000.webp', caption: 'Close framing — heritage texture and bangles', alt: 'Saree portrait close crop with dark sunglasses and bangles' }
          ]
        }
      ],
      assetNote: 'Replaces mismatched legacy labels on work.html. Confirm brand/client name, talent credits, and shoot year before client-facing release.',
      relatedIds: ['crimson-portrait-study', 'studio-sessions-bts', 'resort-daylight']
    },
    {
      id: 'studio-sessions-bts',
      indexLabel: '05',
      title: 'Inside the Red Light',
      categoryLabel: 'Behind the Scenes / Studio',
      classification: 'Behind the Scenes & Studio Reel',
      contentMode: 'mixed-media',
      categories: ['bts', 'films-motion'],
      layoutSpan: 'span-wide',
      aspect: '16 / 10',
      year: null,
      location: 'Studio Floor',
      pullQuote: 'The quiet choreography of light, lens, and crew before the slate drops.',
      shortDescription:
        'Unfiltered studio floor documentation — lighting tests, styling adjustments, wireless follow-focus checks, and crew choreography bathed in crimson gel.',
      description:
        'A transparent look at how RED SWITCH operates inside the cyclorama: lean crew footprint, intentional red-accent key lighting, rapid styling turnarounds, and camera movement rehearsed directly on set.',
      cover: {
        src: 'assets/images/sr/studio-bts-1200.webp',
        srcset: 'assets/images/sr/studio-bts-800.webp 800w, assets/images/sr/studio-bts-1200.webp 1200w',
        sizes: '(max-width: 768px) 100vw, 58vw',
        width: 1200,
        height: 1040,
        alt: 'RED SWITCH crew working on a red-lit studio cyclorama with a model in a crimson silk gown'
      },
      heroImage: {
        src: 'assets/images/sr/studio-bts-1200.webp',
        alt: 'Behind the scenes on the red-lit studio set'
      },
      video: {
        src: 'About 1.mp4',
        poster: 'assets/images/sr/studio-bts-1200.webp',
        preview: false,
        label: 'Studio Motion Reel',
        aspect: '16 / 9'
      },
      productionDetails: [
        { label: 'Format', value: 'Studio Reel + BTS Still' },
        { label: 'Setting', value: 'Cyclorama Studio Stage' },
        { label: 'Video Source', value: 'Existing Studio Reel (About 1.mp4)' },
        { label: 'Asset Note', value: 'WebP Still Optimized (1.9 MB → 83 KB)' }
      ],
      credits: [
        { role: 'Production House', name: 'RED SWITCH' },
        { role: 'Documentation', name: 'Studio Unit' }
      ],
      sections: [
        {
          id: 'film',
          label: 'Studio Reel',
          eyebrow: '01 // Motion',
          title: 'On-Set Studio Reel',
          copy: 'Existing repository studio reel presented with full controls and poster frame. External HD streaming host recommended before final launch.',
          type: 'video'
        },
        {
          id: 'bts',
          label: 'Behind the Scenes',
          eyebrow: '02 // Set Still',
          title: 'Floor Lighting & Styling Prep',
          copy: 'Crew blocking and crimson gel balance on the studio cyclorama prior to rolling.',
          type: 'gallery',
          items: [
            { src: 'assets/images/sr/studio-bts-1200.webp', caption: 'Crimson strobe test with styling and camera crew on set', alt: 'Production crew adjusting red gown under crimson studio lighting' }
          ]
        }
      ],
      assetNote: 'About 1.mp4 is an existing tracked 11.8 MB file. Recommend hosting masters externally (Vimeo/YouTube/Cloudflare Stream) and adding additional BTS stills.',
      relatedIds: ['yash-visual-film', 'heritage-saree-series', 'midnight-elixir']
    },
    {
      id: 'midnight-elixir',
      indexLabel: '06',
      title: 'After Hours — Hospitality',
      categoryLabel: 'Hospitality / Motion Study',
      classification: 'Video-Only Visual Study',
      contentMode: 'video-only',
      categories: ['films-motion', 'campaigns'],
      layoutSpan: 'span-third',
      aspect: '4 / 5',
      year: null,
      location: 'Studio',
      pullQuote: 'Hard crimson light, refracted glass, and slow-burn nocturnal pacing.',
      shortDescription:
        'High-saturation crimson glassware and slow-burn silhouette pacing crafted as a hospitality and beverage motion study.',
      description:
        'A focused single-reel study examining how hard directional red light, rim highlight refraction, and tight macro framing hold viewer attention across social and vertical brand formats.',
      cover: {
        src: 'assets/images/sr/luxury-736.webp',
        srcset: 'assets/images/sr/luxury-736.webp 736w',
        sizes: '(max-width: 768px) 100vw, 33vw',
        width: 736,
        height: 1313,
        alt: 'Close-up crimson-lit cocktail glass held against saturated red backdrop'
      },
      heroImage: {
        src: 'assets/images/sr/luxury-736.webp',
        alt: 'Crimson glassware hospitality visual study'
      },
      video: {
        src: 'assets/videos/luxury2.mp4',
        poster: 'assets/images/sr/luxury-736.webp',
        preview: true,
        label: 'Hospitality Motion Cut',
        aspect: '9 / 16'
      },
      productionDetails: [
        { label: 'Format', value: 'Video-Only Study (Vertical 9:16)' },
        { label: 'Video File', value: 'luxury2.mp4 (2.10 MB)' },
        { label: 'Category', value: 'Hospitality / Luxury Concept' },
        { label: 'Commission Status', value: 'Concept / Visual Study (Not Claimed as Client Work)' }
      ],
      credits: [
        { role: 'Curated By', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'film',
          label: 'Watch Film',
          eyebrow: '01 // Screening',
          title: 'Vertical Motion Cut',
          copy: 'Presented cleanly as a standalone video study demonstrating pacing, color temperature, and glassware lighting.',
          type: 'video'
        }
      ],
      assetNote: 'Previously labelled "Maison Veyra" on work.html. Presented honestly here as a Hospitality / Luxury visual study until commissioned credit is confirmed.',
      relatedIds: ['obsidian-scent', 'studio-sessions-bts', 'crimson-silk-motion']
    },
    {
      id: 'obsidian-scent',
      indexLabel: '07',
      title: 'Botanical Still — Product Study',
      categoryLabel: 'Product / Macro Motion',
      classification: 'Concept Visual Study',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'experiments'],
      layoutSpan: 'span-third',
      aspect: '4 / 5',
      year: null,
      location: 'Studio',
      pullQuote: 'Charred grain, deep pigment, and sculpted reflections studied in macro.',
      shortDescription:
        'Tactile fragrance tabletop direction balancing charred bark texture, crimson pigment dust, and sculpted glass reflections.',
      description:
        'A tabletop motion and still study exploring high-contrast product lighting and material texture. Flagged transparently as a concept study pending replacement of placeholder bottle photography.',
      cover: {
        src: 'assets/images/sr/product-736.webp',
        srcset: 'assets/images/sr/product-736.webp 736w',
        sizes: '(max-width: 768px) 100vw, 33vw',
        width: 736,
        height: 977,
        alt: 'Dark glass fragrance bottle resting on textured wood and crimson powder'
      },
      heroImage: {
        src: 'assets/images/sr/product-736.webp',
        alt: 'Crimson tabletop fragrance product study'
      },
      video: {
        src: 'assets/videos/product2.mp4',
        poster: 'assets/images/sr/product-736.webp',
        preview: true,
        label: 'Product Motion Study',
        aspect: '9 / 16'
      },
      productionDetails: [
        { label: 'Format', value: 'Vertical Motion + Still Frame' },
        { label: 'Video File', value: 'product2.mp4 (0.95 MB)' },
        { label: 'Status', value: 'Temporary Placeholder Label — Replace Before Final Launch' }
      ],
      credits: [
        { role: 'Curated By', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'film',
          label: 'Watch Film',
          eyebrow: '01 // Motion',
          title: 'Tabletop Product Cut',
          copy: 'Macro texture and lighting study for dark glass product storytelling.',
          type: 'video'
        },
        {
          id: 'stills',
          label: 'Study Plate',
          eyebrow: '02 // Still',
          title: 'Material Composition Frame',
          copy: 'Reference still pairing warm charred bark grain against deep red pigment.',
          type: 'gallery',
          items: [
            { src: 'assets/images/sr/product-736.webp', caption: 'Placeholder product still — swap with final client shoot before public campaign release', alt: 'Dark glass bottle surrounded by red pigment on dark wood' }
          ]
        }
      ],
      assetNote: 'REPLACE BEFORE PUBLIC LAUNCH: product.jpg contains synthetic placeholder label text. Swap with verified commercial product photography.',
      relatedIds: ['midnight-elixir', 'crimson-silk-motion', 'studio-sessions-bts']
    },
    {
      id: 'resort-daylight',
      indexLabel: '08',
      title: 'Greenhouse Daylight',
      categoryLabel: 'Photography / Resort Study',
      classification: 'Editorial Portrait Series',
      contentMode: 'photography-only',
      categories: ['photography', 'experiments'],
      layoutSpan: 'span-third',
      aspect: '4 / 5',
      year: null,
      location: 'Outdoor Location',
      pullQuote: 'Filtered daylight falling cleanly through palms onto translucent glass.',
      shortDescription:
        'Crisp natural-sunlight portraiture framed through dappled palm shadows, botanical greens, and translucent eyewear reflections.',
      description:
        'A two-frame daylight editorial contrasting the studio’s darker nocturnal work — demonstrating clean skin rendering and sharp directional sunlight control outdoors.',
      cover: {
        src: 'assets/images/sr/photo4-800.webp',
        srcset: 'assets/images/sr/photo4-800.webp 800w, Photo4.webp 1277w',
        sizes: '(max-width: 768px) 100vw, 33vw',
        width: 800,
        height: 1203,
        alt: 'Full-length resort editorial portrait framed by dappled sunlight and palm fronds'
      },
      heroImage: {
        src: 'Photo4.webp',
        alt: 'Daylight portrait framed by green palms'
      },
      video: null,
      productionDetails: [
        { label: 'Format', value: 'Natural Light Stills (WebP)' },
        { label: 'Frames', value: '2 Editorial Plates' },
        { label: 'Lighting', value: 'Available Daylight & Palm Diffuser' },
        { label: 'Client / Year', value: 'Unverified — Editorial Series' }
      ],
      credits: [
        { role: 'Production House', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'stills',
          label: 'Editorial Series',
          eyebrow: '01 // Plates',
          title: 'Daylight Portrait Frames',
          copy: 'Two matched compositions from the greenhouse/poolside editorial series.',
          type: 'gallery',
          items: [
            { src: 'Photo4.webp', caption: 'Full frame — dappled palm shadows and green geometry', alt: 'Woman standing among palm fronds in dappled sunlight wearing green sunglasses' },
            { src: 'Photo1.webp', caption: 'Tight portrait — eyewear highlight and shallow depth', alt: 'Close-up portrait with translucent green frames against soft green bokeh' }
          ]
        }
      ],
      assetNote: 'Previously mislabelled as "Veloura Fabrics" saree campaign on work.html. Presented accurately as a daylight editorial portrait study.',
      relatedIds: ['heritage-saree-series', 'crimson-portrait-study', 'yash-visual-film']
    },
    {
      id: 'crimson-silk-motion',
      indexLabel: '09',
      title: 'Signal Red — Texture & Motion',
      categoryLabel: 'Experimental / Brand Loop',
      classification: 'Experimental Motion Texture',
      contentMode: 'mixed-media',
      categories: ['experiments', 'films-motion'],
      layoutSpan: 'span-banner',
      aspect: '21 / 9',
      year: null,
      location: 'Studio Post',
      pullQuote: 'Fluid grain and tonal motion engineered for the studio’s opening moments.',
      shortDescription:
        'An atmospheric brand-surface experiment blending grain, crimson-to-cream fluid folds, and ambient looping motion from the studio hero reel.',
      description:
        'Developed as part of the RED SWITCH visual identity language — pairing silk-like red and cream tonal transitions with subtle looping motion built for title sequences, stage backdrops, and web openings.',
      cover: {
        src: 'assets/images/sr/silk-736.webp',
        srcset: 'assets/images/sr/silk-736.webp 736w',
        sizes: '100vw',
        width: 736,
        height: 1308,
        alt: 'Abstract silk texture blending deep RED SWITCH crimson into warm cream grain'
      },
      heroImage: {
        src: 'assets/images/sr/silk-736.webp',
        alt: 'Crimson and cream abstract texture plate'
      },
      video: {
        src: 'bg.mp4',
        poster: 'assets/images/sr/silk-736.webp',
        preview: true,
        label: 'Ambient Motion Loop',
        aspect: '16 / 9'
      },
      productionDetails: [
        { label: 'Format', value: 'Looping Motion (bg.mp4) + Texture Plate' },
        { label: 'Palette', value: '#DC0915 Red · #F9EFE9 Cream · #000000 Black' },
        { label: 'Classification', value: 'Internal Visual R&D / Experiment' }
      ],
      credits: [
        { role: 'Created By', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'film',
          label: 'Ambient Loop',
          eyebrow: '01 // Motion',
          title: 'Background Showreel Loop',
          copy: 'Lightweight muted motion loop (1.57 MB) powering the Screening Room opening.',
          type: 'video'
        },
        {
          id: 'stills',
          label: 'Texture Plate',
          eyebrow: '02 // Surface',
          title: 'Crimson & Cream Study',
          copy: 'Original brand gradient grain plate preserved from the RED SWITCH launch assets.',
          type: 'gallery',
          items: [
            { src: 'assets/images/sr/silk-736.webp', caption: 'Fluid crimson-cream tonal study with film grain', alt: 'Abstract red and warm cream textured gradient' }
          ]
        }
      ],
      assetNote: 'Internal brand identity loop & texture study. Not a client commission.',
      relatedIds: ['yash-visual-film', 'studio-sessions-bts', 'midnight-elixir']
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
    var idx = PROJECTS.findIndex(function (p) { return p.id === id; });
    if (idx === -1) return { prev: null, next: null };
    return {
      prev: PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length],
      next: PROJECTS[(idx + 1) % PROJECTS.length]
    };
  }

  function filterProjects(filterId) {
    if (!filterId || filterId === 'all') return PROJECTS.slice();
    return PROJECTS.filter(function (p) {
      return Array.isArray(p.categories) && p.categories.indexOf(filterId) !== -1;
    });
  }

  function getRelatedProjects(project) {
    if (!project || !Array.isArray(project.relatedIds)) return [];
    return project.relatedIds
      .map(getProjectById)
      .filter(Boolean);
  }

  var api = {
    CATEGORIES: CATEGORIES,
    PROJECTS: PROJECTS,
    getProjectById: getProjectById,
    getAdjacentProjects: getAdjacentProjects,
    filterProjects: filterProjects,
    getRelatedProjects: getRelatedProjects
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.RS_SCREENING_ROOM = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
