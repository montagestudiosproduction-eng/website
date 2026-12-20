import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function loadCatalog() {
  const code = fs.readFileSync(path.join(ROOT, 'assets/js/screening-room-data.js'), 'utf8');
  const mod = { exports: {} };
  const ctx = vm.createContext({ module: mod, exports: mod.exports, window: {}, globalThis: {} });
  vm.runInContext(code, ctx);
  return mod.exports;
}

function assertLocalFile(relPath, label) {
  const clean = relPath.split('#')[0].split('?')[0];
  if (!clean || /^https?:\/\//i.test(clean) || /^mailto:/i.test(clean)) return;
  const abs = path.join(ROOT, clean);
  assert.ok(fs.existsSync(abs), `Missing local asset for ${label}: ${relPath} (${abs})`);
}

test('screening-room-data: contains all 8 verified real projects with zero BTS and empty Notes ready', () => {
  const catalog = loadCatalog();
  assert.equal(catalog.PROJECTS.length, 8, 'Expected 8 real projects');
  assert.equal(
    catalog.PROJECTS.map((p) => p.id).join(','),
    'duet-saree,moyna,bawali-farm-house,o-sajan,tenxu,nocture-in-midnight,na-kache-eso-na,alcrest-metals'
  );
  assert.equal(catalog.getProjectById('sonar-bangla'), null, 'Old slug sonar-bangla must be replaced');

  assert.equal(catalog.getProjectById('tenxu').title, 'TENxU');
  assert.equal(catalog.getProjectById('tenxu').contentMode, 'video-only');
  assert.equal(catalog.getProjectById('tenxu').extraVideos.length, 1);

  assert.equal(catalog.getProjectById('nocture-in-midnight').title, 'Nocture In Midnight');
  assert.equal(catalog.getProjectById('nocture-in-midnight').sections.find((s) => s.type === 'gallery').items.length, 12);
  assert.equal(catalog.getProjectById('nocture-in-midnight').extraVideos.length, 1);

  assert.equal(catalog.getProjectById('na-kache-eso-na').title, 'Na Kache Eso NA');
  assert.equal(catalog.getProjectById('na-kache-eso-na').sections.find((s) => s.type === 'gallery').items.length, 5);

  assert.equal(catalog.getProjectById('alcrest-metals').title, 'Alcrest Metals');
  assert.equal(catalog.getProjectById('alcrest-metals').contentMode, 'video-only');
  assert.equal(catalog.getProjectById('alcrest-metals').extraVideos.length, 2);

  // Global checks: zero BTS sections/rows, no Sonar Bangla title text, notes default null (no invented placeholders)
  for (const p of catalog.PROJECTS) {
    assert.ok(!p.sections.some((s) => s.id === 'bts' || s.type === 'bts'), `${p.id} must not have BTS section`);
    assert.ok(!(p.productionDetails || []).some((d) => /bts/i.test(d.label)), `${p.id} must not have BTS detail row`);
    assert.equal(p.notes, null, `${p.id} notes must remain null until owner supplies real notes`);
    assert.ok(!/sonar bangla/i.test(p.title), `${p.id} title must not reference Sonar Bangla`);
    assert.ok(!/sonar bangla/i.test(p.description), `${p.id} description must not reference Sonar Bangla`);
    const adj = catalog.getAdjacentProjects(p.id);
    assert.ok(adj.prev && adj.prev.id !== p.id);
    assert.ok(adj.next && adj.next.id !== p.id);
    const rel = catalog.getRelatedProjects(p);
    assert.equal(rel.length, 3);
    assert.ok(!rel.some((r) => r.id === p.id));
  }

  // Distinct descriptions & quotes per project
  assert.equal(new Set(catalog.PROJECTS.map((p) => p.shortDescription)).size, 8);
  assert.equal(new Set(catalog.PROJECTS.map((p) => p.pullQuote)).size, 8);

  // Verify project-view template globally guards BTS and supports hidden-when-empty Notes
  const pvJs = fs.readFileSync(path.join(ROOT, 'assets/js/project-view.js'), 'utf8');
  assert.ok(pvJs.includes("sec.id === 'bts'"), 'project-view.js must skip BTS sections');
  assert.ok(pvJs.includes('id="notes"'), 'project-view.js must include Notes section template');
  assert.ok(!/behind the scenes/i.test(pvJs), 'project-view.js must have zero Behind the Scenes text');
});

test('screening-room-data: every referenced image, srcset, thumb, and poster exists locally', () => {
  const catalog = loadCatalog();
  for (const p of catalog.PROJECTS) {
    assertLocalFile(p.cover.src, `${p.id}.cover.src`);
    assert.ok(p.cover.alt && p.cover.alt.trim().length > 5);
    if (p.cover.srcset) {
      for (const candidate of p.cover.srcset.split(',')) {
        assertLocalFile(candidate.trim().split(/\s+/)[0], `${p.id}.cover.srcset`);
      }
    }
    assertLocalFile(p.heroImage.src, `${p.id}.heroImage.src`);
    if (p.video) {
      if (!p.video.localOnly) assertLocalFile(p.video.src, `${p.id}.video.src`);
      assertLocalFile(p.video.poster, `${p.id}.video.poster`);
    }
    for (const sec of p.sections || []) {
      if (sec.type === 'gallery') {
        for (const item of sec.items || []) {
          assertLocalFile(item.src, `${p.id}.${sec.id}`);
          if (item.thumb) assertLocalFile(item.thumb, `${p.id}.${sec.id}.thumb`);
          assert.ok(item.alt && item.alt.trim().length > 4);
        }
      }
    }
  }
});

test('work.html and project.html preserve shared navigation, SEO, white site canvas, and have zero obsolete demo references', () => {
  const workHtml = fs.readFileSync(path.join(ROOT, 'work.html'), 'utf8');
  const projectHtml = fs.readFileSync(path.join(ROOT, 'project.html'), 'utf8');

  for (const [name, html] of [['work.html', workHtml], ['project.html', projectHtml]]) {
    assert.ok(html.includes('class="sr-page"'), `${name} should use sr-page white site-consistent theme`);
    assert.ok(html.includes('class="navbar"'), `${name} missing shared navbar`);
    assert.ok(html.includes('class="nav-toggle"'), `${name} missing mobile nav toggle`);
    assert.ok(html.includes('href="responsive.css"'), `${name} missing responsive.css`);
    assert.ok(html.includes('src="nav.js"'), `${name} missing nav.js`);
    assert.ok(html.includes('href="assets/css/screening-room.css"'), `${name} missing screening-room.css`);
    assert.ok(html.includes('src="assets/js/screening-room-data.js"'), `${name} missing screening-room-data.js`);
    assert.ok(html.includes('<link rel="canonical"'), `${name} missing canonical URL`);
    assert.ok(html.includes('sr-skip-link'), `${name} missing skip link`);
    assert.ok(html.includes('<noscript>'), `${name} missing noscript fallback`);
    assert.ok(!/autoplay(?![^>]*muted)/i.test(html), `${name} must never autoplay with sound`);
    assert.ok(!html.includes('canva.link'), `${name} must not leak T-33 Canva link`);
    for (const demo of ['Veloura Fabrics', 'Midnight Echo', 'Noir Coffee', 'Vanta Goods', 'Aavira Silks', 'Maison Veyra', 'Calcutta Doorways', 'Nocturne in Crimson']) {
      assert.ok(!html.includes(demo), `${name} must not contain obsolete demo entry "${demo}"`);
    }
  }

  assert.ok(workHtml.includes('sr-landing-hero'), 'work.html missing fresh cinematic intro');
  assert.ok(workHtml.includes('id="sr-hero-video"'), 'work.html missing showreel hero video');
  assert.ok(workHtml.includes('muted') && workHtml.includes('loop') && workHtml.includes('playsinline'), 'hero video must be muted, loop, playsinline');
  assert.ok(workHtml.includes('assets/portfolio/showreel/cover/poster-web-bg-sr.webp'), 'work.html missing web bg SR poster image');
  assert.ok(workHtml.includes('web-bg-sr-1080p.mp4'), 'work.html missing web bg SR desktop video');
  assert.ok(workHtml.includes('web-bg-sr-720p.mp4'), 'work.html missing web bg SR mobile video');
  assert.ok(workHtml.includes('sr-hero-title">Screening Room</h1>'), 'work.html missing minimal Screening Room hero heading');
  assert.ok(workHtml.includes('Films, photographs &amp; visual stories by RED SWITCH Studios.'), 'work.html missing hero description');
  assert.ok(workHtml.includes('sr-hero-categories'), 'work.html missing hero supporting category line');
  assert.ok(!workHtml.includes('We Make'), 'work.html hero must not contain removed slogan "We Make"');
  assert.ok(!workHtml.includes('Enter Screening Room'), 'work.html hero must not contain removed "Enter Screening Room" button');
  assert.ok(!workHtml.includes('Pause Reel') && !workHtml.includes('sr-hero-toggle'), 'work.html hero must not contain floating playback controls');
  assert.ok(!workHtml.includes('Screening Room · No. 001'), 'work.html hero must not contain removed kicker label');
  assert.ok(!workHtml.includes('sr-landing-disciplines'), 'work.html hero must not contain removed disciplines row');
  assertLocalFile('assets/portfolio/showreel/cover/poster-web-bg-sr.webp', 'showreel.poster');
  assertLocalFile('assets/portfolio/showreel/cover/poster-web-bg-sr-mobile.webp', 'showreel.posterMobile');
  assert.ok(workHtml.includes('id="sr-featured-list"'), 'work.html missing data-driven featured list');
  assert.ok(workHtml.includes('id="sr-landing-player"'), 'work.html missing inline film player');
  assert.ok(!workHtml.includes('sr-slash-filters'), 'work.html should not show obsolete category filters/counts yet');

  assert.ok(projectHtml.includes('id="sr-project-root"'), 'project.html missing project root');
  assert.ok(projectHtml.includes('id="sr-lightbox"'), 'project.html missing lightbox');
});

test('screening-room CSS enforces official Canva Brand Kit palette and responsive scaling', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/screening-room.css'), 'utf8');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(css.includes(':focus-visible'));
  for (const hex of ['#FFFFFF', '#000000', '#F9EFE9', '#DC0915', '#FAF6F3', '#B5B6B8']) {
    assert.ok(css.toUpperCase().includes(hex), `Missing official brand palette color ${hex}`);
  }
  for (const legacyHex of ['#640508', '#E9C7AF', '#B81A22', '#110E0E', '#070606', '#0B0909']) {
    assert.ok(!css.toUpperCase().includes(legacyHex), `Legacy bronze/maroon color ${legacyHex} must be removed`);
  }
  assert.ok(css.includes('.sr-landing-hero'));
  assert.ok(css.includes('.sr-feature-plate'));
  assert.ok(css.includes('.sr-stills-strip.count-9'));
});

