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

test('screening-room-data: unique IDs, valid categories, pullQuotes, all 3 content modes, and non-empty filters', () => {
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
    assert.ok(p.pullQuote && p.pullQuote.trim().length > 10, `Missing pullQuote on ${p.id}`);
    assert.ok(['video-only', 'photography-only', 'mixed-media'].includes(p.contentMode), `Invalid contentMode on ${p.id}: ${p.contentMode}`);
    modes.add(p.contentMode);

    for (const c of p.categories) {
      assert.ok(catIds.has(c), `Unknown category "${c}" on ${p.id}`);
    }

    assert.ok(p.year === null || Number.isInteger(p.year), `Year must be null or verified integer on ${p.id}`);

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

  assert.ok(modes.has('photography-only'));
  assert.ok(modes.has('video-only'));
  assert.ok(modes.has('mixed-media'));

  for (const cat of catalog.CATEGORIES) {
    assert.ok(catalog.filterProjects(cat.id).length > 0, `Category "${cat.id}" has zero matching entries`);
  }
  assert.equal(catalog.filterProjects('all').length, catalog.PROJECTS.length);
  assert.equal(catalog.filterProjects('nonexistent-cat').length, 0);
});

test('screening-room-data: every referenced image, srcset, video, poster, and gallery link exists locally', () => {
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
      if (!p.video.localOnly) {
        assertLocalFile(p.video.src, `${p.id}.video.src`);
      }
      assertLocalFile(p.video.poster, `${p.id}.video.poster`);
    } else {
      assert.notEqual(p.contentMode, 'video-only');
    }
    if (p.galleryLink) assertLocalFile(p.galleryLink.href, `${p.id}.galleryLink.href`);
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

test('work.html and project.html preserve shared navigation, SEO metadata, white site canvas, accessibility, and scripts', () => {
  const workHtml = fs.readFileSync(path.join(ROOT, 'work.html'), 'utf8');
  const projectHtml = fs.readFileSync(path.join(ROOT, 'project.html'), 'utf8');

  for (const [name, html] of [['work.html', workHtml], ['project.html', projectHtml]]) {
    assert.ok(html.includes('class="sr-page"'), `${name} should use sr-page white site-consistent theme`);
    assert.ok(html.includes('class="navbar"'), `${name} missing shared navbar`);
    assert.ok(html.includes('class="nav-toggle"'), `${name} missing mobile nav toggle`);
    assert.ok(html.includes('aria-controls="mobile-nav-drawer"'), `${name} missing drawer aria-controls`);
    assert.ok(html.includes('href="responsive.css"'), `${name} missing responsive.css`);
    assert.ok(html.includes('src="nav.js"'), `${name} missing nav.js`);
    assert.ok(html.includes('href="assets/css/screening-room.css"'), `${name} missing screening-room.css`);
    assert.ok(html.includes('src="assets/js/screening-room-data.js"'), `${name} missing screening-room-data.js`);
    assert.ok(html.includes('Cormorant+Garamond'), `${name} missing editorial serif font`);
    assert.ok(html.includes('<link rel="canonical"'), `${name} missing canonical URL`);
    assert.ok(html.includes('property="og:title"'), `${name} missing Open Graph title`);
    assert.ok(html.includes('sr-skip-link'), `${name} missing skip link`);
    assert.ok(html.includes('<noscript>'), `${name} missing noscript fallback`);
    assert.ok(!/autoplay(?![^>]*muted)/i.test(html), `${name} must never autoplay media with sound`);
    assert.ok(!html.includes('canva.link'), `${name} must not modify or leak T-33 Canva link`);
  }

  assert.ok(workHtml.includes('id="sr-spotlight"'), 'work.html missing spotlight hero');
  assert.ok(workHtml.includes('id="sr-filter-row"'), 'work.html missing filter row');
  assert.ok(workHtml.includes('data-view="grid"') && workHtml.includes('data-view="list"'), 'work.html missing Grid/List view toggle');
  assert.ok(workHtml.includes('id="sr-project-grid"'), 'work.html missing project grid');
  assert.ok(workHtml.includes('src="assets/js/screening-room.js"'), 'work.html missing screening-room.js');

  assert.ok(projectHtml.includes('id="sr-project-root"'), 'project.html missing project root');
  assert.ok(projectHtml.includes('id="sr-lightbox"'), 'project.html missing lightbox');
  assert.ok(projectHtml.includes('src="assets/js/project-view.js"'), 'project.html missing project-view.js');
});

test('screening-room CSS enforces official Canva Brand Kit palette, active highlight states, reduced motion, and responsive scaling', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/screening-room.css'), 'utf8');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(css.includes(':focus-visible'));
  for (const hex of ['#FFFFFF', '#000000', '#F9EFE9', '#DC0915', '#FAF6F3', '#B5B6B8']) {
    assert.ok(css.toUpperCase().includes(hex), `Missing official brand palette color ${hex}`);
  }
  for (const legacyHex of ['#640508', '#E9C7AF', '#B81A22', '#110E0E', '#070606', '#0B0909']) {
    assert.ok(!css.toUpperCase().includes(legacyHex), `Legacy bronze/maroon color ${legacyHex} must be removed`);
  }
  assert.ok(css.includes('.sr-tile.is-selected'), 'Missing selected tile highlight style');
  assert.ok(css.includes('.sr-list-row.is-selected'), 'Missing selected list row highlight style');
  assert.ok(css.includes('.sr-filter-link.active'), 'Missing active slash filter highlight style');
  assert.ok(css.includes('.sr-view-btn.active'), 'Missing active view toggle highlight style');
  assert.ok(css.includes('@media (min-width: 2200px)'));
  assert.ok(css.includes('@media (min-width: 3200px)'));
  assert.ok(css.includes('@media (max-width: 768px)'));
});

