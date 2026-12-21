// Сборка публичного сайта ПСН: главная, каталог, пять карточек, условия и правовые страницы.
// Контент — src/site-data.mjs и src/legal/*.html. Запуск: node scripts/build-site.mjs
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BENEFITS, CONTACTS, FAQ, FILTERS, MODELS } from '../src/site-data.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const hashOf = (rel) => {
  const p = join(root, rel);
  return existsSync(p) ? createHash('sha1').update(readFileSync(p)).digest('hex').slice(0, 8) : 'dev';
};
const cssV = hashOf('assets/build/site.css');
const jsV = hashOf('assets/build/site.js');
const canonical = (path) => `${CONTACTS.site}${path.replace(/^\/+/, '')}`;
const posterUrl = (path) => canonical(`assets/models/posters/${path}`);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const write = (rel, html) => {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  // Пустые строки условных блоков не должны оставлять пробелы в готовом HTML.
  const clean = (html.endsWith('\n') ? html : html + '\n').replace(/^[\t ]+$/gm, '');
  writeFileSync(file, clean, 'utf8');
  console.log('written', rel.replaceAll('\\', '/'));
};
const allSlugs = new Set(MODELS.map((m) => m.slug));
const bySlug = Object.fromEntries(MODELS.map((m) => [m.slug, m]));

function head({ title, description, path = '', prefix = './', image = 'psn-foldhouse.webp', noindex = false }) {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${noindex ? '<meta name="robots" content="noindex, nofollow">' : `<link rel="canonical" href="${canonical(path)}">`}
  <meta name="theme-color" content="#ffc400">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="ПСН — Прицепы специального назначения">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical(path)}">
  <meta property="og:image" content="${posterUrl(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${posterUrl(image)}">
  <link rel="icon" href="${prefix}assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${prefix}assets/fonts/oswald-cyr.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${prefix}assets/fonts/manrope-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${prefix}assets/build/site.css?v=${cssV}">
  <script type="module" src="${prefix}assets/build/site.js?v=${jsV}"></script>
