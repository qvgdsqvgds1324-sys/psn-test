// Browser acceptance checks for the PSN photo-based 3D collection.
// Usage: node scripts/test-3d.mjs [baseUrl] [--shots]
// Expects the local server on :8130 (or pass another already-running origin).
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const base = (args.find((a) => a.startsWith('http')) || 'http://127.0.0.1:8130').replace(/\/$/, '');
const shots = args.includes('--shots');
const docs = path.join(root, 'docs', '3d');
if (shots) await mkdir(docs, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PSN_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const checks = [];
const ok = (name, cond, detail = '') => {
  assert.ok(cond, `${name}${detail ? ': ' + detail : ''}`);
  checks.push(name);
  console.log(`  ✓ ${name}${detail ? ' — ' + detail : ''}`);
};
const warnings = [];
const errors = [];
const glbResponses = new Map();
let page;
async function waitModel(id) {
  await page.waitForFunction((wanted) => {
    const v = window.__PSN_VIEWER__;
    return Boolean(v && v.state.loaded && v.state.id === wanted);
  }, id, { timeout: 30000 });
  await page.waitForTimeout(280);
}
async function state() { return page.evaluate(() => ({ ...window.__PSN_VIEWER__.state })); }
async function shot(name) { if (shots) await page.screenshot({ path: path.join(docs, name), fullPage: false }); }
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
    if (msg.type() === 'warning') warnings.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push('PAGEERROR ' + error.message));
  page.on('response', (response) => {
    if (/\.glb(\?|$)/.test(response.url())) glbResponses.set(response.url().split('/').pop().split('?')[0], response.status());
  });

  console.log('DESKTOP /3d/');
  await page.goto(`${base}/3d/`, { waitUntil: 'networkidle' });
  await waitModel('aqua08');
  let s = await state();
  ok('unified collection exposes five interactive models', s.stats && (await page.evaluate(() => window.__PSN_VIEWER__.models.map((m) => m.id))).join('|') === 'aqua08|psn-dog|psn-flatbed|psn-foldhouse|psn-moto');
  ok('first interactive model is AQUA 08, local and no longer an external link', s.id === 'aqua08' && s.title.includes('AQUA 08') && s.hash === '#aqua08');
  ok('WebGL renders geometry, not a poster', s.stats.triangles > 20000 && s.stats.meshes > 5, `${s.stats.triangles} triangles in ${s.stats.meshes} material groups`);
  ok('AQUA 08 has all eight interactive doors, ladders retracted and its own control in the common viewer', s.stats.triangles === 341080 && s.stats.meshes === 138 && s.aqua?.ready && s.aqua.doors === 8 && s.aqua.open === 0 && s.aqua.target === 0 && s.aqua.stepsVisible === 0 && !(await page.locator('#aqua-doors').isHidden()), `${s.stats.triangles} треугольников; ${s.aqua?.doors} дверей`);
  const aquaCopy = await page.evaluate(() => ({ badge: document.querySelector('#stage-badge').textContent, intro: document.querySelector('.details__intro').textContent, note: document.querySelector('.details__disclaimer').textContent, btn: document.querySelector('#aqua-doors-label').textContent }));
  ok('AQUA 08 uses the same PSN details panel and light studio format', aquaCopy.badge.includes('AQUA 08') && aquaCopy.intro.includes('Кнопка «Открыть двери»') && aquaCopy.note.includes('Художественный презентационный концепт') && aquaCopy.btn === 'Открыть двери');
  ok('auto-rotation is on by default', s.autoRotate === true);
  ok('stage canvas covers a proper desktop viewport', (await page.locator('#model-canvas').boundingBox()).width > 700);
  await shot('desktop-hero.png');

  const beforeAuto = (await state()).camera;
  await page.waitForTimeout(650);
  const afterAuto = (await state()).camera;
  ok('automatic orbit actually moves the camera', distance(beforeAuto, afterAuto) > 0.02);
  await page.locator('#auto-toggle').click();
  s = await state();
  ok('auto-rotate toggle stops the orbit', s.autoRotate === false && (await page.locator('#auto-toggle').getAttribute('aria-pressed')) === 'false');

  // Real pointer drag must rotate around the object.
  const box = await page.locator('#model-canvas').boundingBox();
  const cx = box.x + box.width * 0.5, cy = box.y + box.height * 0.5;
  const beforeDrag = (await state()).camera;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 165, cy + 24, { steps: 14 });
  await page.mouse.up();
  await page.waitForTimeout(650);
  const afterDrag = await state();
  ok('dragging the stage orbits the trailer', distance(beforeDrag, afterDrag.camera) > 0.25);
  ok('orbit keeps the object framed at roughly the same distance', Math.abs(afterDrag.distance - s.distance) < 0.08);

  // Wheel zooms without panning the object out of frame.
  const beforeZoom = afterDrag.distance;
  await page.mouse.move(cx + 10, cy + 5);
  await page.mouse.wheel(0, -520);
  await page.waitForTimeout(800);
  const afterZoom = await state();
  ok('mouse wheel zooms the camera', afterZoom.distance < beforeZoom - 0.15, `${beforeZoom.toFixed(2)} → ${afterZoom.distance.toFixed(2)} m`);
  await page.locator('#reset-view').click();
  await page.waitForTimeout(450);
  const afterReset = await state();
  ok('reset view restores the hero distance', Math.abs(afterReset.distance - s.distance) < 0.03);
  ok('reset view gives visible feedback', await page.locator('#viewer-toast').evaluate((el) => el.classList.contains('is-visible')));

  await page.locator('#reset-view').click();
  await page.locator('#auto-toggle').click();
  await page.waitForTimeout(2550);
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('#showroom').offsetTop - 20, behavior: 'instant' }));
  await page.waitForTimeout(350);
  await shot('desktop-showroom.png');

  console.log('AQUA 08 INTERACTIVE RIG');
  await page.locator('#aqua-doors').click();
  await page.waitForFunction(() => { const a = window.__PSN_VIEWER__?.state.aqua; return a?.open === 8 && a.stepsVisible === 8 && a.target === 8 && a.items.every((door) => door.progress === 1); }, null, { timeout: 8000 });
  s = await state();
  ok('AQUA button opens all eight cabins, extends eight ladders and switches auto-orbit off', s.aqua.open === 8 && s.aqua.target === 8 && s.aqua.stepsVisible === 8 && s.aqua.ajar && s.autoEnabled === false && (await page.locator('#aqua-doors-label').textContent()) === 'Закрыть двери' && (await page.locator('#aqua-doors').getAttribute('aria-pressed')) === 'true');
  ok('ladder hinges unfold after the trays slide out', s.aqua.items.every((door) => door.stepsVisible && Math.abs(door.ladderFoldDeg) < 1), JSON.stringify(s.aqua.items.slice(0, 2)));
  await page.waitForTimeout(300);
  await shot('desktop-aqua-open.png');
  await page.locator('#aqua-doors').click();
  await page.waitForFunction(() => { const a = window.__PSN_VIEWER__?.state.aqua; return a?.open === 0 && a.stepsVisible === 0 && a.ajar === false; }, null, { timeout: 8000 });
  s = await state();
  ok('AQUA button closes all eight cabins and hides all ladders again', s.aqua.open === 0 && s.aqua.target === 0 && s.aqua.stepsVisible === 0 && (await page.locator('#aqua-doors-label').textContent()) === 'Открыть двери');
  await page.evaluate(() => window.__PSN_VIEWER__.toggleAquaDoor('A_01', true));
  await page.waitForFunction(() => { const a = window.__PSN_VIEWER__.state.aqua; return a?.open === 1 && a?.stepsVisible === 1 && a.items.find((door) => door.key === 'A_01')?.progress === 1; }, null, { timeout: 5000 });
  s = await state();
  ok('one cabin can be opened independently without deploying the other seven ladders', s.aqua.open === 1 && s.aqua.target === 1 && s.aqua.stepsVisible === 1 && s.aqua.items.find((door) => door.key === 'A_01')?.progress === 1 && s.aqua.items.filter((door) => door.target === 1).length === 1);
  await page.evaluate(() => window.__PSN_VIEWER__.toggleAquaDoors(false));
  await page.waitForFunction(() => { const a = window.__PSN_VIEWER__?.state.aqua; return a?.open === 0 && a.stepsVisible === 0 && !a.ajar; }, null, { timeout: 8000 });
  ok('after closing AQUA the rig returns to its road-going pose', (await state()).aqua.ajar === false);

  console.log('MODEL SWITCHING');
  const models = await page.evaluate(() => window.__PSN_VIEWER__.models);
  const expected = ['psn-dog', 'psn-flatbed', 'psn-foldhouse', 'psn-moto', 'aqua08'];
  for (const id of expected) {
    await page.keyboard.press('ArrowRight');
    await waitModel(id);
    s = await state();
    const model = models.find((m) => m.id === id);
    const title = await page.locator('.details__title').textContent();
    ok(`→ ${id}: loads, updates copy and renderer`, s.id === id && title === model.title && s.stats.triangles > 10000 && s.hash === '#' + id, `${s.stats.triangles} tris, ${Math.round(Number(s.stats.triangles))} faces`);
    if (id === 'psn-dog') {
      ok('dog trailer is still corrected 3791Г2 with its revised arch-and-module geometry', s.stats.triangles >= 60000 && s.stats.meshes >= 20, `${s.stats.triangles} triangles; ${s.stats.meshes} material groups`);
      const dogSpecs = await page.evaluate(() => ({
        subtitle: document.querySelector('.details__subtitle')?.textContent || '',
        intro: document.querySelector('.details__intro')?.textContent || '',
        specText: [...document.querySelectorAll('.details .spec-row')].map((el) => el.textContent).join(' | '),
      }));
      ok('dog viewer copy explains the corrected design and price-list dimensions', dogSpecs.subtitle.includes('3791Г2 · 4 отсека') && ['2500×1300×1025', '2440×1240×900', '60% высоты модуля', 'крышка наклонная', 'П-образные углы', 'крылья, задние опоры и люк'].every((x) => dogSpecs.intro.includes(x)) && dogSpecs.specText.includes('745 кг') && dogSpecs.specText.includes('4 решётчатые двери'));
    }
    if (id === 'psn-flatbed') {
      const flatSpecs = await page.evaluate(() => ({
        intro: document.querySelector('.details__intro')?.textContent || '',
        specText: [...document.querySelectorAll('.details .spec-row')].map((el) => el.textContent).join(' | '),
        note: document.querySelector('.details__disclaimer')?.textContent || '',
      }));
      ok('flatbed is rebuilt as covered 3791В3: raised hardtop, 400 mm sides, four corner latches, no spare wheel', s.stats.triangles === 38196 && s.stats.meshes === 19 && ['3791В3', 'подъёмным колпаком', 'два газовых подъёмника', 'Четыре угловые защёлки держат борта', 'Запасного колеса нет', 'ламинированная фанера 12 мм'].every((x) => flatSpecs.intro.includes(x)) && flatSpecs.specText.includes('2600×1600×400') && flatSpecs.specText.includes('745 кг') && flatSpecs.specText.includes('4 угловые защёлки') && flatSpecs.note.includes('четыре угловые защёлки'));
    }
    if (id === 'psn-foldhouse') {
      const moduleSpecs = await page.evaluate(() => ({
        title: document.querySelector('.details__title')?.textContent || '',
        subtitle: document.querySelector('.details__subtitle')?.textContent || '',
        intro: document.querySelector('.details__intro')?.textContent || '',
        specText: [...document.querySelectorAll('.details .spec-row')].map((el) => el.textContent).join(' | '),
        note: document.querySelector('.details__disclaimer')?.textContent || '',
      }));
      ok('foldhouse slot is rebuilt as assembled insulated PVR module according to video and scheme', s.stats.triangles === 11932 && s.stats.meshes === 16 && moduleSpecs.title === 'Быстро-сборный модуль' && ['3,0×2,0×2,0 м', 'одна карточка вместо прежних', 'Шесть цельных сэндвич-панелей', 'собирают четыре человека', 'без инструмента'].every((x) => moduleSpecs.intro.includes(x)) && moduleSpecs.subtitle.includes('3000×2000×2000') && moduleSpecs.specText.includes('2940×1940×1890') && moduleSpecs.specText.includes('3–5 минут') && moduleSpecs.note.includes('по видео и схеме') && !moduleSpecs.intro.includes('патрубок'));
    }
    if (id === 'psn-moto') {
      const motoSpecs = await page.evaluate(() => ({
        subtitle: document.querySelector('.details__subtitle')?.textContent || '',
        intro: document.querySelector('.details__intro')?.textContent || '',
        specText: [...document.querySelectorAll('.details .spec-row')].map((el) => el.textContent).join(' | '),
        note: document.querySelector('.details__disclaimer')?.textContent || '',
      }));
      ok('moto is rebuilt as price-list 3791М2: wedge, sandwich, three-hinge ramp, sliding window', s.stats.triangles === 37416 && s.stats.meshes === 21 && ['3791М2', 'аэродинамический скос', 'на трёх петлях', 'сдвижное окно', 'Усиленная одноосная', 'две задние выносные опоры'].every((x) => motoSpecs.intro.includes(x)) && motoSpecs.subtitle.includes('2500×1620×1725') && motoSpecs.specText.includes('185/75 R13C') && motoSpecs.specText.includes('745 кг') && motoSpecs.note.includes('запасного колеса в модели нет'));
    }
    if (id === 'aqua08') {
      ok('returning to AQUA resets the doors, hides other-model controls and shows its own button again', s.aqua.ready && s.aqua.open === 0 && s.aqua.stepsVisible === 0 && s.stats.triangles === 341080 && !(await page.locator('#aqua-doors').isHidden()) && !(await page.locator('#aqua-doors').getAttribute('aria-pressed') === 'true'));
    }
  }
  ok('every GLB, including local AQUA 08, was requested successfully', ['aqua08.glb', 'psn-dog.glb', 'psn-flatbed.glb', 'psn-foldhouse.glb', 'psn-moto.glb'].every((name) => glbResponses.get(name) === 200));
  ok('the loop returns to the first model — AQUA 08', (await page.locator('.details__title').textContent()).includes('AQUA 08'));

  // Tabs switch without needing keyboard.
  await page.locator('.model-tab[data-model="psn-moto"]').click();
  await waitModel('psn-moto');
  ok('clicking a model tab switches the 3D stage', (await state()).id === 'psn-moto');
  const download = await page.locator('#download-model').getAttribute('href');
  const dlResp = await page.request.get(download);
  const dlBytes = (await dlResp.body()).length;
  ok('download link serves the selected GLB', dlResp.status() === 200 && dlBytes > 250000 && download.endsWith('psn-moto.glb'), `${dlBytes} bytes`);
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('#showroom').offsetTop - 20, behavior: 'instant' }));
  await page.waitForTimeout(350);
  await shot('desktop-moto.png');

  console.log('COLLECTION + ENTRY POINTS');
  const firstCard = await page.locator('#collection-grid .collection-card').first().evaluate((el) => ({
    title: el.querySelector('h3')?.textContent.trim(),
    id: el.dataset.card,
    status: el.querySelector('.collection-card__status')?.textContent.trim(),
    opensModel: el.querySelector('button[data-model="aqua08"]') !== null,
    localPoster: el.querySelector('img')?.getAttribute('src'),
    externalLinks: [...el.querySelectorAll('a[href^="http"]')].length,
    poster: el.querySelector('img')?.complete && el.querySelector('img')?.naturalWidth > 0,
  }));
  ok('AQUA 08 is the first card in the same local format as the others', firstCard.id === 'aqua08' && firstCard.title === 'AQUA 08' && firstCard.status === 'Флагман коллекции' && firstCard.opensModel && firstCard.localPoster.includes('/assets/models/posters/aqua08.webp') && firstCard.externalLinks === 0 && firstCard.poster, JSON.stringify(firstCard));
  ok('collection has five uniform cards in one local viewer', (await page.locator('#collection-grid .collection-card').count()) === 5 && (await page.locator('#collection-grid .collection-card--aqua').count()) === 0 && (await page.locator('#collection-grid .collection-card a[href^="http"]').count()) === 0 && (await page.locator('.model-tab').count()) === 5);
  await page.locator('#collection').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  const postersOk = await page.locator('#collection-grid img').evaluateAll((imgs) => imgs.every((im) => im.complete && im.naturalWidth > 0));
  ok('all five preview posters load', postersOk);
  await shot('desktop-collection.png');
  await page.locator('#collection-grid [data-model="psn-foldhouse"]').first().click();
  await waitModel('psn-foldhouse');
  ok('collection preview opens the rebuilt module in the viewer', (await state()).id === 'psn-foldhouse');
  await page.waitForTimeout(950);
  ok('opening from collection scrolls back to showroom', await page.locator('#showroom').evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 150));

  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  const rootCheck = await page.evaluate(() => ({
    links: [...document.querySelectorAll('a')].filter((a) => a.href === location.origin + new URL('./3d/', location.href).pathname).length,
    promo: Boolean(document.querySelector('.band3d')) && document.querySelectorAll('#models .pcard').length === 5,
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
  }));
  ok('PSN homepage now promotes the 3D collection', rootCheck.promo && rootCheck.links >= 3, `${rootCheck.links} showroom links`);
  ok('homepage has no horizontal overflow at 1440', !rootCheck.overflow);
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.band3d').offsetTop - 82, behavior: 'instant' }));
  await page.waitForTimeout(650);
  await shot('home-3d-band.png');
  await page.goto(`${base}/katalog/`, { waitUntil: 'networkidle' });
  ok('catalog navigation links to the 3D models', (await page.locator('a[href="../3d/"]').count()) >= 2);
  await context.close();

  console.log('MOBILE 390×844');
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page = await mobileContext.newPage();
  page.on('pageerror', (error) => errors.push('MOBILE PAGEERROR ' + error.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('MOBILE ' + msg.text()); });
  await page.goto(`${base}/3d/#psn-foldhouse`, { waitUntil: 'networkidle' });
  await waitModel('psn-foldhouse');
  s = await state();
  const mobileLayout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    canvas: document.querySelector('#model-canvas').getBoundingClientRect().toJSON(),
    tabsScrollable: document.querySelector('#model-tabs').scrollWidth > document.querySelector('#model-tabs').clientWidth,
    controlsVisible: [...document.querySelectorAll('.stage__tools .tool:not([hidden])')].every((el) => el.getBoundingClientRect().width > 0),
  }));
  ok('deep link opens the rebuilt module on mobile', s.id === 'psn-foldhouse' && s.loaded);
  ok('mobile page has no horizontal overflow', !mobileLayout.overflow);
  ok('mobile stage and controls fit the viewport', mobileLayout.canvas.width <= 390 && mobileLayout.canvas.height > 400 && mobileLayout.controlsVisible, `${Math.round(mobileLayout.canvas.width)}×${Math.round(mobileLayout.canvas.height)}`);
  ok('mobile model tabs use their own horizontal scroller', mobileLayout.tabsScrollable);
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('#showroom').offsetTop - 14, behavior: 'instant' }));
  await page.waitForTimeout(700);
  await shot('mobile-showroom.png');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(350);
  await shot('mobile-hero.png');
  await page.locator('#auto-toggle').tap();
  ok('touch toggle works on mobile', (await state()).autoRotate === false);
  await page.evaluate(() => window.__PSN_VIEWER__.select('aqua08'));
  await waitModel('aqua08');
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('#showroom').offsetTop - 14, behavior: 'instant' }));
  await page.waitForTimeout(500);
  const mobileAquaButton = await page.locator('#aqua-doors').boundingBox();
  ok('AQUA 08 and its door control are visible on mobile in the common stage', mobileAquaButton && mobileAquaButton.width > 90 && mobileAquaButton.height >= 30 && !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
  await page.locator('#aqua-doors').tap();
  await page.waitForFunction(() => { const a = window.__PSN_VIEWER__?.state.aqua; return a?.open === 8 && a.stepsVisible === 8; }, null, { timeout: 8000 });
  s = await state();
  ok('touch tap opens all AQUA cabins and ladders on mobile', s.aqua.open === 8 && s.aqua.stepsVisible === 8 && s.autoEnabled === false && (await page.locator('#aqua-doors-label').textContent()) === 'Закрыть двери');
  await shot('mobile-aqua-open.png');
  await mobileContext.close();

  console.log('REDUCED MOTION + FALLBACK LINK');
  const calmer = await browser.newContext({ viewport: { width: 1100, height: 850 }, reducedMotion: 'reduce' });
  page = await calmer.newPage();
  await page.goto(`${base}/3d/#unknown-model`, { waitUntil: 'networkidle' });
  await waitModel('aqua08');
  s = await state();
  ok('prefers-reduced-motion starts with auto-rotate off', s.autoEnabled === false && s.autoRotate === false);
  ok('an unknown hash falls back to the first model — AQUA 08', s.id === 'aqua08' && s.hash === '#aqua08');
  await calmer.close();

  ok('no browser console or runtime errors', errors.length === 0, errors.join(' | '));
  if (warnings.length) console.log('  warnings:', warnings.slice(0, 5));
  console.log(`\nPASS ${checks.length} checks`);
} catch (error) {
  console.error('\nFAILED after', checks.length, 'checks:', error.stack || error);
  if (errors.length) console.error('Browser errors:', errors.slice(0, 10));
  process.exitCode = 1;
} finally {
  await browser.close();
}