test('screening-room controllers support spotlight updates, click-to-highlight, Grid/List toggle, lightbox, and sharing', () => {
  const srJs = fs.readFileSync(path.join(ROOT, 'assets/js/screening-room.js'), 'utf8');
  const pvJs = fs.readFileSync(path.join(ROOT, 'assets/js/project-view.js'), 'utf8');

  assert.ok(srJs.includes('renderSpotlight'), 'screening-room.js missing spotlight hero updater');
  assert.ok(srJs.includes('syncSelectionHighlight'), 'screening-room.js missing active item highlighter');
  assert.ok(srJs.includes('is-list'), 'screening-room.js missing list view toggle');
  assert.ok(srJs.includes('aria-pressed'), 'screening-room.js missing aria-pressed state');
  assert.ok(srJs.includes('Watch Film') && srJs.includes('Explore Project'));

  assert.ok(pvJs.includes('The Film') && pvJs.includes('The Stills'), 'project-view.js missing mockup section headers');
  assert.ok(pvJs.includes('sr-pull-quote') && pvJs.includes('Project Details'), 'project-view.js missing right editorial rail');
  assert.ok(pvJs.includes('sr-copy-link'), 'project-view.js missing copy link share action');
  assert.ok(pvJs.includes('data-lightbox-index'));
  assert.ok(pvJs.includes('touchstart') && pvJs.includes('touchend'));
  assert.ok(pvJs.includes('Project Not Found'));
});

test('duet-saree: integrated as lead project with 9 stills, no fabricated year/BTS, and gitignored large MP4', () => {
  const catalog = loadCatalog();
  const duet = catalog.PROJECTS[0];
  assert.equal(duet.id, 'duet-saree');
  assert.equal(duet.year, null, 'Do not fabricate unverified year');
  assert.equal(duet.location, null, 'Do not fabricate unverified location');
  assert.equal(duet.video.duration, '0:22');
  assert.equal(duet.video.localOnly, true);

  const stillsSec = duet.sections.find((s) => s.type === 'gallery');
  assert.ok(stillsSec && stillsSec.items.length === 9, 'Expected all 9 Duet Saree portraits');
  assert.ok(!duet.sections.some((s) => s.id === 'bts'), 'Missing BTS material must stay hidden');

  const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert.ok(gitignore.includes('assets/portfolio/*/film/*.mp4'), 'Large local MP4s must be gitignored');
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/portfolio/README.md')), 'Reusable project template guide missing');
});

test('screening-room media hygiene: no newly oversized raster assets inside assets/images/sr', () => {
  const srDir = path.join(ROOT, 'assets/images/sr');
  assert.ok(fs.existsSync(srDir));
  const files = fs.readdirSync(srDir);
  assert.ok(files.length >= 8);
  for (const f of files) {
    assert.ok(f.endsWith('.webp'));
    const kb = fs.statSync(path.join(srDir, f)).size / 1024;
    assert.ok(kb < 260, `Optimized asset ${f} exceeds 260 KB (${kb.toFixed(1)} KB)`);
  }
});
