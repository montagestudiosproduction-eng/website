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
        { label: 'Photography', value: '9 Studio Portraits (1024×1536 WebP)' }
      ],
      notes: null,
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
      relatedIds: ['moyna', 'bawali-farm-house', 'o-sajan']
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
        { label: 'Photography', value: '8 Production Portraits (WebP)' }
      ],
      notes: null,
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
      relatedIds: ['duet-saree', 'bawali-farm-house', 'o-sajan']
    },
    {
      id: 'bawali-farm-house',
      indexLabel: '03',
      title: 'Bawali Farm House',
      categoryLabel: 'Hotel Commercial / Hospitality Film',
      classification: 'Hospitality Film + 7 Architectural Stills',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography', 'campaigns'],
      year: null,
      location: null,
      notes: null,
      pullQuote: 'Bougainvillea over still water, timber verandas, and unhurried dining framed for the guest’s arrival.',
      shortDescription:
        'A hospitality commercial and architectural still series capturing shaded garden pavilions, poolside dining, guest rooms, and traditional thali and evening table service.',
      description:
        'Filmed as a slow, sensory walk-through of the property, Bawali Farm House moves from a painted café facade and arched white villa entrance into guest rooms, wrought-iron stairwells, garden fountains, and both traditional brass-thali lunches and evening dining inside the glass-walled circular restaurant. Seven architectural photographs pair dense foliage, terracotta trim, timber verandas, and the bougainvillea-framed curved pool.',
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
        alt: 'Bawali Farm House curved timber-deck pool shaded by blooming bougainvillea vines'
      },
      video: {
        src: 'assets/portfolio/sonar-bangla/film/sonar-bangla.mp4',
        poster: 'assets/portfolio/sonar-bangla/film/poster.webp',
        duration: '2:20',
        preview: false,
        localOnly: true,
        label: 'Bawali Farm House — Hospitality Film (1920×1080)',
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
      assetNote: 'Source video file is Bawali WEB.mp4 (612.67 MB master; transcoded 39.34 MB local preview kept outside Git). Confirm official property location, release year, and client/crew credits before public release.',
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
        { label: 'Photography', value: '3 Rooftop & Garden Portraits (WebP)' }
      ],
      notes: null,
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
      relatedIds: ['duet-saree', 'moyna', 'bawali-farm-house']
    },
    {
      id: 'tenxu',
      indexLabel: '05',
      title: 'TENxU',
      categoryLabel: 'Footwear / Shoe Brand',
      classification: '2 Vertical Brand Films (Video Only)',
      contentMode: 'video-only',
      categories: ['films-motion', 'campaigns'],
      year: null,
      location: 'Kolkata',
      notes: null,
      pullQuote: 'Street asphalt, yellow-and-blue city buses, metro stairs, and everyday motion built around the stride.',
      shortDescription:
        'A two-part vertical brand campaign following TENxU footwear through Kolkata streets, metro gates, local markets, and park landmarks.',
      description:
        'Shot on location across Kolkata, TENxU pairs a 64-second main film with a punchy 30-second teaser anchored on street movement and everyday wearability. Quick low-angle stride cuts move past city buses, elevated metro lines, bustling market lanes, and Victoria Memorial gates — closing on the jersey slogan visible in frame: “Never stop playing.”',
      cover: {
        src: 'assets/portfolio/tenxu/cover/cover-card.webp',
        srcset: 'assets/portfolio/tenxu/thumbnails/cover-sm.webp 540w, assets/portfolio/tenxu/cover/cover-card.webp 800w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 800,
        height: 1422,
        contain: true,
        alt: 'Low-angle stride frame wearing TENxU sneakers crossing a Kolkata street beside a classic blue-and-yellow bus'
      },
      heroImage: {
        src: 'assets/portfolio/tenxu/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'TENxU footwear walking across city asphalt beside a Kolkata bus'
      },
      video: {
        src: 'assets/portfolio/tenxu/film/tenxu-final.mp4',
        poster: 'assets/portfolio/tenxu/film/poster.webp',
        duration: '1:04',
        preview: false,
        localOnly: true,
        label: 'TENxU — Main Campaign Film (1080×1920)',
        aspect: '9 / 16'
      },
      extraVideos: [
        {
          heading: 'Teaser Cut',
          src: 'assets/portfolio/tenxu/film/tenxu-teaser.mp4',
          poster: 'assets/portfolio/tenxu/film/poster-teaser.webp',
          duration: '0:30',
          localOnly: true,
          label: 'TENxU — Street Teaser (1080×1920)',
          aspect: '9 / 16'
        }
      ],
      productionDetails: [
        { label: 'Format', value: '2 Vertical Brand Films (Video Only)' },
        { label: 'Main Film', value: '1080×1920 · 64.4s MP4 (9:16)' },
        { label: 'Teaser Cut', value: '1080×1920 · 29.8s MP4 (9:16)' },
        { label: 'Stills Supplied', value: 'None (Video-Only Entry)' }
      ],
      credits: [
        { role: 'Production', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'film',
          label: 'The Film',
          type: 'video'
        }
      ],
      assetNote: 'Video-only campaign entry (TenXu Final.mp4 503.68 MB + TenXu Teaser.mp4 235 MB masters transcoded to gitignored local previews). Confirm release year, featured talent, and client/crew credits before publishing.',
      relatedIds: ['alcrest-metals', 'nocture-in-midnight', 'duet-saree']
    },
    {
      id: 'nocture-in-midnight',
      indexLabel: '06',
      title: 'Nocture In Midnight',
      categoryLabel: 'Jewellery / Brand Campaign',
      classification: '2 Vertical Films + 12 Studio Portraits',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography', 'campaigns'],
      year: null,
      location: null,
      notes: null,
      pullQuote: 'Champagne silk, crimson roses, ivory tailoring, and emerald stone set strictly against deep midnight.',
      shortDescription:
        'A dark-ground luxury jewellery campaign combining two vertical motion reels with twelve medium-format studio portraits across two styling chapters.',
      description:
        'Nocture In Midnight frames emerald-and-diamond statement chokers, drop earrings, cuffs, and rings against deep black studio backdrops. Two distinct chapters — a shimmering champagne drape paired with crimson roses and a sculptural ivory blazer under directional key light — are supported by two vertical campaign reels highlighting close-up sparkle, hand gestures, and prism light shifts.',
      cover: {
        src: 'assets/portfolio/nocture-in-midnight/cover/cover-card.webp',
        srcset: 'assets/portfolio/nocture-in-midnight/thumbnails/cover-sm.webp 540w, assets/portfolio/nocture-in-midnight/cover/cover-card.webp 900w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 900,
        height: 1125,
        contain: true,
        alt: 'Studio jewellery portrait holding crimson roses in champagne woven drape wearing emerald-and-diamond choker against deep black'
      },
      heroImage: {
        src: 'assets/portfolio/nocture-in-midnight/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'Nocture In Midnight lead jewellery campaign portrait against black backdrop'
      },
      video: {
        src: 'assets/portfolio/nocture-in-midnight/film/nocture-j2.mp4',
        poster: 'assets/portfolio/nocture-in-midnight/film/poster-j2.webp',
        duration: '0:24',
        preview: false,
        localOnly: true,
        label: 'Nocture In Midnight — Reel 01 (J2, 1080×1920)',
        aspect: '9 / 16'
      },
      extraVideos: [
        {
          heading: 'Campaign Reel 02',
          src: 'assets/portfolio/nocture-in-midnight/film/nocture-j1.mp4',
          poster: 'assets/portfolio/nocture-in-midnight/film/poster-j1.webp',
          duration: '0:11',
          localOnly: true,
          label: 'Nocture In Midnight — Reel 02 (J1, 1080×1920)',
          aspect: '9 / 16'
        }
      ],
      productionDetails: [
        { label: 'Format', value: '2 Vertical Reels + 12 Studio Stills' },
        { label: 'Film Spec', value: '1080×1920 · 23.6s & 11.0s (9:16)' },
        { label: 'Photography', value: '12 Unique Medium-Format WebP Stills' },
        { label: 'Duplicates Skipped', value: 'MID_0708-2.jpg & MID_0860-2.jpg' }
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
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-01.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-01-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 01 — Champagne drape, crimson roses & emerald choker', alt: 'Dark-ground portrait in champagne drape holding red roses with emerald statement necklace' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-02.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-02-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 01 — Eyes closed studio poise', alt: 'Close dark-studio portrait showcasing emerald necklace and chandelier earrings' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-03.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-03-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 01 — Hand-to-chin ring & bangle study', alt: 'Portrait highlighting diamond bangles and emerald rings against black' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-04.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-04-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 01 — Gesture study under sculpted rim light', alt: 'Sculpted-light jewellery portrait with raised hand' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-05.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-05-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 01 — Over-shoulder gaze with rose bouquet', alt: 'Three-quarter jewellery editorial portrait with sculpted belt' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-06.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-06-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 01 — Soft halo spotlight close framing', alt: 'Close smiling jewellery portrait against subtle circular halo background' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-07.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-07-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 01 — Adjusting the statement necklace', alt: 'Portrait focusing on emerald collar necklace and rings' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-08.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-08-sm.webp', portrait: true, position: 'center 18%', caption: 'Chapter 02 — Ivory tailored blazer with chunky cuffs', alt: 'High-contrast studio portrait in crisp white blazer and statement bangles' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-09.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-09-sm.webp', portrait: true, position: 'center 20%', caption: 'Chapter 02 — Layered pendant & blazer silhouette', alt: 'Tailored white suit portrait highlighting layered necklace' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-10.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-10-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 02 — Profile framing highlighting bracelets & rings', alt: 'Profile studio portrait showing stacked bracelets against black' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-11.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-11-sm.webp', portrait: true, position: 'center 22%', caption: 'Chapter 02 — Alternate high-contrast ivory blazer frame', alt: 'Dramatic studio jewellery frame with tilted chin and cuff details' },
            { src: 'assets/portfolio/nocture-in-midnight/photography/nocture-12.webp', thumb: 'assets/portfolio/nocture-in-midnight/thumbnails/nocture-12-sm.webp', portrait: true, position: 'center 20%', caption: 'Chapter 02 — Intimate resting-hand close-up', alt: 'Close dark portrait featuring statement gemstone ring and bracelet' }
          ]
        }
      ],
      assetNote: 'Two duplicate source files (MID_0708-2.jpg & MID_0860-2.jpg) were skipped cleanly. Local web videos are gitignored — host externally before production deploy. Confirm jewellery brand/client name, talent credits, and shoot year before publishing.',
      relatedIds: ['duet-saree', 'tenxu', 'alcrest-metals']
    },
    {
      id: 'na-kache-eso-na',
      indexLabel: '07',
      title: 'Na Kache Eso NA',
      categoryLabel: 'Music Video',
      classification: 'Music Video (4K) + 5 Garden Portraits',
      contentMode: 'mixed-media',
      categories: ['films-motion', 'photography'],
      year: null,
      location: null,
      notes: null,
      pullQuote: 'Green courtyards, sudden rain, shell earrings catching daylight, and quiet night lights.',
      shortDescription:
        'A 4-minute romantic music video drifting through tropical greenery, monsoon showers, and lantern-lit night frames, accompanied by five garden portraits.',
      description:
        'Set across rain-softened courtyards and lush tropical gardens, Na Kache Eso NA follows a tender romantic story from quiet daylight arrivals and shell-earring macro details through hesitant glances beside doorways into glowing night embraces beneath string lights. Five companion portraits capture the same garden atmosphere and effortless chemistry in both daylight and falling rain.',
      cover: {
        src: 'assets/portfolio/na-kache-eso-na/cover/cover-card.webp',
        srcset: 'assets/portfolio/na-kache-eso-na/thumbnails/cover-sm.webp 640w, assets/portfolio/na-kache-eso-na/cover/cover-card.webp 1200w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 1200,
        height: 800,
        contain: true,
        alt: 'Two leads holding hands amidst dense tropical green garden foliage in Na Kache Eso NA'
      },
      heroImage: {
        src: 'assets/portfolio/na-kache-eso-na/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'Na Kache Eso NA lush green garden duo holding hands'
      },
      video: {
        src: 'assets/portfolio/na-kache-eso-na/film/na-kache-eso-na.mp4',
        poster: 'assets/portfolio/na-kache-eso-na/film/poster.webp',
        duration: '4:14',
        preview: false,
        localOnly: true,
        label: 'Na Kache Eso NA — Music Video (1080p web master from 4K)',
        aspect: '16 / 9'
      },
      productionDetails: [
        { label: 'Format', value: 'Music Video (4:14) + 5 Stills' },
        { label: 'Source Master', value: '3840×2160 (4K) · 253.9s (24 fps)' },
        { label: 'Photography', value: '5 Garden & Rain Portraits (WebP)' }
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
            { src: 'assets/portfolio/na-kache-eso-na/photography/na-kache-01.webp', thumb: 'assets/portfolio/na-kache-eso-na/thumbnails/na-kache-01-sm.webp', position: 'center 25%', caption: 'Hand-in-hand pause amid dense green foliage', alt: 'Couple holding hands in lush green garden' },
            { src: 'assets/portfolio/na-kache-eso-na/photography/na-kache-02.webp', thumb: 'assets/portfolio/na-kache-eso-na/thumbnails/na-kache-02-sm.webp', position: 'center 22%', caption: 'Playful side-by-side daylight garden frame', alt: 'Playful outdoor portrait of both leads surrounded by greenery' },
            { src: 'assets/portfolio/na-kache-eso-na/photography/na-kache-03.webp', thumb: 'assets/portfolio/na-kache-eso-na/thumbnails/na-kache-03-sm.webp', portrait: true, position: 'center 25%', caption: 'Solo portrait framed beneath arched palm leaves', alt: 'Vertical portrait under tropical palms' },
            { src: 'assets/portfolio/na-kache-eso-na/photography/na-kache-04.webp', thumb: 'assets/portfolio/na-kache-eso-na/thumbnails/na-kache-04-sm.webp', portrait: true, position: 'center 28%', caption: 'Quiet smile in falling monsoon rain', alt: 'Vertical portrait standing in tropical rain' },
            { src: 'assets/portfolio/na-kache-eso-na/photography/na-kache-05.webp', thumb: 'assets/portfolio/na-kache-eso-na/thumbnails/na-kache-05-sm.webp', portrait: true, position: 'center 22%', caption: 'Close face-to-face garden portrait', alt: 'Tender vertical couple portrait against green backdrop' }
          ]
        }
      ],
      assetNote: 'Transcoded from 630.45 MB 4K master (Arit NA Kache Eso Na.mp4) to gitignored 1080p local preview — host externally before production deploy. Confirm singer, lyrics/composer, director, cast/crew credits, year, and shoot location before publishing.',
      relatedIds: ['moyna', 'o-sajan', 'duet-saree']
    },
    {
      id: 'alcrest-metals',
      indexLabel: '08',
      title: 'Alcrest Metals',
      categoryLabel: 'Brand / Commercial Campaign',
      classification: '3 Vertical Commercial Films (Video Only)',
      contentMode: 'video-only',
      categories: ['films-motion', 'campaigns'],
      year: null,
      location: 'Kolkata',
      notes: null,
      pullQuote: 'Steel-framed arches, fluted glass sliders, and architectural lines shaped for modern interiors.',
      shortDescription:
        'A three-film vertical commercial campaign showcasing Alcrest Metals’ steel-framed glass doors, arched partitions, sliding wardrobes, and kitchen cabinetry.',
      description:
        'Built around architectural craftsmanship and everyday spatial flow, the Alcrest Metals campaign spans three vertical films: a hospitality commercial following a guest in crimson through tall arched steel-grid doors, a concise architectural teaser highlighting grid partitions and warm pendant light, and a daylight residential walkthrough showcasing sliding fluted-glass doors and aluminum-framed kitchen cabinetry.',
      cover: {
        src: 'assets/portfolio/alcrest-metals/cover/cover-card.webp',
        srcset: 'assets/portfolio/alcrest-metals/thumbnails/cover-sm.webp 540w, assets/portfolio/alcrest-metals/cover/cover-card.webp 800w',
        sizes: '(max-width: 768px) 100vw, 46vw',
        width: 800,
        height: 1067,
        contain: true,
        alt: 'Official Alcrest Metals campaign cover featuring a matte charcoal sliding aluminium window frame and tagline Upgrade Once, Enjoy For Years'
      },
      heroImage: {
        src: 'assets/portfolio/alcrest-metals/cover/cover-hero.webp',
        position: 'center center',
        contain: true,
        alt: 'Alcrest Metals campaign key visual showcasing premium aluminium doors and windows'
      },
      video: {
        src: 'assets/portfolio/alcrest-metals/film/alcrest-1.mp4',
        poster: 'assets/portfolio/alcrest-metals/film/poster-1.webp',
        duration: '0:53',
        preview: false,
        localOnly: true,
        label: 'Alcrest Metals — Hospitality Film (Al @ 1, 1080×1920)',
        aspect: '9 / 16'
      },
      extraVideos: [
        {
          heading: 'Commercial Film 02',
          src: 'assets/portfolio/alcrest-metals/film/alcrest-3.mp4',
          poster: 'assets/portfolio/alcrest-metals/film/poster-3.webp',
          duration: '0:51',
          localOnly: true,
          label: 'Alcrest Metals — Interior Film (Alcrest Ad 2, 1080×1920)',
          aspect: '9 / 16'
        },
        {
          heading: 'Brand Teaser',
          src: 'assets/portfolio/alcrest-metals/film/alcrest-2.mp4',
          poster: 'assets/portfolio/alcrest-metals/film/poster-2.webp',
          duration: '0:24',
          localOnly: true,
          label: 'Alcrest Metals — Teaser (AL @ 2, 1080×1920)',
          aspect: '9 / 16'
        }
      ],
      productionDetails: [
        { label: 'Format', value: '3 Vertical Commercials (Video Only)' },
        { label: 'Film Specs', value: '1080×1920 · 52.9s, 50.9s & 24.4s (9:16)' },
        { label: 'Brand Website', value: 'alcrestmetals.com (from end card)' },
        { label: 'Stills Supplied', value: 'None (Video-Only Entry)' }
      ],
      credits: [
        { role: 'Production', name: 'RED SWITCH' }
      ],
      sections: [
        {
          id: 'film',
          label: 'The Film',
          type: 'video'
        }
      ],
      assetNote: 'Video-only entry (3 vertical films transcoded from 237 MB total masters to gitignored local previews). End card confirms Kolkata (West Bengal 700100) and www.Alcrestmetals.com. Confirm release year and crew/talent credits before publishing.',
      relatedIds: ['tenxu', 'bawali-farm-house', 'nocture-in-midnight']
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
