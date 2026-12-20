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

test('screening-room-data: unique IDs, valid categories, all 3 content modes, and non-empty filters', () => {
  const catalog = loadCatalog();
  assert.ok(Array.isArray(catalog.CATEGORIES) && catalog.CATEGORIES.length >= 6);
  assert.ok(Array.isArray(catalog.PROJECTS) && catalog.PROJECTS.length >= 6);

  const ids = new Set();
  const modes = new Set();
  const catIds = new Set(catalog.CATEGORIES.map((c) => c.id));

  for (const p of catalog.PROJECTS) {
    assert.ok(p.id && /^[a-z0-9-]+$/.test(p.id), `Invalid slug: ${p.id}`);
    assert.ok(!ids.has(p.id), `Duplicate project id: ${p.id}`);
    ids.add(p.id);

    assert.ok(p.title && p.title.trim().length > 2, `Missing title on ${p.id}`);
    assert.ok(p.categoryLabel, `Missing categoryLabel on ${p.id}`);
    assert.ok(p.shortDescription, `Missing shortDescription on ${p.id}`);
    assert.ok(p.description, `Missing description on ${p.id}`);
    assert.ok(['video-only', 'photography-only', 'mixed-media'].includes(p.contentMode), `Invalid contentMode on ${p.id}: ${p.contentMode}`);
    modes.add(p.contentMode);

    // Every project category must exist in CATEGORIES
    for (const c of p.categories) {
      assert.ok(catIds.has(c), `Unknown category "${c}" on ${p.id}`);
    }

    // Never fabricate unverified years
    assert.ok(p.year === null || Number.isInteger(p.year), `Year must be null or verified integer on ${p.id}`);

    // Adjacent & related lookup must resolve cleanly
    const adj = catalog.getAdjacentProjects(p.id);
    assert.ok(adj.prev && adj.next, `Missing adjacent links for ${p.id}`);
    assert.notEqual(adj.prev.id, p.id);
    assert.notEqual(adj.next.id, p.id);

    const related = catalog.getRelatedProjects(p);
    assert.ok(related.length >= 1, `Missing related projects for ${p.id}`);
    for (const r of related) {
      assert.notEqual(r.id, p.id, `Project ${p.id} relates to itself`);
    }
  }

  // Must support all three content modes
  assert.ok(modes.has('photography-only'), 'Catalog should include a photography-only entry');
  assert.ok(modes.has('video-only'), 'Catalog should include a video-only entry');
  assert.ok(modes.has('mixed-media'), 'Catalog should include a mixed-media entry');

  // Every defined filter category must return real entries (no empty fake tabs)
  for (const cat of catalog.CATEGORIES) {
    const matches = catalog.filterProjects(cat.id);
    assert.ok(matches.length > 0, `Category "${cat.id}" has zero matching entries`);
  }
  assert.equal(catalog.filterProjects('all').length, catalog.PROJECTS.length);
  assert.equal(catalog.filterProjects('nonexistent-cat').length, 0);
});

test('screening-room-data: every referenced image, srcset, video, poster, and gallery link exists locally', () => {
  const catalog = loadCatalog();

  for (const p of catalog.PROJECTS) {
    assertLocalFile(p.cover.src, `${p.id}.cover.src`);
    assert.ok(p.cover.alt && p.cover.alt.trim().length > 5, `Missing cover alt text on ${p.id}`);

    if (p.cover.srcset) {
      for (const candidate of p.cover.srcset.split(',')) {
        const url = candidate.trim().split(/\s+/)[0];
        assertLocalFile(url, `${p.id}.cover.srcset`);
      }
    }

    assertLocalFile(p.heroImage.src, `${p.id}.heroImage.src`);

    if (p.video) {
      assertLocalFile(p.video.src, `${p.id}.video.src`);
      assertLocalFile(p.video.poster, `${p.id}.video.poster`);
    } else {
      assert.notEqual(p.contentMode, 'video-only', `${p.id} is video-only without a video asset`);
    }

    if (p.galleryLink) {
      assertLocalFile(p.galleryLink.href, `${p.id}.galleryLink.href`);
    }

    for (const sec of p.sections || []) {
      if (sec.type === 'gallery') {
        for (const item of sec.items || []) {
          assertLocalFile(item.src, `${p.id}.${sec.id}`);
          assert.ok(item.alt && item.alt.trim().length > 4, `Missing alt text in ${p.id}.${sec.id}`);
        }
      }
    }
  }
});

