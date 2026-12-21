// Приёмочные проверки публичного сайта ПСН в реальном браузере Edge.
// Сервер: PORT=8131 node scripts/serve.mjs. Запуск: node scripts/test-site.mjs [baseUrl] [--shots]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELS } from '../src/site-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const base = (args.find((x) => x.startsWith('http')) || 'http://127.0.0.1:8130').replace(/\/$/, '');
const shots = args.includes('--shots');
const docs = path.join(root, 'docs', 'site');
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
const errors = [];
const track = (page, prefix = '') => {
  page.on('pageerror', (e) => errors.push(prefix + 'PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(prefix + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/does-not-exist/')) errors.push(prefix + `HTTP ${r.status()} ${r.url()}`); });
};
let page;
async function go(route, wait = 'networkidle') {
  const resp = await page.goto(base + route, { waitUntil: wait });
  return resp;
}
async function shot(name, fullPage = false) {
  if (shots) await page.screenshot({ path: path.join(docs, name), fullPage });
}
async function text(sel) { return (await page.locator(sel).textContent()).trim(); }
async function pageScrollWidth() { return page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); }

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await context.addInitScript(() => {
    window.__opened = [];
    window.open = (url) => { window.__opened.push(String(url)); return null; };
  });
  page = await context.newPage();
  track(page);

  console.log('ГЛАВНАЯ /');
  let r = await go('/');
  ok('homepage responds 200 and uses the new title', r.status() === 200 && (await page.title()).includes('продажа, подбор и 3D-модели'));
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
  ok('Oswald and Manrope load locally', fonts.includes('Oswald') && fonts.includes('Manrope'), [...new Set(fonts)].join(', '));
  const h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim();
  ok('hero carries the bold industrial headline', h1 === 'ПРИЦЕП, КОТОРЫЙ НЕ ПОДВЕДЁТ', h1);
  ok('hero uses a real photo-based model poster', await page.locator('.hero__pic img').evaluate((im) => im.complete && im.naturalWidth === 960));
  ok('five real models are shown in the homepage catalogue', (await page.locator('#models .pcard').count()) === 5 && (await page.locator('#models .pcard').evaluateAll((els) => els.map((e) => e.dataset.model))).join(',') === MODELS.map((m) => m.slug).join(','));
  ok('all five homepage card images are loaded', await page.locator('#models .pcard__img img').evaluateAll((imgs) => imgs.every((im) => im.complete && im.naturalWidth > 0)));
  ok('homepage has four proof facts and the 3D feature band', (await page.locator('.hero .fact').count()) === 4 && (await page.locator('.band3d').count()) === 1);
  ok('homepage keeps AQUA 08 as the first card', (await page.locator('#models .pcard').first().getAttribute('data-model')) === 'aqua08');
  ok('homepage has six benefits and four purchase steps', (await page.locator('.benefit').count()) === 6 && (await page.locator('.step').count()) === 4);
  ok('homepage FAQ has five questions', (await page.locator('.faq details').count()) === 5);
  let sw = await pageScrollWidth();
  ok('desktop homepage has no horizontal overflow', sw[0] <= sw[1] + 1, `${sw[0]} / ${sw[1]}`);
  const bodyText = (await page.locator('body').innerText()).toLowerCase();
  ok('old rental/test placeholder copy is gone from homepage', !/псн-тех|псн-фургон|псн-мастер|псн-реф|тестовая версия/.test(bodyText));
  const homeLinks = await page.locator('a').evaluateAll((els) => els.map((e) => e.href));
  ok('homepage links to the 3D showroom and five product pages', homeLinks.filter((h) => h === base + '/3d/').length >= 3 && MODELS.every((m) => homeLinks.includes(base + `/katalog/${m.slug}/`)), `${homeLinks.filter((h) => h === base + '/3d/').length} showroom links`);
  await shot('home-desktop.png');
  if (shots) await page.screenshot({ path: path.join(docs, 'home-desktop-full.png'), fullPage: true });
  await page.locator('.faq details').nth(1).locator('summary').click();
  ok('FAQ accordion opens on click', await page.locator('.faq details').nth(1).evaluate((el) => el.open));

  console.log('КАТАЛОГ /katalog/');
  r = await go('/katalog/');
  ok('catalog responds 200', r.status() === 200);
  ok('catalog shows five models and three filters', (await page.locator('#catalogGrid .pcard').count()) === 5 && (await page.locator('.filter-btn').count()) === 3);
  ok('catalog explains model count to screen readers', (await page.locator('#catalogCount').textContent()).includes('все 5 моделей'));
  await page.locator('.filter-btn[data-filter="cargo"]').click();
  let visibleIds = await page.locator('#catalogGrid .pcard:not(.is-filtered)').evaluateAll((els) => els.map((e) => e.dataset.model));
  ok('filter «Перевозка и платформы» leaves dog, flatbed and moto', visibleIds.join(',') === 'psn-dog,psn-flatbed,psn-moto', visibleIds.join(', '));
  ok('filter updates the visible counter', (await page.locator('#catalogCount').textContent()) === 'Показано 3 из 5 моделей');
  await page.locator('.filter-btn[data-filter="modules"]').click();
  visibleIds = await page.locator('#catalogGrid .pcard:not(.is-filtered)').evaluateAll((els) => els.map((e) => e.dataset.model));
  ok('filter «Дома и модули» leaves AQUA 08 and the merged module', visibleIds.join(',') === 'aqua08,psn-foldhouse' && (await page.locator('#catalogGrid [data-model="psn-service"]').count()) === 0, visibleIds.join(', '));
  ok('active filter is exposed with aria-pressed', (await page.locator('.filter-btn[data-filter="modules"]').getAttribute('aria-pressed')) === 'true');
  await page.locator('.filter-btn[data-filter="all"]').click();
  ok('«Все модели» restores all five cards', (await page.locator('#catalogGrid .pcard:not(.is-filtered)').count()) === 5);
  await shot('catalog-desktop.png');

  console.log('ПЯТЬ КАРТОЧЕК ТОВАРОВ');
  for (const m of MODELS) {
    r = await go(`/katalog/${m.slug}/`);
    const title = await text('h1');
    const cards = await page.locator('.related .pcard').count();
    const specs = await page.locator('.spec-row').count();
    const uses = await page.locator('.use-list li').count();
    const selected = await page.locator('#leadModel').inputValue();
    const glbHref = m.glb ? await page.locator('.product-actions__sub a').first().getAttribute('href') : null;
    const cta = await page.locator('.product-view-cta__actions a').first().getAttribute('href');
    let glbOk = true;
    if (m.glb) {
      const glb = await page.request.get(new URL(glbHref, page.url()).href);
      glbOk = glb.status() === 200 && (await glb.body()).length > 200000;
    }
    const externalOk = m.external3d ? cta === m.external3d : cta === `../../3d/#${m.viewerId}`;
    ok(`${m.slug}: title, content, related, 3D link${m.glb ? ' and GLB' : ''}`, r.status() === 200 && title === m.title && cards === 3 && specs === m.specs.length && uses >= 3 && selected === m.slug && glbOk && externalOk, `${title}; ${specs} specs; ${uses} use cases`);
    const priceText = await page.locator('.product-price').textContent();
    const priceOk = m.priceFrom ? priceText.includes(`от ${String(m.priceFrom).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₽`) : priceText.includes('Цена по запросу');
    ok(`${m.slug}: ${m.priceFrom ? 'цена из прайса' : 'цена по запросу'}, disclaimer present`, priceOk && (await page.locator('.disclaimer').count()) === 1);
  }

  await go('/katalog/psn-dog/');
  ok('прицеп для собак: показаны все 5 исполнений из прайса', (await page.locator('.variant').count()) === 5 && (await page.locator('.variant h3').allTextContents()).join('|') === '1 отсек|2 отсека|3 отсека|4 отсека|4 отсека · 2 оси');
  const variantText = await page.locator('.variants-grid').textContent();
  ok('прицеп для собак: модели, артикулы и цены всех исполнений совпадают с прайсом',
    ['3791Г1', '3791G1 СБ-1', 'от 275 000 ₽', '3791G1 СБ-2', 'от 302 000 ₽', '3791G1 СБ-3', 'от 382 000 ₽', '3791Г2', '3791G2 СБ-4', 'от 453 000 ₽', '3792Г2', '3792G2 СБ-4', 'от 527 000 ₽'].every((x) => variantText.includes(x)));
  const variantsCopy = await page.locator('.variants').textContent();
  ok('прицеп для собак: прайсовые размеры, масса, подвеска и число решёток опубликованы', ['2500 × 1300 × 1025', '2440 × 1240 × 900', '745 кг', 'Одноосная торсионная', 'Двухосная торсионная', '4 шт.'].every((x) => variantsCopy.includes(x)));
  ok('в линейке выделено показанное в 3D исполнение и указан источник данных', (await page.locator('.variant--featured').getAttribute('data-variant')) === '4s' && (await page.locator('.variant--featured .variant__flag').textContent()).includes('Показано в 3D') && variantsCopy.includes('прайс из чата ПСН'));
  await page.waitForTimeout(450);
  await shot('product-dog-desktop.png');
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.variants').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(450);
  await shot('product-dog-variants-desktop.png');
  const dogHasNoBrand = !/\u0438\u0441\u0442\u043e\u043a/i.test(await page.locator('body').innerText()) && !/\u0438\u0441\u0442\u043e\u043a/i.test(await page.content());
  await go('/');
  ok('название стороннего производителя отсутствует на публичных страницах', dogHasNoBrand && !/\u0438\u0441\u0442\u043e\u043a/i.test(await page.locator('body').innerText()) && !/\u0438\u0441\u0442\u043e\u043a/i.test(await page.content()));
  await go('/katalog/');
  ok('в каталоге у семейства собачьих прицепов цена «от 275 000 ₽» и бейдж «5 исполнений»', (await page.locator('.pcard[data-model="psn-dog"]').textContent()).includes('от 275 000 ₽') && (await page.locator('.pcard[data-model="psn-dog"]').textContent()).includes('5 исполнений'));
  ok('в каталоге у бортового прицепа цена «от 135 000 ₽» (младший вид) и бейдж «2 исполнения»', (await page.locator('.pcard[data-model="psn-flatbed"]').textContent()).includes('от 135 000 ₽') && (await page.locator('.pcard[data-model="psn-flatbed"]').textContent()).includes('2 исполнения'));
  ok('в каталоге у прицепов для мототехники цена «от 444 000 ₽» и бейдж «4 исполнения»', (await page.locator('.pcard[data-model="psn-moto"]').textContent()).includes('от 444 000 ₽') && (await page.locator('.pcard[data-model="psn-moto"]').textContent()).includes('4 исполнения'));

  await go('/katalog/psn-flatbed/');
  ok('бортовой прицеп: два вида — без крышки и с крышкой', (await page.locator('.variant').count()) === 2 && (await page.locator('.variant h3').allTextContents()).join('|') === 'Без крышки|С крышкой');
  const flatVariants = await page.locator('.variants').textContent();
  ok('бортовой прицеп: модели, артикулы, габариты, цены и опция колпака перенесены из прайса', ['3791В2', '3791B2 OH 23-13-04', 'от 135 000 ₽', '3791В3', '3791B3 OH 26-16-04', 'от 154 000 ₽', '2300×1320×400', '2250×1270×400', '2600×1600×400', '2550×1550×400', 'Передний и задний', 'Только задний', 'Подъёмный колпак из сэндвич-панелей 30 мм', 'от 40 000 ₽', 'ламинированной фанеры 12 мм'].every((x) => flatVariants.includes(x)));
  const flatPage = await page.locator('main').textContent();
  ok('бортовой прицеп: основной 3D — 3791В3 с подъёмным колпаком и четырьмя угловыми защёлками, без запасного колеса', (await page.locator('.variant--featured').getAttribute('data-variant')) === 'v3' && (await page.locator('.product-price').textContent()).includes('от 154 000 ₽') && ['3791В3', 'подъёмным колпаком', 'Четыре угловые защёлки держат борта', 'два газовых подъёмника', 'Запасного колеса нет'].every((x) => flatPage.includes(x)));
  await page.waitForTimeout(450);
  await shot('product-flatbed-desktop.png');
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.variants').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(450);
  await shot('product-flatbed-variants-desktop.png');
  await go('/katalog/psn-moto/');
  ok('прицеп для мототехники: четыре вида с аппарелью из прайса', (await page.locator('.variant').count()) === 4 && (await page.locator('.variant h3').allTextContents()).join('|') === 'Базовый одноосный|Двухосный лёгкий|Клиновидный усиленный|Категория O2 · 2500 кг');
  const motoVariants = await page.locator('.variants').textContent();
  ok('мотофургоны: модели, артикулы, габариты и четыре цены перенесены из прайса', ['3791М2', '3791M2 МТСК 25-16-1725', 'от 444 000 ₽', '3792М4', '3792M4 МТСК 35-16-1725', 'от 530 500 ₽', '3791М3', '3791M3 МТКЛ 33-16-1725', 'от 496 500 ₽', '3793М2', 'от 733 500 ₽', 'от 763 000 ₽', '2500×1620×1725', '2440×1560×1600', '3500×1620×1725', '3300×1620×1725', '3500×2000×1925', '4000×2000×1925', '185/75 R13C', 'тормозом-наката', '450 кг', '3 петли', 'запор Push'].every((x) => motoVariants.includes(x)));
  const motoMain = await page.locator('main').textContent();
  ok('мотофургон: основной 3D — базовый 3791М2 с новой ценой, скосом, аппарелью и окном; без старого салона и запаски', (await page.locator('.variant--featured').getAttribute('data-variant')) === 'm2' && (await page.locator('.product-price').textContent()).includes('от 444 000 ₽') && motoMain.includes('аэродинамический скос') && motoMain.includes('запасного колеса в модели нет') && motoMain.includes('3 петлях') && !motoMain.includes('светлым салоном'));
  await page.waitForTimeout(450);
  await shot('product-moto-desktop.png');
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.variants').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(450);
  await shot('product-moto-variants-desktop.png');
  console.log('ЕДИНЫЙ МОДУЛЬ ПВР + МИНИ-ВИДЕО');
  await go('/katalog/psn-foldhouse/');
  const moduleTitle = await text('h1');
  const modulePage = await page.locator('main').innerText();
  ok('раскладной дом и дом для спецслужб объединены в одной карточке', moduleTitle === 'Быстро-сборный модуль' && modulePage.includes('одна карточка вместо прежних') && modulePage.includes('ПВР') && (await page.locator('#leadModel').inputValue()) === 'psn-foldhouse');
  const moduleSpecs = await text('.spec-list');
  ok('новый модуль: шесть сэндвич-панелей, размеры 3×2×2 м и регламент сборки из схемы', ['3000×2000×2000 мм снаружи', '2940×1940×1890 мм внутри', 'Шесть цельных сэндвич-панелей', '3–5 минут, 4 человека', '2000×3000×500 мм', 'Дверь с тёмным окном'].every((x) => moduleSpecs.includes(x)));
  ok('старая копия про синий патрубок, ливрею и пункт обогрева удалена', !modulePage.includes('синий патрубок') && !modulePage.includes('ПУНКТ ОБОГРЕВА') && !modulePage.includes('Оранжево-синие полосы') && !modulePage.includes('Белая дверь'));
  const video = page.locator('#assembly video');
  const videoMeta = await video.evaluate((v) => new Promise((resolve) => {
    const finish = () => resolve({ duration: v.duration, width: v.videoWidth, height: v.videoHeight, controls: v.controls, loop: v.loop, muted: v.defaultMuted, poster: v.poster });
    if (v.readyState >= 1) return finish();
    v.addEventListener('loadedmetadata', finish, { once: true });
    v.addEventListener('error', () => resolve({ error: v.error?.message || 'video error' }), { once: true });
    setTimeout(() => resolve({ error: 'timeout', ready: v.readyState }), 12000);
    v.load();
  }));
  ok('мини-видео сборки: H.264-ролик 13,4 с, 1280×720, с постером и управлением', Math.abs(videoMeta.duration - 13.4167) < 0.1 && videoMeta.width === 1280 && videoMeta.height === 720 && videoMeta.controls && videoMeta.loop && videoMeta.poster.endsWith('/assets/video/module-assembly-poster.webp'), JSON.stringify(videoMeta));
  const videoResp = await page.request.get(base + '/assets/video/module-assembly.mp4');
  const videoBytes = await videoResp.body();
  ok('видеофайл опубликован локально: MP4, более 700 КБ, корректный заголовок', videoResp.status() === 200 && videoResp.headers()['content-type'].includes('video/mp4') && videoBytes.length > 700000 && videoBytes.subarray(4, 8).toString() === 'ftyp', `${videoBytes.length} bytes`);
  const animSteps = await page.locator('.assembly-steps li').allTextContents();
  ok('в карточке модуля показаны все шесть шагов схемы и параметры сборки', animSteps.length === 6 && animSteps[0].includes('установите пол') && animSteps[1].includes('замками-защёлками') && animSteps[2].includes('вторую боковую') && animSteps[3].includes('дверью') && animSteps[4].includes('крыш') && animSteps[5].includes('тёплые маты') && (await page.locator('.assembly-steps__meta').textContent()).includes('4 человека'));
  await page.waitForTimeout(650);
  await shot('product-module-desktop.png');
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('#assembly').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(500);
  await shot('product-module-assembly-desktop.png');
  await go('/katalog/psn-service/');
  await page.waitForURL(/\/katalog\/psn-foldhouse\/$/);
  ok('старый адрес отдельной карточки ведёт на объединённую', page.url().endsWith('/katalog/psn-foldhouse/') && (await text('h1')) === 'Быстро-сборный модуль', page.url());
  await go('/katalog/aqua08/');
  ok('AQUA 08 ведёт в общую витрину ПСН и скачивается локально', (await page.locator('.product-actions a.btn--ghost').getAttribute('href')) === '../../3d/#aqua08' && (await page.locator('.product-actions__sub a').first().getAttribute('href')) === '../../assets/models/aqua08.glb');
  ok('AQUA 08 page makes clear it is a presentation concept', (await page.locator('.disclaimer').innerText()).includes('презентационный концепт'));
  await shot('product-aqua-desktop.png');
  await page.locator('.product-actions a.btn--ghost').click();
  await page.waitForFunction(() => window.__PSN_VIEWER__?.state.loaded && window.__PSN_VIEWER__.state.id === 'aqua08', null, { timeout: 30000 });
  const aquaOnSite = await page.evaluate(() => ({ triangles: window.__PSN_VIEWER__.state.stats.triangles, rig: window.__PSN_VIEWER__.state.aqua?.ready, doors: window.__PSN_VIEWER__.state.aqua?.doors, buttonVisible: !document.querySelector('#aqua-doors').hidden }));
  ok('AQUA 08 действительно открывается на сайте: 341 080 треугольников и интерактивный риг на 8 дверей', page.url().endsWith('/3d/#aqua08') && aquaOnSite.triangles > 300000 && aquaOnSite.rig && aquaOnSite.doors === 8 && aquaOnSite.buttonVisible, JSON.stringify(aquaOnSite));
  await go('/katalog/psn-moto/');
  await page.locator('.product-actions a.btn--ghost').click();
  await page.waitForFunction(() => window.__PSN_VIEWER__?.state.loaded && window.__PSN_VIEWER__.state.id === 'psn-moto', null, { timeout: 30000 });
  ok('«Смотреть в 3D» on a product page opens its model in the real showroom', page.url().endsWith('/3d/#psn-moto') && (await page.evaluate(() => window.__PSN_VIEWER__.state.stats.triangles)) > 30000);

  console.log('ЗАЯВКА В WHATSAPP / ЗВОНОК');
  await go('/katalog/psn-dog/');
  await page.locator('#leadForm button[type="submit"]').click();
  ok('empty lead form is rejected at the name field', (await page.locator('#leadError').isVisible()) && (await page.locator('#leadError').textContent()).includes('имя') && (await page.locator('#leadName').getAttribute('aria-invalid')) === 'true');
  await page.fill('#leadName', 'Иван');
  await page.fill('#leadPhone', '12-34');
  await page.locator('#leadForm button[type="submit"]').click();
  ok('invalid phone is rejected with an accessible message', (await page.locator('#leadError').textContent()).includes('телефон') && (await page.locator('#leadPhone').getAttribute('aria-invalid')) === 'true');
  await page.fill('#leadPhone', '+7 (999) 123-45-67');
  await page.locator('#leadForm button[type="submit"]').click();
  ok('consent is required before a draft can be created', (await page.locator('#leadError').textContent()).includes('согласие'));
  await page.fill('#leadTask', 'Поездки с двумя собаками на выставки');
  await page.locator('#leadForm input[name="consent"]').check();
  await page.locator('#leadForm button[type="submit"]').click();
  await page.waitForTimeout(350);
  const lead = await page.evaluate(() => ({
    hidden: document.querySelector('#leadResult').hidden,
    status: document.querySelector('#leadStatus').textContent,
    wa: document.querySelector('#leadWhatsapp').href,
    opened: window.__opened.at(-1),
    errorHidden: document.querySelector('#leadError').hidden,
  }));
  const waText = new URL(lead.wa).searchParams.get('text');
  ok('valid form creates a WhatsApp draft without sending it', !lead.hidden && lead.errorHidden && lead.opened === lead.wa && lead.wa.startsWith('https://wa.me/79035945288?text='));
  ok('draft contains preselected model, name, phone and task', ['Модель: Прицеп для собак', 'Имя: Иван', 'Телефон: +7 (999) 123-45-67', 'Поездки с двумя собаками на выставки'].every((part) => waText.includes(part)) && lead.status.includes('Прицеп для собак'));
  const resultActions = await page.locator('#leadResult a').evaluateAll((els) => els.map((e) => ({ href: e.getAttribute('href'), text: e.textContent.trim() })));
  ok('after drafting only WhatsApp and a call to the owner number are offered', resultActions.length === 2 && resultActions[0].href.startsWith('https://wa.me/79035945288?text=') && resultActions[1].href === 'tel:+79035945288' && resultActions[1].text.includes('8 903 594-52-88') && (await page.locator('a[href^="mailto:"]').count()) === 0);
  ok('consent links point to the correct legal pages', (await page.locator('.consent a').first().getAttribute('href')) === '../../soglasie/' && (await page.locator('.consent a').last().getAttribute('href')) === '../../politika/');
  const legalTargets = await Promise.all(['/politika/', '/soglasie/'].map(async (p) => (await page.request.get(base + p)).status()));
  ok('both legal documents are reachable', legalTargets.every((x) => x === 200));
  await go('/');
  ok('homepage form starts with neutral model choice', (await page.locator('#leadModel').inputValue()) === '');
  const phoneLinks = await page.locator('a[href^="tel:"]').evaluateAll((els) => els.map((e) => ({ href: e.getAttribute('href'), text: e.textContent.trim() })));
  ok('only the owner phone +79035945288 is published as a phone contact', phoneLinks.length >= 4 && phoneLinks.every((x) => x.href === 'tel:+79035945288' && x.text.includes('8 903 594-52-88')), `${phoneLinks.length} phone links`);
  const contactBlock = await page.locator('.site-foot').innerText();
  ok('footer contains the owner phone and no email', contactBlock.includes('8 903 594-52-88') && !contactBlock.includes('@') && (await page.locator('a[href^="mailto:"]').count()) === 0);

  console.log('УСЛОВИЯ, ПРАВОВЫЕ СТРАНИЦЫ, РЕДИРЕКТЫ');
  r = await go('/usloviya/');
  ok('terms page explains payment, delivery, documents and warranty', r.status() === 200 && (await page.locator('.terms-section').count()) === 8 && (await page.locator('h1').innerText()).replace(/\s+/g, ' ').includes('ОПЛАТА, ДОСТАВКА'));
  ok('terms page uses the unified header and footer', (await page.locator('.site-head').count()) === 1 && (await page.locator('.site-foot').count()) === 1);
  for (const [dir, expected] of [['politika', 'Политика обработки персональных данных'], ['soglasie', 'Согласие на обработку персональных данных']]) {
    r = await go(`/${dir}/`);
    const t = await text('h1');
    const body = await page.locator('body').innerText();
    ok(`${dir}: legal document is styled in the unified shell`, r.status() === 200 && t.includes(expected) && (await page.locator('.legal-card').count()) === 1 && (await page.locator('.site-head').count()) === 1);
    const contactLinks = await page.locator('a[href^="mailto:"], a[href*="wa.me"]').count();
    ok(`${dir}: contains no old email, company details or rental wording`, !/@|ОГРН|ИНН|КПП|Оптический|каравана/i.test(body) && contactLinks === 0);
  }
  ok('consent describes voluntary processing for a PSN lead', (await page.locator('.legal-card').innerText()).includes('владельцу сайта ПСН') && (await page.locator('.legal-card').innerText()).includes('не сохраняет данные формы'));
  r = await go('/katalog/psn-tech/');
  await page.waitForURL(/\/katalog\/$/);
  ok('retired fictional model URL redirects to the new catalogue', r.status() === 200 && page.url().endsWith('/katalog/'));
  const bad = await context.newPage();
  const badResp = await bad.goto(base + '/this-page-does-not-exist-psn/', { waitUntil: 'domcontentloaded' });
  ok('missing page returns a branded 404 with a route back', badResp.status() === 404 && (await bad.locator('h1').textContent()).includes('Такой страницы нет') && (await bad.locator('a').count()) >= 2);
  await bad.close();

  console.log('ШИРИНА 390×844');
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await mobile.addInitScript(() => { window.open = () => null; });
  const mpage = await mobile.newPage();
  track(mpage, 'MOBILE ');
  const previous = page;
  page = mpage;
  await go('/');
  sw = await pageScrollWidth();
  ok('mobile homepage has no horizontal overflow', sw[0] <= sw[1] + 1, `${sw[0]} / ${sw[1]}`);
  ok('mobile header collapses navigation into a burger', await page.locator('#menuToggle').isVisible() && !(await page.locator('.head__nav').isVisible()) && !(await page.locator('.head__right .btn').isVisible()));
  await page.locator('#menuToggle').click();
  ok('burger opens the mobile menu and updates aria-expanded', (await page.locator('#menuToggle').getAttribute('aria-expanded')) === 'true' && await page.locator('#mobileMenu').isVisible() && (await page.locator('#mobileMenu a').count()) === 8);
  await shot('home-mobile-menu.png');
  await page.keyboard.press('Escape');
  ok('Escape closes the mobile menu', (await page.locator('#menuToggle').getAttribute('aria-expanded')) === 'false' && await page.locator('#mobileMenu').isHidden());
  await shot('home-mobile.png');
  await go('/katalog/');
  sw = await pageScrollWidth();
  ok('mobile catalog fits viewport and filters wrap', sw[0] <= sw[1] + 1 && (await page.locator('.filter-btn').count()) === 3 && (await page.locator('.pcard').count()) === 5);
  await go('/katalog/psn-foldhouse/');
  sw = await pageScrollWidth();
  const mobileWidths = await page.evaluate(() => ({ poster: document.querySelector('.product-poster').getBoundingClientRect().width, input: document.querySelector('#leadName').getBoundingClientRect().width, h1: document.querySelector('h1').getBoundingClientRect().width }));
  ok('mobile product page fits viewport and form fields remain usable', sw[0] <= sw[1] + 1 && mobileWidths.poster > 330 && mobileWidths.poster <= 390 && mobileWidths.input > 230 && mobileWidths.h1 <= 360, JSON.stringify(mobileWidths));
  await shot('product-module-mobile.png');
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('#assembly').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(500);
  sw = await pageScrollWidth();
  const mobileVideo = await page.locator('#assembly video').evaluate((v) => ({ width: v.getBoundingClientRect().width, viewport: innerWidth, ready: v.readyState }));
  ok('mobile module: мини-видео и шаги сборки помещаются без горизонтальной прокрутки', sw[0] <= sw[1] + 1 && mobileVideo.width > 300 && mobileVideo.width <= mobileVideo.viewport, JSON.stringify(mobileVideo));
  await shot('product-module-assembly-mobile.png');
  await go('/katalog/psn-dog/');
  sw = await pageScrollWidth();
  const mobileVariants = await page.evaluate(() => ({ cards: document.querySelectorAll('.variant').length, width: Math.max(...[...document.querySelectorAll('.variant')].map((el) => el.getBoundingClientRect().width)), viewport: innerWidth }));
  ok('mobile dog page: все 5 исполнений помещаются без горизонтальной прокрутки', sw[0] <= sw[1] + 1 && mobileVariants.cards === 5 && mobileVariants.width <= mobileVariants.viewport, JSON.stringify(mobileVariants));
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.variants').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(450);
  await shot('product-dog-variants-mobile.png');
  await go('/katalog/psn-flatbed/');
  sw = await pageScrollWidth();
  const mobileFlat = await page.evaluate(() => ({ cards: document.querySelectorAll('.variant').length, width: Math.max(...[...document.querySelectorAll('.variant')].map((el) => el.getBoundingClientRect().width)), viewport: innerWidth }));
  ok('mobile flatbed: два вида помещаются без горизонтальной прокрутки', sw[0] <= sw[1] + 1 && mobileFlat.cards === 2 && mobileFlat.width <= mobileFlat.viewport, JSON.stringify(mobileFlat));
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.variants').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(450);
  await shot('product-flatbed-variants-mobile.png');
  await go('/katalog/psn-moto/');
  sw = await pageScrollWidth();
  const mobileMoto = await page.evaluate(() => ({ cards: document.querySelectorAll('.variant').length, width: Math.max(...[...document.querySelectorAll('.variant')].map((el) => el.getBoundingClientRect().width)), viewport: innerWidth }));
  ok('mobile moto page: все 4 вида помещаются без горизонтальной прокрутки', sw[0] <= sw[1] + 1 && mobileMoto.cards === 4 && mobileMoto.width <= mobileMoto.viewport, JSON.stringify(mobileMoto));
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.variants').getBoundingClientRect().top + window.scrollY - 74, behavior: 'instant' }));
  await page.waitForTimeout(450);
  await shot('product-moto-variants-mobile.png');
  await go('/usloviya/');
  sw = await pageScrollWidth();
  ok('mobile terms page fits viewport', sw[0] <= sw[1] + 1);
  await mobile.close();
  page = previous;
  await context.close();

  ok('no browser errors, page errors or failed resources on normal pages', errors.length === 0, errors.slice(0, 4).join(' | '));
  console.log(`\nPASS ${checks.length} checks`);
} catch (error) {
  console.error('\nFAILED after', checks.length, 'checks:', error.stack || error);
  if (errors.length) console.error('Captured browser errors:', errors.slice(0, 12));
  process.exitCode = 1;
} finally {
  await browser.close();
}