</head>`;
}

function header(prefix = './', active = '', leadHref = `${prefix}#lead`) {
  const links = [
    ['catalog', `${prefix}katalog/`, 'Каталог'],
    ['3d', `${prefix}3d/`, '3D-модели'],
    ['how', `${prefix}#how`, 'Как купить'],
    ['terms', `${prefix}usloviya/`, 'Оплата и доставка'],
    ['contacts', `${prefix}#contacts`, 'Контакты'],
  ];
  const nav = links.map(([key, href, label]) => `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<a class="skip" href="#main">К содержимому</a>
<header class="site-head" id="top">
  <div class="wrap head">
    <a class="brand" href="${prefix}" aria-label="ПСН — Прицепы специального назначения, на главную">
      <span class="brand__mark" aria-hidden="true">ПСН</span>
      <span class="brand__name">Прицепы<br>специального назначения</span>
    </a>
    <nav class="head__nav" aria-label="Основная навигация">${nav}</nav>
    <div class="head__right">
      <a class="head__phone" href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a>
      <a class="btn btn--primary btn--sm" href="${leadHref}">Получить смету</a>
      <button class="burger" id="menuToggle" type="button" aria-label="Открыть меню" aria-controls="mobileMenu" aria-expanded="false"><span class="burger__icon" aria-hidden="true"></span></button>
    </div>
  </div>
  <div class="mobile-menu" id="mobileMenu" hidden>
    <div class="wrap">
      <div class="mobile-menu__grid">${links.map(([key, href, label]) => `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</div>
      <div class="mobile-menu__actions"><a class="btn btn--primary btn--sm" href="${leadHref}">Получить смету →</a><a class="btn btn--ghost btn--sm" href="${prefix}katalog/">Весь каталог</a></div>
      <a class="mobile-menu__phone" href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a>
    </div>
  </div>
</header>`;
}

function footer(prefix = './') {
  return `<footer class="site-foot">
  <div class="wrap foot-top">
    <div class="foot-brand">
      <a class="brand" href="${prefix}" aria-label="ПСН — на главную"><span class="brand__mark" aria-hidden="true">ПСН</span><span class="brand__name">Прицепы<br>специального назначения</span></a>
      <p>Пять моделей для перевозки, сервиса и мобильных задач — в одной интерактивной 3D-витрине. AQUA 08 открывает коллекцию; прицепы и быстро-сборный модуль собраны по материалам из чата ПСН.</p>
    </div>
    <div class="foot-col"><h3>Каталог</h3><div class="foot-col__list">${MODELS.map((m) => `<a href="${prefix}katalog/${m.slug}/">${esc(m.title)}</a>`).join('')}</div></div>
    <div class="foot-col"><h3>Покупателю</h3><div class="foot-col__list"><a href="${prefix}3d/">3D-витрина</a><a href="${prefix}#how">Как купить</a><a href="${prefix}usloviya/">Оплата и доставка</a><a href="${prefix}#faq">Вопросы и ответы</a><a href="${prefix}politika/">Политика ПДн</a><a href="${prefix}soglasie/">Согласие на обработку ПДн</a></div></div>
    <div class="foot-col"><h3>Связаться</h3><div class="foot-col__list"><a class="foot-phone" href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a><span>Позвоните или оставьте заявку</span><span>Ответим в рабочее время</span></div></div>
  </div>
  <div class="wrap foot-bottom"><span>© 2026 ПСН · Прицепы специального назначения</span><span>Информация на сайте не является публичной офертой. Изображения — визуальные 3D-реконструкции.</span></div>
</footer>`;
}

function page({ title, description, path = '', prefix = './', active = '', image, noindex = false, body = '', bodyClass = '', leadHref }) {
  return `${head({ title, description, path, prefix, image, noindex })}
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${header(prefix, active, leadHref)}
<main id="main">
${body}
</main>
${footer(prefix)}
</body>
</html>`;
}

function modelCard(m, prefix = '') {
  const href = `${prefix}katalog/${m.slug}/`;
  const poster = `${prefix}assets/models/posters/${m.poster}`;
  const from = m.familyPriceFrom ?? m.priceFrom;
  const price = from ? `от ${money(from)} ₽` : "Цена по запросу";
  return `<article class="pcard" data-group="${m.group}" data-model="${m.slug}">
  <a class="pcard__img" href="${href}" aria-label="${esc(m.title)} — открыть карточку">
    <img src="${poster}" alt="${esc(m.title)} — 3D-постер прицепа ПСН" width="960" height="720" loading="lazy">
    <span class="pcard__badge">${esc(m.badge)}</span><span class="pcard__3d">3D</span>
  </a>
  <div class="pcard__body">
    <span class="pcard__cat">${esc(m.category)}</span>
    <h3 class="pcard__name"><a href="${href}">${esc(m.title)}</a></h3>
    <p class="pcard__note">${esc(m.summary)}</p>
    <div class="pcard__foot"><span class="pcard__price">${price}</span><div class="pcard__actions"><a class="pcard__more" href="${href}">Подробнее ↗</a><a class="btn btn--ghost btn--sm" href="${href}#lead">Смета</a></div></div>
  </div>
</article>`;
}

function leadBand(prefix = './', selected = '') {
  const options = MODELS.map((m) => `<option value="${m.slug}"${selected === m.slug ? ' selected' : ''}>${esc(m.title)}</option>`).join('');
  return `<section class="lead-band" id="lead" aria-labelledby="lead-title">
  <div class="wrap lead-band__grid">
    <div class="lead-band__copy">
      <span class="eyebrow eyebrow--dark">Заявка на прицеп</span>
      <h2 id="lead-title">РАССКАЖИТЕ ЗАДАЧУ —<br>ПОДБЕРЁМ ИСПОЛНЕНИЕ</h2>
      <p>Опишите, что планируете перевозить или разместить, и укажите удобный телефон. Мы уточним детали, проверим доступность и подготовим предложение со стоимостью и сроком.</p>
      <div class="lead-contacts"><a class="lead-phone" href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a><span>Позвоните или заполните форму заявки</span></div>
      <div class="lead-band__note"><span>Ответ в рабочее время</span><span>Без предоплаты за консультацию</span><span>Физлица и организации</span></div>
    </div>
    <div class="lead-card">
      <div class="lead-card__top"><span class="lead-card__title">БЫСТРАЯ ЗАЯВКА</span><span class="lead-card__step">3 поля · без регистрации</span></div>
      <form id="leadForm" data-whatsapp="${CONTACTS.whatsapp}" novalidate autocomplete="on">
        <div class="form-grid">
          <div class="field"><label for="leadName">Ваше имя *</label><input id="leadName" name="name" type="text" autocomplete="name" placeholder="Как к вам обращаться" required minlength="2"></div>
          <div class="field"><label for="leadPhone">Телефон *</label><input id="leadPhone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 (999) 000-00-00" required></div>
          <div class="field field--full"><label for="leadModel">Что рассматриваете?</label><select id="leadModel" name="model"><option value="">Подберите модель за меня</option>${options}</select></div>
          <div class="field field--full"><label for="leadTask">Задача или комментарий</label><textarea id="leadTask" name="task" placeholder="Что планируете перевозить или разместить? Какие детали важны?" rows="3"></textarea></div>
        </div>
        <input class="hp" type="checkbox" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="consent"><input type="checkbox" name="consent" required><span>Я даю <a href="${prefix}soglasie/" target="_blank" rel="noopener">согласие на обработку персональных данных</a> и принимаю <a href="${prefix}politika/" target="_blank" rel="noopener">политику</a>. Понимаю, что сайт не является публичной офертой.</span></label>
        <div class="form-error" id="leadError" role="alert" hidden></div>
        <div class="form-actions"><button class="btn btn--primary btn--lg" type="submit">Подготовить заявку в WhatsApp →</button></div>
        <div class="form-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4.5 6v5.4c0 4.5 3.1 8.2 7.5 9.6 4.4-1.4 7.5-5.1 7.5-9.6V6L12 3Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m8.7 12 2.2 2.2 4.4-4.5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><span>Браузер сформирует готовое сообщение и откроет WhatsApp. Вы сами подтверждаете отправку. Данные формы не сохраняются на сайте.</span></div>
        <div class="form-result" id="leadResult" role="status" aria-live="polite" hidden><strong>ЗАЯВКА СФОРМИРОВАНА</strong><p id="leadStatus"></p><div class="form-result__actions"><a class="btn btn--primary" id="leadWhatsapp" href="${CONTACTS.whatsapp}" target="_blank" rel="noopener">Отправить в WhatsApp ↗</a><a class="btn btn--ghost" href="${CONTACTS.phoneHref}">Позвонить: ${CONTACTS.phone}</a></div></div>
      </form>
    </div>
  </div>
</section>`;
}

/* ================================================================ главная */
const home = page({
  title: 'ПСН — прицепы специального назначения: продажа, подбор и 3D-модели',
  description: 'ПСН: туалетный модуль AQUA 08, прицеп для собак, бортовой прицеп с подъёмным колпаком, быстро-сборный модуль для ПВР и спецслужб, прицеп для мотоциклов. Пять интерактивных 3D-моделей, подбор исполнения, смета и доставка по России.',
  path: '',
  prefix: './',
  active: 'home',
  image: 'psn-foldhouse.webp',
  leadHref: '#lead',
  body: `
<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <span class="eyebrow">ПСН · продажа и подбор прицепов</span>
      <h1 id="hero-title">Прицеп, который<br>не подведёт</h1>
      <p class="lead">Пять моделей для работы и специальных задач: от перевозки собак и мототехники до быстро-сборного изотермического модуля для ПВР и спецслужб и флагманского санитарного модуля AQUA 08. Рассмотрите каждую в 3D и соберите исполнение под свою задачу.</p>
      <div class="hero__cta"><a class="btn btn--primary btn--lg" href="#models">Подобрать прицеп →</a><a class="btn btn--ghost btn--lg" href="3d/">Смотреть в 3D ↗</a></div>
      <div class="hero__hints"><span>4 обновлённые 3D-модели</span><span>Вращение 360°</span><span>Скачивание GLB</span></div>
    </div>
    <div class="hero__visual">
      <a class="hero__pic" href="katalog/psn-foldhouse/" aria-label="Быстро-сборный модуль для ПВР и спецслужб — открыть карточку модели">
        <img src="assets/models/posters/psn-foldhouse.webp" alt="Быстро-сборный изотермический модуль ПСН 3×2×2 метра с деревянной отделкой, дверью и замками — 3D-модель" width="960" height="720" fetchpriority="high">
        <span class="hero__label"><span aria-hidden="true">◆</span> В фокусе · быстро-сборный модуль</span>
      </a>
      <div class="hero__caption"><span>Интерактивный 3D-постер. В коллекции — ещё четыре модели.</span><a href="3d/">Открыть витрину ↗</a></div>
    </div>
  </div>
  <div class="wrap"><div class="hero__facts facts" aria-label="Коллекция в цифрах"><div class="fact"><b>05</b><span>моделей в каталоге</span></div><div class="fact"><b>3D</b><span>объёмный просмотр онлайн</span></div><div class="fact"><b>04</b><span>обновлённые 3D-модели</span></div><div class="fact"><b>ПО РФ</b><span>доставка и отправка транспортом</span></div></div></div>
</section>

<section class="section" id="models" aria-labelledby="models-title">
  <div class="wrap">
    <div class="section-head">
      <div><span class="eyebrow">Каталог · 5 моделей</span><h2 id="models-title">Модели, которые<br>решают задачу</h2></div>
      <a class="btn btn--ghost" href="katalog/">Весь каталог <span aria-hidden="true">→</span></a>
    </div>
    <div class="cards">${MODELS.map((m) => modelCard(m, '')).join('\n')}</div>
  </div>
</section>

<section class="band3d" aria-labelledby="band3d-title">
  <div class="wrap band3d__grid">
    <div class="band3d__copy">
      <span class="eyebrow">3D-витрина · онлайн без регистрации</span>
      <h2 id="band3d-title">Не просто фото.<br><span>Объём.</span></h2>
      <p>Все пять моделей теперь в одной витрине ПСН. Вращайте прицепы и модуль мышью или пальцем, приближайте фурнитуру и скачивайте GLB. AQUA 08 открывается с интерактивными дверями и выдвижными лестницами, остальные модели — рядом и в том же светлом формате.</p>
      <ul class="band3d__list"><li>5 моделей в одной витрине</li><li>Вращение и масштаб</li><li>Скачивание GLB</li><li>AQUA 08 с дверями и лестницами</li></ul>
      <div class="band3d__cta"><a class="btn btn--primary btn--lg" href="3d/">Открыть 3D-витрину <span aria-hidden="true">→</span></a><a class="btn btn--light btn--lg" href="3d/#aqua08">AQUA 08 с дверями <span aria-hidden="true">→</span></a></div>
    </div>
    <div class="band3d__visual">
      <a class="band3d__frame" href="3d/#psn-moto" aria-label="Открыть 3D-модель прицепа для мотоциклов"><img src="assets/models/posters/psn-moto.webp" alt="Прицеп для мотоциклов ПСН с опущенной аппарелью — кадр из интерактивной 3D-витрины" width="960" height="720" loading="lazy"></a>
      <div class="band3d__flag"><b>5 МОДЕЛЕЙ</b><span>В общей витрине ПСН</span></div>
    </div>
  </div>
</section>

<section class="section section--alt" aria-labelledby="benefits-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow">Сервис ПСН</span><h2 id="benefits-title">Что вы получаете<br>кроме прицепа</h2></div><p class="section-head__aside">Мы продаём не картинку из каталога, а подобранное решение. Состав, стоимость и сроки фиксируются в договоре.</p></div>
    <div class="benefits">${BENEFITS.map((b) => `<article class="benefit"><span class="benefit__no">${b.no}</span><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p></article>`).join('\n')}</div>
  </div>
</section>

<section class="section" id="how" aria-labelledby="how-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow">Как купить</span><h2 id="how-title">Четыре шага<br>до получения</h2></div><a class="btn btn--ghost" href="usloviya/">Условия покупки <span aria-hidden="true">→</span></a></div>
    <div class="steps"><article class="step"><span class="step__no">01</span><h3>Заявка</h3><p>Расскажите о задаче или выберите модель в 3D-витрине. Оставьте имя и телефон для связи.</p></article><article class="step"><span class="step__no">02</span><h3>Смета и конфигурация</h3><p>Уточняем детали, комплектацию, наличие и срок. Присылаем предложение со стоимостью.</p></article><article class="step"><span class="step__no">03</span><h3>Договор и оплата</h3><p>Фиксируем модель, опции, цену и срок поставки. Работаем с физическими и юридическими лицами.</p></article><article class="step"><span class="step__no">04</span><h3>Получение</h3><p>Самовывоз по предварительной договорённости или доставка. Передаём прицеп с документами и гарантийными материалами.</p></article></div>
  </div>
</section>

<section class="section section--alt" id="faq" aria-labelledby="faq-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow">Вопросы и ответы</span><h2 id="faq-title">Коротко о главном</h2></div><p class="section-head__aside">Не нашли ответ? Позвоните или оставьте заявку — уточним под вашу ситуацию.</p></div>
    <div class="faq">${FAQ.map((x, i) => `<details${i === 0 ? ' open' : ''}><summary><span>${esc(x.q)}</span><span class="faq__plus" aria-hidden="true">+</span></summary><p class="faq__answer">${esc(x.a)}</p></details>`).join('\n')}</div>
  </div>
</section>
${leadBand('./')}
`,
});
write('index.html', home);

/* ================================================================ каталог */
const catalog = page({
  title: 'Каталог ПСН — пять моделей с интерактивным 3D',
  description: 'Каталог ПСН: AQUA 08, прицеп для собак, бортовой прицеп, быстро-сборный изотермический модуль для ПВР и спецслужб, прицеп для мотоциклов. Сравнивайте назначение и оснащение, смотрите 3D и запрашивайте смету.',
  path: 'katalog/',
  prefix: '../',
  active: 'catalog',
  image: 'psn-dog.webp',
  body: `
<section class="page-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Хлебные крошки"><a href="../">Главная</a><i></i><span>Каталог</span></nav>
    <div class="page-hero__row"><div><span class="eyebrow">Каталог ПСН · 05 моделей</span><h1>Техника под задачу</h1><p class="lead">От компактного фургона для питомцев до санитарного модуля на восемь кабин. Выберите направление, сравните оснащение и откройте любую модель в объёме — у каждой есть 3D-витрина.</p></div><div class="page-hero__stats" aria-label="Каталог в цифрах"><div><b>05</b><span>моделей</span></div><div><b>05</b><span>по фотографиям</span></div><div><b>3D</b><span>у каждой</span></div></div></div>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="catalog-tools">
      <div class="filters" data-catalog-filters role="group" aria-label="Фильтр моделей по назначению">${FILTERS.map((f, i) => `<button class="filter-btn${i === 0 ? ' is-active' : ''}" type="button" data-filter="${f.id}" aria-pressed="${i === 0}">${esc(f.label)} <small>${f.note}</small></button>`).join('')}</div>
      <span class="catalog-count" id="catalogCount" aria-live="polite">Показаны все ${MODELS.length} моделей</span>
    </div>
    <div class="cards" id="catalogGrid">${MODELS.map((m) => modelCard(m, '../')).join('\n')}</div>
    <div class="catalog-cta"><div><span class="eyebrow">Нестандартная задача?</span><h2>Нужной конфигурации нет в каталоге?</h2><p>Опишите, что перевозите или где планируете использовать модуль. Подберём ближайшую модель и обсудим изменения: размеры, двери, вентиляцию, электрику или крепления.</p></div><div class="catalog-cta__actions"><a class="btn btn--primary" href="../#lead">Обсудить задачу <span aria-hidden="true">→</span></a><a class="btn btn--ghost" href="${CONTACTS.phoneHref}">Позвонить</a></div></div>
  </div>
</section>
`,
});
write('katalog/index.html', catalog);

/* ================================================================ карточки моделей */
const RELATED = {
  aqua08: ['psn-foldhouse', 'psn-dog', 'psn-moto'],
  'psn-dog': ['psn-moto', 'psn-flatbed', 'psn-foldhouse'],
  'psn-flatbed': ['psn-moto', 'psn-dog', 'psn-foldhouse'],
  'psn-foldhouse': ['aqua08', 'psn-dog', 'psn-moto'],
  'psn-moto': ['psn-flatbed', 'psn-dog', 'psn-foldhouse'],
};

for (const m of MODELS) {
  const prefix = '../../';
  const external = Boolean(m.external3d);
  const viewHref = external ? m.external3d : `../../3d/#${m.viewerId}`;
  const viewAttrs = external ? ' target="_blank" rel="noopener"' : '';
  const subLinks = [
    m.glb ? `<a href="../../assets/models/${m.glb}" download>Скачать GLB <span aria-hidden="true">↓</span></a>` : `<a href="${m.externalRepo}" target="_blank" rel="noopener">Исходники AQUA 08 <span aria-hidden="true">↗</span></a>`,
    `<a href="#details">Оснащение и сценарии <span aria-hidden="true">↓</span></a>`,
  ].join('');
  const related = RELATED[m.slug].map((id) => modelCard(bySlug[id], '../../')).join('\n');
  const priceLabel = m.priceFrom ? `от ${money(m.priceFrom)} ₽` : 'Цена по запросу';
  const priceMeta = m.priceFrom ? 'Цена из прайса за показанное исполнение. Актуальность, наличие и итоговую комплектацию подтверждает менеджер.' : 'Зависит от комплектации и условий поставки. Подготовим смету после уточнения задачи.';
  const vc = m.variantsCopy ?? {
    eyebrow: "Линейка для собак · цены из прайса",
    title: "Пять исполнений<br>для собак",
    aside: "Один семейный фургон — разные вместимость и шасси. В 3D показано исполнение <strong>4 отсека, одна ось</strong>; в прайсе указаны ещё четыре исполнения.",
    note: "Во всех пяти исполнениях: полная масса 745 кг, торсионная подвеска «Танко» или аналог, без тормоза-наката, сцепное устройство KNOTT или аналог под шар Ø 50 мм, сэндвич-панели 30 мм с утеплителем ППС, утеплённый пол с фанерой 9 мм снаружи, оцинкованная фурнитура. Источник — прайс из чата ПСН (позиции 19–23). Цены указаны «от» за базовое исполнение и не являются публичной офертой. <a href=\"#details\">Оснащение модели в 3D ↓</a>",
  };
  const variantRows = (v) => v.rows
    ? v.rows.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('\n          ')
    : `<div><dt>Наружные / внутренние, мм</dt><dd>${esc(v.outer)} / ${esc(v.inner)}</dd></div>
          <div><dt>Подвеска</dt><dd>${esc(v.axles)}</dd></div>
          <div><dt>Решётчатые двери внутри</dt><dd>${esc(v.grilles)}</dd></div>
          <div><dt>Вентиляционные решётки</dt><dd>${esc(v.vents)}</dd></div>
          ${v.sideDoors ? `<div><dt>Боковые двери</dt><dd>${esc(v.sideDoors)}</dd></div>` : ''}`;
  const variantsBlock = m.variants ? `
<section class="section variants" id="variants" aria-labelledby="variants-title">
  <div class="wrap">
    <div class="section-head">
      <div><span class="eyebrow">${vc.eyebrow}</span><h2 id="variants-title">${vc.title}</h2></div>
      <p class="section-head__aside">${vc.aside}</p>
    </div>
    <div class="variants-grid${m.variants.length === 2 ? ' variants-grid--two' : ''}">
      ${m.variants.map((v) => `<article class="variant${v.featured ? ' variant--featured' : ''}" data-variant="${v.key}">
        ${v.featured ? '<span class="variant__flag">Показано в 3D</span>' : ''}
        <span class="variant__kicker">${esc(v.model)}</span>
        <h3>${esc(v.title)}</h3>
        <p class="variant__article">Артикул ${esc(v.article)}</p>
        <dl class="variant__specs">
          ${variantRows(v)}
        </dl>
        <div class="variant__price"><span>Цена по прайсу</span><strong>от ${money(v.price)} ₽</strong></div>
      </article>`).join('\n      ')}
    </div>
    <p class="variants-note">${vc.note}</p>
  </div>
</section>` : '';
  const assemblyBlock = m.slug === 'psn-foldhouse' ? `
<section class="section assembly-feature" id="assembly" aria-labelledby="assembly-title">
  <div class="wrap">
    <div class="assembly-feature__head">
      <div><span class="eyebrow">Мини-видео · сборка по схеме</span><h2 id="assembly-title">От панелей<br>до дома <span>за минуты.</span></h2></div>
      <aside>Анимация показывает реальный порядок сборки изотермического модуля ПВР. Панели встают по очереди и защёлкиваются по швам — без инструмента и дополнительного крепежа.</aside>
    </div>
    <div class="assembly-feature__grid">
      <div class="assembly-video">
        <video controls muted loop playsinline preload="metadata" poster="../../assets/video/module-assembly-poster.webp" width="1280" height="720" aria-label="Мини-видео: сборка изотермического модуля ПВР 3×2×2 метра по схеме">
          <source src="../../assets/video/module-assembly.mp4" type="video/mp4">
          Ваш браузер не поддерживает встроенное видео. <a href="../../assets/video/module-assembly.mp4">Скачать ролик MP4</a>.
        </video>
        <div class="assembly-video__foot"><span>13 секунд · 1280×720 · без звука, можно смотреть по кругу</span><a href="../../assets/video/module-assembly.mp4" download>Скачать мини-видео MP4 ↓</a></div>
      </div>
      <div class="assembly-steps">
        <h3>Шесть шагов схемы</h3>
        <ol>
          <li>Разложите панели и установите пол на выровненное основание.</li>
          <li>Поднимите боковую и торцевую стену, скрепите замками-защёлками.</li>
          <li>Установите вторую боковую стену тем же способом.</li>
          <li>Поставьте вторую торцевую стену — с дверью, окном и вентиляцией.</li>
          <li>Установите панель крыши и зафиксируйте контур.</li>
          <li>По необходимости разложите на полу тёплые маты из пенополистирола.</li>
        </ol>
        <div class="assembly-steps__meta"><span>3–5 минут по схеме</span><span>4 человека</span><span>без инструмента</span></div>
      </div>
    </div>
  </div>
</section>` : '';
  const body = `
<div class="product-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Хлебные крошки"><a href="../../">Главная</a><i></i><a href="../">Каталог</a><i></i><span>${esc(m.title)}</span></nav>
    <div class="product-hero__grid">
      <div class="product-copy">
        <span class="eyebrow">${esc(m.category)} · ${esc(m.badge)}</span>
        <h1>${esc(m.title)}</h1>
        <p class="product-copy__sub">${esc(m.subtitle)}</p>
        <p class="product-copy__intro">${esc(m.intro)}</p>
        <div class="tags" aria-label="Главное о модели">${m.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="product-price"><div class="product-price__label"><small>${m.priceFrom ? 'Цена по прайсу · показанное исполнение' : 'Стоимость'}</small><span>${priceLabel}</span></div><span class="product-price__meta">${priceMeta}</span></div>
        <div class="product-actions"><a class="btn btn--primary btn--lg" href="#lead">Получить смету <span aria-hidden="true">→</span></a><a class="btn btn--ghost btn--lg" href="${viewHref}"${viewAttrs}>${external ? 'Открыть 3D-витрину' : 'Смотреть в 3D'} <span aria-hidden="true">↗</span></a></div>
        <div class="product-actions__sub">${subLinks}</div>
      </div>
      <div class="product-gallery">
        <a class="product-poster" href="${viewHref}"${viewAttrs} aria-label="${esc(m.title)} — открыть 3D">
          <img src="${prefix}assets/models/posters/${m.poster}" alt="${esc(m.title)} — 3D-постер прицепа ПСН" width="960" height="720" fetchpriority="high">
          <span class="product-poster__badge"><span aria-hidden="true">◆</span> 3D-модель</span><span class="product-poster__view">${external ? '3D-витрина AQUA 08 ↗' : 'Вращать в 3D ↗'}</span>
        </a>
        <div class="product-gallery__caption"><span>${m.id === 'aqua08' ? 'Презентационный концепт · постер из общей витрины' : 'Визуальная реконструкция · постер из 3D-витрины'}</span><span>${m.id === 'aqua08' ? 'Орбита 360° · интерактивные двери и лестницы' : 'Орбита 360° · GLB для скачивания'}</span></div>
      </div>
    </div>
  </div>
</div>

${variantsBlock}

${assemblyBlock}

<section class="section section--alt product-info" id="details" aria-labelledby="details-title">
  <div class="wrap">
    <div class="product-info__grid">
      <div>
        <span class="eyebrow">Сценарии применения</span>
        <h2 id="details-title">Кому подойдёт</h2>
        <p class="product-info__intro">Модель показывает базовый образ и компоновку. Возможность изменений и итоговый состав фиксируются после согласования задачи.</p>
        <ul class="use-list">${m.useCases.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>
      <div>
        <div class="spec-heading"><span>Что изображено в модели</span><span class="spec-heading__line" aria-hidden="true"></span></div>
        <dl class="spec-list">${m.specs.map(([k, v]) => `<div class="spec-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="disclaimer"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 10.5v6M12 7.3v.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><p><strong>Важно перед покупкой.</strong> ${esc(m.disclaimer)} Точные технические параметры, цену и срок подтверждает менеджер.</p></div>
      </div>
    </div>
  </div>
</section>

<section class="section section--tight" aria-label="Интерактивная 3D-модель">
  <div class="wrap"><div class="product-view-cta"><div class="product-view-cta__copy"><span class="eyebrow">3D-просмотр · бесплатно</span><h2>Рассмотрите модель со всех сторон</h2><p>${external ? 'В отдельной витрине AQUA 08 двери открываются, лестницы выезжают и опускаются. Можно приблизить кабины и заглянуть внутрь.' : 'Интерактивная витрина ПСН: вращайте модель мышью или пальцем, приближайте фурнитуру. Понравившийся GLB можно скачать для своего просмотра.'}</p></div><div class="product-view-cta__actions"><a class="btn btn--primary" href="${viewHref}"${viewAttrs}>${external ? 'Открыть витрину AQUA 08' : 'Открыть в 3D'} <span aria-hidden="true">↗</span></a><a class="btn btn--light" href="#lead">Получить смету <span aria-hidden="true">→</span></a></div></div></div>
</section>

<section class="section related" aria-labelledby="related-title">
  <div class="wrap">
    <div class="section-head"><div><span class="eyebrow">Ещё из коллекции</span><h2 id="related-title">Другие модели ПСН</h2></div><a class="btn btn--ghost" href="../">Весь каталог <span aria-hidden="true">→</span></a></div>
    <div class="cards">${related}</div>
    <p class="product-endnote">Характеристики и изображения на странице носят справочный характер и не являются публичной офертой. Цвета и мелкие детали 3D-модели могут отличаться от будущего исполнения.</p>
  </div>
</section>
${leadBand('../../', m.slug)}
`;
  const html = page({
    title: `${m.title} — ${m.category} | ПСН`,
    description: `${m.title}: ${m.summary} Интерактивная 3D-модель, сценарии применения и оснащение. ${m.priceFrom ? priceLabel : 'Цена по запросу'}, подбор исполнения и доставка по России.`,
    path: `katalog/${m.slug}/`,
    prefix,
    leadHref: '#lead',
    image: m.poster,
    body,
    bodyClass: 'page-product',
  });
  write(`katalog/${m.slug}/index.html`, html);
}

/* ================================================================ условия */
const TERMS = [
  {
    title: 'Как оформить заказ',
    text: 'Оставьте заявку или позвоните. Опишите задачу: что планируете перевозить или размещать, какие габариты и оснащение важны.',
    items: ['Подберём модель и предварительную конфигурацию.', 'Пришлём предложение со стоимостью, комплектацией и ориентировочным сроком.', 'После согласования заключим договор и выставим счёт.', 'Передадим прицеп на складе или организуем доставку по согласованному адресу.'],
  },
  {
    title: 'Стоимость и оплата',
    text: 'Цена зависит от модели, выбранных опций, наличия и условий поставки. Итоговая стоимость и порядок расчётов фиксируются в договоре до оплаты.',
    items: ['Для физических лиц обсуждаем наличный, безналичный или иной согласованный способ оплаты.', 'Для юридических лиц и ИП — оплата по счёту и закрывающие документы.', 'Предоплата, если она предусмотрена, и её размер указываются в договоре.', 'Нестандартная комплектация, доставка и дополнительные работы оцениваются отдельно.'],
  },
  {
    title: 'Доставка и получение',
    text: 'Самовывоз организуем по предварительной договорённости. Отправка возможна по России.',
    items: ['Способ доставки — своими силами или транспортной компанией — выбираем вместе с покупателем.', 'Стоимость и срок доставки зависят от адреса, габаритов и способа перевозки и согласуются заранее.', 'Для перегона своим ходом нужен автомобиль с исправным фаркопом, розеткой и допуском к буксировке прицепа.', 'Подготовим документы, необходимые для перевозки и постановки прицепа на учёт.'],
  },
  {
    title: 'Документы и регистрация',
    text: 'Передаём комплект документов на конкретное изделие и оборудование. Состав указывается в договоре.',
    items: ['Договор купли-продажи и платёжные документы.', 'ЭПТС и выписка для постановки на учёт — если предусмотрено конкретной поставкой.', 'Закрывающие документы для юридических лиц.', 'Паспорт изделия, инструкция и гарантийный документ на прицеп и установленное оборудование.'],
  },
  {
    title: 'Гарантия и сервис',
    text: 'Гарантийный срок, порядок обслуживания и адрес сервиса указываются в договоре и паспорте изделия.',
    items: ['Гарантийный ремонт выполняет сервис, указанный в договоре.', 'Запчасти и расходные материалы — по отдельному запросу.', 'Гарантия не распространяется на естественный износ, повреждения при эксплуатации, перегруз и самовольные изменения конструкции.'],
  },
  {
    title: 'Сроки поставки',
    text: 'Наличие и срок изготовления зависят от выбранной модели, опций и загрузки производства. Ориентир и окончательный срок согласуются до оплаты и указываются в договоре.',
    items: ['Для позиций в наличии срок рассчитывается с учётом подготовки документов и оплаты.', 'Для исполнения под заказ срок сообщается в коммерческом предложении и фиксируется в договоре.', 'Если срок меняется по нашей причине, сообщаем об этом заранее и предлагаем варианты.'],
  },
  {
    title: 'Лизинг и рассрочка',
    text: 'Для юридических лиц и индивидуальных предпринимателей возможны лизинг и рассрочка через банки-партнёры. Решение и условия зависят от банка и профиля покупателя — уточните в заявке.',
  },
  {
    title: 'Возврат и обмен',
    text: 'Возврат товара надлежащего качества и порядок замены при обнаружении недостатков определяются договором и действующим законодательством РФ. До покупки запросите у менеджера точный порядок и условия.',
  },
];

const terms = page({
  title: 'Оплата, доставка и гарантия — ПСН',
  description: 'Как купить прицеп ПСН: заявка и смета, оплата для физических и юридических лиц, самовывоз и доставка по России, документы, гарантия, сроки и возврат.',
  path: 'usloviya/',
  prefix: '../',
  active: 'terms',
  image: 'psn-flatbed.webp',
  body: `
<section class="page-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Хлебные крошки"><a href="../">Главная</a><i></i><span>Покупателю</span></nav>
    <span class="eyebrow">Покупателю · ПСН</span>
    <h1>Оплата, доставка<br>и гарантия</h1>
    <p class="lead">Условия покупки прицепов специального назначения. Итоговые параметры конкретной сделки фиксируются в договоре купли-продажи.</p>
  </div>
</section>
<section class="section">
  <div class="wrap terms-grid">
    <div class="terms">${TERMS.map((t, i) => `<section class="terms-section"><div class="terms-section__head"><span class="terms-section__no">${String(i + 1).padStart(2, '0')}</span><h2>${esc(t.title)}</h2></div><p>${esc(t.text)}</p>${t.items ? `<ul>${t.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>`).join('\n')}<p class="doc-note">Редакция от 19.12.2026. Материал носит справочный характер, не является публичной офертой и не заменяет договор. Правовые документы: <a class="link-arrow" href="../politika/">политика обработки ПДн</a> · <a class="link-arrow" href="../soglasie/">согласие на обработку ПДн</a>.</p></div>
    <aside class="terms-aside"><span class="eyebrow">Есть вопрос?</span><h2>Нужна консультация?</h2><p>Не уверены, какая модель подойдёт, или хотите изменить комплектацию? Позвоните или опишите задачу — вернёмся с предложением.</p><a class="btn btn--primary btn--wide" href="../#lead">Получить смету <span aria-hidden="true">→</span></a><div class="terms-aside__contacts"><a href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a><span>Ответим в рабочее время</span><a href="../katalog/">Перейти в каталог ↗</a></div></aside>
  </div>
</section>
`,
});
write('usloviya/index.html', terms);

/* ================================================================ правовые документы */
for (const doc of [
  { dir: 'politika', title: 'Политика обработки персональных данных — ПСН', desc: 'Политика обработки персональных данных для сайта ПСН.' },
  { dir: 'soglasie', title: 'Согласие на обработку персональных данных — ПСН', desc: 'Условия согласия на обработку персональных данных при использовании сайта ПСН.' },
]) {
  const fragment = readFileSync(join(root, 'src/legal', `${doc.dir}.html`), 'utf8');
  const html = page({
    title: doc.title,
    description: doc.desc,
    path: `${doc.dir}/`,
    prefix: '../',
    active: '',
    image: 'psn-flatbed.webp',
    leadHref: '../#lead',
    body: `<div class="legal-page"><div class="wrap"><nav class="crumbs" aria-label="Хлебные крошки"><a href="../">Главная</a><i></i><a href="../usloviya/">Покупателю</a><i></i><span>${doc.dir === 'politika' ? 'Политика ПДн' : 'Согласие ПДн'}</span></nav><div class="legal-meta"><span>ПСН · Прицепы специального назначения</span><span>Редакция для сайта ПСН</span></div><article class="legal-card legal-body">${fragment}</article></div></div>`,
  });
  write(`${doc.dir}/index.html`, html);
}

/* ================================================================ редиректы старых slug и служебные файлы */
for (const old of ['psn-tech', 'psn-van', 'psn-master', 'psn-ref']) {
  const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0; url=../"><title>Модель переехала в новый каталог ПСН</title><script>location.replace('../');</script></head><body><p>Каталог ПСН обновился. <a href="../">Открыть актуальные модели →</a></p></body></html>`;
  write(`katalog/${old}/index.html`, html);
}
// Прежняя отдельная карточка объединена с быстро-сборным модулем.
write('katalog/psn-service/index.html', `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0; url=../psn-foldhouse/"><title>Карточка переехала</title><script>location.replace('../psn-foldhouse/');</script></head><body><p>Дом для спецслужб теперь в <a href="../psn-foldhouse/">общей карточке быстро-сборного модуля →</a></p></body></html>`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${CONTACTS.site}sitemap.xml`);
const urls = [
  ['', '1.0', 'weekly'],
  ['3d/', '0.9', 'weekly'],
  ['katalog/', '0.9', 'weekly'],
  ...MODELS.map((m) => [`katalog/${m.slug}/`, '0.8', 'monthly']),
  ['usloviya/', '0.5', 'monthly'],
  ['politika/', '0.1', 'yearly'],
  ['soglasie/', '0.1', 'yearly'],
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([p, pr, f]) => `  <url><loc>${canonical(p)}</loc><changefreq>${f}</changefreq><priority>${pr}</priority></url>`).join('\n')}\n</urlset>`);

const notFound = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Страница не найдена — ПСН</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ffc400;color:#101010;font-family:"Segoe UI",Arial,sans-serif;padding:24px}main{max-width:700px;border:2px solid #101010;background:#fff;padding:clamp(25px,6vw,58px);box-shadow:10px 10px 0 #101010}h1{font-size:clamp(42px,9vw,92px);line-height:.9;margin:0 0 20px;text-transform:uppercase;letter-spacing:-.04em}p{line-height:1.65;color:#494943;margin:0 0 24px}a{display:inline-block;background:#ffc400;border:1px solid #101010;padding:14px 22px;color:#101010;font-weight:700;text-decoration:none;text-transform:uppercase;font-size:13px;letter-spacing:.06em}a+a{background:#fff;margin-left:8px}small{display:block;font-size:11px;letter-spacing:.15em;font-weight:700;margin-bottom:18px}</style></head><body><main><small>ОШИБКА 404 · ПСН</small><h1>Такой страницы нет</h1><p>Возможно, модель переехала в новый каталог или адрес набран с ошибкой. Откройте актуальную коллекцию: шесть прицепов, пять новых 3D-моделей по фотографиям и флагман AQUA 08.</p><a href="${CONTACTS.site}">На главную →</a><a href="${CONTACTS.site}katalog/">В каталог</a></main></body></html>`;
write('404.html', notFound);
console.log(`site generated: ${MODELS.length} models; css=${cssV} js=${jsV}`);