test('work.html and project.html preserve shared navigation, SEO metadata, dark theme, accessibility, and scripts', () => {
  const workHtml = fs.readFileSync(path.join(ROOT, 'work.html'), 'utf8');
  const projectHtml = fs.readFileSync(path.join(ROOT, 'project.html'), 'utf8');

  for (const [name, html] of [['work.html', workHtml], ['project.html', projectHtml]]) {
    assert.ok(html.includes('class="sr-page"'), `${name} should use sr-page light-consistent theme`);
    assert.ok(html.includes('class="navbar"'), `${name} missing shared navbar`);
    assert.ok(html.includes('class="nav-toggle"'), `${name} missing mobile nav toggle`);
    assert.ok(html.includes('aria-controls="mobile-nav-drawer"'), `${name} missing drawer aria-controls`);
    assert.ok(html.includes('href="responsive.css"'), `${name} missing responsive.css`);
    assert.ok(html.includes('src="nav.js"'), `${name} missing nav.js`);
    assert.ok(html.includes('href="assets/css/screening-room.css"'), `${name} missing screening-room.css`);
    assert.ok(html.includes('src="assets/js/screening-room-data.js"'), `${name} missing screening-room-data.js`);
    assert.ok(html.includes('<link rel="canonical"'), `${name} missing canonical URL`);
    assert.ok(html.includes('property="og:title"'), `${name} missing Open Graph title`);
    assert.ok(html.includes('sr-skip-link'), `${name} missing skip link`);
    assert.ok(html.includes('<noscript>'), `${name} missing noscript fallback`);
    assert.ok(!/autoplay(?![^>]*muted)/i.test(html), `${name} must never autoplay media with sound`);
    assert.ok(!html.includes('canva.link'), `${name} must not modify or leak T-33 Canva link`);
  }

  // Work page specifics
  assert.ok(workHtml.includes('id="sr-filter-row"'), 'work.html missing filter row');
  assert.ok(workHtml.includes('id="sr-project-grid"'), 'work.html missing project grid');
  assert.ok(workHtml.includes('id="sr-intro-modal"'), 'work.html missing project introduction modal');
  assert.ok(workHtml.includes('role="dialog"'), 'work.html intro modal missing dialog role');
  assert.ok(workHtml.includes('src="assets/js/screening-room.js"'), 'work.html missing screening-room.js');

  // Project page specifics
  assert.ok(projectHtml.includes('id="sr-project-root"'), 'project.html missing project root');
  assert.ok(projectHtml.includes('id="sr-lightbox"'), 'project.html missing lightbox');
  assert.ok(projectHtml.includes('id="sr-lightbox-prev"'), 'project.html missing lightbox prev button');
  assert.ok(projectHtml.includes('id="sr-lightbox-next"'), 'project.html missing lightbox next button');
  assert.ok(projectHtml.includes('src="assets/js/project-view.js"'), 'project.html missing project-view.js');
});

test('screening-room CSS enforces official Canva Brand Kit palette, reduced motion, focus indicators, and responsive scaling', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/screening-room.css'), 'utf8');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'Missing reduced-motion support');
  assert.ok(css.includes(':focus-visible'), 'Missing keyboard focus-visible indicators');
  for (const hex of ['#FFFFFF', '#000000', '#F9EFE9', '#DC0915', '#FAF6F3', '#B5B6B8']) {
    assert.ok(css.toUpperCase().includes(hex), `Missing official brand palette color ${hex}`);
  }
  for (const legacyHex of ['#640508', '#E9C7AF', '#B81A22', '#110E0E', '#070606', '#0B0909']) {
    assert.ok(!css.toUpperCase().includes(legacyHex), `Legacy bronze/maroon color ${legacyHex} must be removed`);
  }
  assert.ok(css.includes('Cinzel'), 'Missing Cinzel display typography');
  assert.ok(css.includes('Inter'), 'Missing Inter body typography');
  assert.ok(css.includes('@media (min-width: 2200px)'), 'Missing QHD 2560px scaling rule');
  assert.ok(css.includes('@media (min-width: 3200px)'), 'Missing 4K 3840px scaling rule');
  assert.ok(css.includes('@media (max-width: 768px)'), 'Missing tablet/mobile breakpoint');
});

test('screening-room controllers support filtering, intro sheet, video playback, lightbox, and keyboard controls', () => {
  const srJs = fs.readFileSync(path.join(ROOT, 'assets/js/screening-room.js'), 'utf8');
  const pvJs = fs.readFileSync(path.join(ROOT, 'assets/js/project-view.js'), 'utf8');

  assert.ok(srJs.includes('data-filter'), 'screening-room.js missing filter binding');
  assert.ok(srJs.includes('aria-pressed'), 'screening-room.js missing aria-pressed state');
  assert.ok(srJs.includes('Escape') && srJs.includes('ArrowRight') && srJs.includes('ArrowLeft'), 'screening-room.js missing keyboard navigation');
  assert.ok(srJs.includes('prefers-reduced-motion'), 'screening-room.js missing reduced-motion preview guard');
  assert.ok(srJs.includes('Watch Film') && srJs.includes('Explore Project'), 'screening-room.js missing intro actions');

  assert.ok(pvJs.includes('data-lightbox-index'), 'project-view.js missing lightbox triggers');
  assert.ok(pvJs.includes('touchstart') && pvJs.includes('touchend'), 'project-view.js missing mobile swipe support');
  assert.ok(pvJs.includes('syncActive'), 'project-view.js missing sticky section tracking');
  assert.ok(pvJs.includes('Previous Project') && pvJs.includes('Next Project'), 'project-view.js missing prev/next nav');
  assert.ok(pvJs.includes('Project Not Found'), 'project-view.js missing unknown-id empty state');
});

test('screening-room media hygiene: no newly oversized raster assets inside assets/images/sr', () => {
  const srDir = path.join(ROOT, 'assets/images/sr');
  assert.ok(fs.existsSync(srDir), 'Missing optimized assets/images/sr directory');
  const files = fs.readdirSync(srDir);
  assert.ok(files.length >= 8, 'Expected optimized WebP derivatives in assets/images/sr');
  for (const f of files) {
    assert.ok(f.endsWith('.webp'), `Expected WebP asset in assets/images/sr: ${f}`);
    const kb = fs.statSync(path.join(srDir, f)).size / 1024;
    assert.ok(kb < 260, `Optimized asset ${f} exceeds 260 KB (${kb.toFixed(1)} KB)`);
  }
});