test('screening-room controllers support all 3 Duet Saree actions, graceful single-project hiding, and gitignored MP4', () => {
  const srJs = fs.readFileSync(path.join(ROOT, 'assets/js/screening-room.js'), 'utf8');
  const pvJs = fs.readFileSync(path.join(ROOT, 'assets/js/project-view.js'), 'utf8');

  assert.ok(srJs.includes('Watch Film'), 'Landing missing Watch Film action');
  assert.ok(srJs.includes('View Photography'), 'Landing missing View Photography action');
  assert.ok(srJs.includes('Explore Project'), 'Landing missing Explore Project action');

  assert.ok(pvJs.includes('adj.prev || adj.next'), 'project-view.js must hide prev/next bar for single project');
  assert.ok(pvJs.includes('syncVideoAspect'), 'project-view.js must adapt dynamically to intrinsic video aspect ratio');
  assert.ok(pvJs.includes('The Film') && pvJs.includes('The Stills'));
  assert.ok(pvJs.includes('sr-copy-link'));

  const css = fs.readFileSync(path.join(ROOT, 'assets/css/screening-room.css'), 'utf8');
  const vertVideoBlock = css.slice(css.indexOf('.sr-video-stage.is-vertical video'), css.indexOf('.sr-video-meta'));
  assert.ok(vertVideoBlock.includes('object-fit: contain'), 'Portrait video player must use object-fit: contain');
  assert.ok(!vertVideoBlock.includes('object-fit: cover'), 'Portrait video player must never use object-fit: cover');
  assert.ok(css.includes('.sr-landing-inline-player video') && css.slice(css.indexOf('.sr-landing-inline-player video')).includes('object-fit: contain'), 'Inline landing player must use object-fit: contain');

  const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert.ok(gitignore.includes('assets/portfolio/*/film/*.mov'), 'Raw .mov masters must stay gitignored');
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/portfolio/README.md')), 'Reusable project template guide missing');

  // Verify every active portfolio MP4 exists locally and is strictly < 45 MB for GitHub Pages
  const catalog = loadCatalog();
  const maxBytes = 45 * 1024 * 1024;
  const activeVideos = [
    'assets/portfolio/showreel/film/web-bg-sr-1080p.mp4',
    'assets/portfolio/showreel/film/web-bg-sr-720p.mp4'
  ];
  for (const p of catalog.PROJECTS) {
    if (p.video && p.video.src) activeVideos.push(p.video.src);
    for (const ev of p.extraVideos || []) {
      if (ev.src) activeVideos.push(ev.src);
    }
  }
  for (const rel of activeVideos) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Missing production MP4: ${rel}`);
    const sz = fs.statSync(abs).size;
    assert.ok(sz < maxBytes, `MP4 exceeds 45 MB limit (${(sz / (1024 * 1024)).toFixed(2)} MB): ${rel}`);
  }
});
