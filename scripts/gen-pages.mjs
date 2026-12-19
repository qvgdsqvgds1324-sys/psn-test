// Генерация страниц каталога и карточек моделей из src/catalog.json.
// Запуск: node scripts/gen-pages.mjs  (npm run pages)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const data = JSON.parse(readFileSync(join(root, 'src/catalog.json'), 'utf8'));

const PHONE_HREF = 'tel:+74996382405';
const PHONE = '+7 (499) 638-24-05';

const head = ({ title, description, canonical, prefix, extra = '' }) => `<!doctype html>
<html lang="ru" data-theme="fprokat">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
  <meta name="theme-color" content="#08182b">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="${data.brandFull}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="https://qvgdsqvgds1324-sys.github.io/psn-test/assets/img/model-400.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${prefix}assets/img/logo.png">
  <link rel="preload" href="${prefix}assets/fonts/manrope-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${prefix}assets/build/app.css?v=dev">
  <script src="${prefix}assets/js/track.js" defer></script>${extra}
</head>`;

const header = (prefix, current = '') => `<header class="site-head">
  <div class="container-x flex items-center gap-4 py-3">
    <a href="${prefix}" class="flex items-center gap-2 shrink-0" aria-label="${data.brandFull} — на главную">
      <span class="brand-mark">ПСН</span>
      <span class="hidden sm:block leading-tight">
        <span class="block text-[13px] font-extrabold text-navy">Прицепы специального</span>
        <span class="block text-[13px] font-extrabold text-navy">назначения</span>
      </span>
    </a>
    <nav class="hidden xl:flex items-center gap-6 ml-2" aria-label="Основная навигация">
      <a class="nav-link" href="${prefix}katalog/"${current === 'katalog' ? ' aria-current="page"' : ''}>Каталог</a>
      <a class="nav-link" href="${prefix}3d/">3D-модели</a>
      <a class="nav-link" href="${prefix}katalog/#categories">Направления</a>
      <a class="nav-link" href="${prefix}#how">Как купить</a>
      <a class="nav-link" href="${prefix}usloviya/">Оплата и доставка</a>
      <a class="nav-link" href="${prefix}#faq">Вопросы</a>
    </nav>
    <div class="ml-auto flex items-center gap-2 sm:gap-3">
      <a class="hidden md:block text-sm font-semibold text-navy whitespace-nowrap" href="${PHONE_HREF}">${PHONE}</a>
      <a class="btn btn-primary btn-sm rounded-xl hidden sm:inline-flex" href="${prefix}#lead">Получить смету</a>
      <button id="burger" class="btn btn-ghost btn-sm xl:hidden" type="button" aria-label="Меню" aria-expanded="false" aria-controls="mobileMenu">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
    </div>
  </div>
  <div id="mobileMenu" class="mobile-menu xl:hidden border-t border-base-300 bg-white" hidden>
    <div class="container-x py-3 grid gap-1 text-sm font-semibold">
      <a class="mobile-menu-cta btn btn-primary btn-sm rounded-xl justify-center mb-2" href="${prefix}#lead">Получить смету</a>
      <a class="py-2" href="${prefix}katalog/">Каталог</a>
      <a class="py-2" href="${prefix}3d/">3D-модели по фото</a>
      <a class="py-2" href="${prefix}katalog/#categories">Направления</a>
      <a class="py-2" href="${prefix}#how">Как купить</a>
      <a class="py-2" href="${prefix}usloviya/">Оплата и доставка</a>
      <a class="py-2" href="${prefix}#faq">Вопросы</a>
      <a class="py-2 text-primary" href="${PHONE_HREF}">${PHONE}</a>
    </div>
  </div>
</header>`;

const footer = (prefix) => `<footer class="site-foot">
  <div class="container-x py-12 grid md:grid-cols-[1.2fr_0.8fr_0.8fr] gap-8">
    <div>
      <div class="flex items-center gap-2">
        <span class="brand-mark brand-mark--light">ПСН</span>
        <span class="text-[13px] font-extrabold text-white/85">Прицепы специального назначения</span>
      </div>
      <p class="text-sm mt-4 max-w-sm">Продажа прицепов специального назначения: перевозка техники, закрытые фургоны, мастерские, рефрижераторы, лодочные прицепы и проекты под задачу.</p>
    </div>
    <div class="text-sm">
      <div class="font-bold text-white mb-3">Реквизиты</div>
      <p class="text-white/50 text-xs">Реквизиты продавца уточняются</p>
      <p class="mt-2 text-white/60 text-xs">Адрес и график — в разделе контактов на главной</p>
    </div>
    <div class="text-sm">
      <div class="font-bold text-white mb-3">Контакты и документы</div>
      <p><a href="${PHONE_HREF}">${PHONE}</a></p>
      <p><a href="mailto:familycampers@ya.ru">familycampers@ya.ru</a></p>
      <p class="mt-3"><a href="${prefix}usloviya/">Оплата и доставка</a></p>
      <p><a href="${prefix}3d/">3D-модели прицепов</a></p>
      <p><a href="${prefix}politika/" target="_blank" rel="noopener">Политика обработки персональных данных</a></p>
      <p><a href="${prefix}soglasie/" target="_blank" rel="noopener">Согласие на обработку персональных данных</a></p>
    </div>
  </div>
  <div class="border-t border-white/10">
    <div class="container-x py-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between text-xs text-white/50">
      <p>© <span data-year>2026</span> ${data.brandFull}. Все права защищены.</p>
      <p>Информация на сайте не является публичной офертой.</p>
    </div>
  </div>
</footer>`;

/* ---------------- карточка модели ---------------- */
const modelPage = (m) => {
  const prefix = '../../';
  const canonical = `https://qvgdsqvgds1324-sys.github.io/psn-test/katalog/${m.slug}/`;
  const specs = m.specs.map(([k, v]) => `<li><span class="text-muted">${k}:</span> <strong>${v}</strong></li>`).join('\n          ');
  const included = m.included.map((x) => `<li class="flex gap-3"><span class="tick">✓</span><span>${x}</span></li>`).join('\n          ');
  const useCases = m.useCases.map((x) => `<li>${x}</li>`).join('\n          ');
  const thumbs = m.gallery.map((src, i) => `<img src="${prefix}${src}" alt="${m.name} — фото ${i + 1}" width="1600" height="1000" loading="lazy">`).join('\n        ');

  return `${head({
    title: `${m.name} — ${m.categoryName} — ${data.brandFull}`,
    description: `${m.name}: ${m.short} Характеристики, комплектация, цена по запросу. Продажа и доставка.`,
    canonical,
    prefix,
  })}
<body>
${header(prefix, 'katalog')}

<main>
  <section class="section bg-sand">
    <div class="container-x">
      <nav class="text-sm text-muted mb-6" aria-label="Хлебные крошки">
        <a class="link link-hover" href="${prefix}">Главная</a> /
        <a class="link link-hover" href="../">Каталог</a> /
        <span class="text-navy font-semibold">${m.name}</span>
      </nav>

      <div class="grid lg:grid-cols-[1.05fr_0.95fr] gap-8 lg:gap-12 items-start">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-outline">${m.categoryName}</span>
            <span class="status-pill ${m.badge === 'В наличии' ? 'status-free' : 'status-busy'}">${m.badge}</span>
          </div>
          <h1 class="h1-fluid font-extrabold mt-4">${m.name}</h1>
          <p class="text-muted mt-4">${m.lead}</p>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <span class="model-price">${m.price}</span>
            <span class="text-xs text-muted">смета — в течение рабочего дня</span>
          </div>

          <div class="mt-6 flex flex-wrap gap-3">
            <a class="btn btn-primary rounded-xl" href="${prefix}?model=${m.id}#lead">Получить смету</a>
            <a class="btn btn-outline rounded-xl" href="${PHONE_HREF}">Позвонить</a>
            <a class="btn btn-ghost rounded-xl" href="../">Все модели</a>
          </div>
        </div>

        <div>
          <img class="detail-photo" src="${prefix}${m.photo}" alt="${m.name} — общий вид" width="1600" height="1000" fetchpriority="high">
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container-x grid lg:grid-cols-2 gap-8 lg:gap-12">
      <div>
        <h2 class="section-title">Характеристики</h2>
        <p class="text-sm text-muted mt-2">Типовые параметры модели. Финальную конфигурацию согласовываем при заказе.</p>
        <ul class="spec-list mt-5 text-sm">
          ${specs}
        </ul>
      </div>
      <div>
        <h2 class="section-title">Что входит</h2>
        <ul class="mt-5 space-y-3 text-sm">
          ${included}
        </ul>
        <h2 class="section-title mt-8">Для чего берут</h2>
        <ul class="mt-4 space-y-2 text-sm text-muted">
          ${useCases}
        </ul>
      </div>
    </div>
  </section>

  <section class="section bg-sand">
    <div class="container-x">
      <h2 class="section-title">Фотографии</h2>
      <p class="text-sm text-muted mt-2">Сейчас стоят типовые фото прицепов. Реальные фото из цеха подставлю после загрузки.</p>
      <div class="thumb-grid mt-6">
        ${thumbs}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container-x">
      <div class="lead-card max-w-3xl">
        <h2 class="text-2xl font-extrabold">Собрать смету на ${m.name}</h2>
        <p class="text-sm text-muted mt-2">Уточним задачу — что перевозите, габариты, требования к полу, дверям и электрике — и пришлём смету с ценой и сроком поставки.</p>
        <div class="mt-5 flex flex-wrap gap-3">
          <a class="btn btn-primary rounded-xl" href="${prefix}?model=${m.id}#lead">Получить смету</a>
          <a class="btn btn-outline rounded-xl" href="${PHONE_HREF}">${PHONE}</a>
        </div>
      </div>
    </div>
  </section>
</main>

${footer(prefix)}

<script type="module" src="${prefix}assets/build/app.js?v=dev"></script>
</body>
</html>
`;
};

/* ---------------- каталог ---------------- */
const card = (m) => `<article class="model-card reveal">
          <div class="model-photo-wrap">
            <img class="model-photo" src="../${m.photo}" alt="${m.name} — ${m.categoryName}" width="1600" height="1000" loading="lazy">
            <span class="model-badge">${m.badge}</span>
          </div>
          <div class="p-5 flex flex-col grow">
            <div class="flex items-baseline justify-between gap-3">
              <h2 class="text-lg font-extrabold">${m.name}</h2>
              <span class="text-xs font-semibold text-muted whitespace-nowrap">${m.categoryName}</span>
            </div>
            <p class="text-sm text-muted mt-2">${m.short}</p>
            <div class="mt-auto pt-5 border-t border-base-300 flex flex-wrap items-center justify-between gap-3">
              <span class="text-sm font-extrabold text-navy">${m.price}</span>
              <a class="btn btn-primary btn-sm rounded-xl" href="${m.slug}/">Подробнее</a>
            </div>
          </div>
        </article>`;

const catalogPage = () => {
  const prefix = '../';
  const canonical = 'https://qvgdsqvgds1324-sys.github.io/psn-test/katalog/';
  const chips = data.categories.map((c) => `<li class="category-chip"><strong>${c.name}</strong><span>${c.note}</span></li>`).join('\n        ');
  const cards = data.models.map(card).join('\n        ');

  return `${head({
    title: `Каталог прицепов специального назначения — ${data.brandFull}`,
    description: 'Прицепы для перевозки техники, закрытые фургоны, мастерские, рефрижераторы. Цена по запросу, смета в течение рабочего дня.',
    canonical,
    prefix,
  })}
<body>
${header(prefix, 'katalog')}

<main>
  <section class="section bg-sand">
    <div class="container-x">
      <nav class="text-sm text-muted mb-6" aria-label="Хлебные крошки">
        <a class="link link-hover" href="${prefix}">Главная</a> /
        <span class="text-navy font-semibold">Каталог</span>
      </nav>
      <div class="max-w-3xl">
        <span class="eyebrow">Каталог</span>
        <h1 class="h1-fluid font-extrabold mt-3">Прицепы под задачу</h1>
        <p class="text-muted mt-4">Готовые направления и модели, которые собираем под вашу задачу. Если нужной конфигурации нет — подберём или соберём по параметрам.</p>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container-x">
      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
        ${cards}
      </div>
      <p class="legal-note mt-5">Цены и комплектации указаны справочно и не являются публичной офертой. Точная стоимость — после согласования конфигурации.</p>
    </div>
  </section>

  <section id="categories" class="section bg-sand">
    <div class="container-x">
      <h2 class="section-title">Направления</h2>
      <p class="text-muted mt-3 max-w-2xl">Что возим — от квадроцикла до мобильной мастерской. Под каждое направление подберём модель и оснащение.</p>
      <ul class="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${chips}
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="container-x">
      <div class="lead-card max-w-3xl">
        <h2 class="text-2xl font-extrabold">Нет нужной конфигурации?</h2>
        <p class="text-sm text-muted mt-2">Опишите задачу: что перевозите, габариты, нужен ли пол из алюминия, аппарель, электрика или отопление. Подберём модель или соберём под параметры.</p>
        <div class="mt-5 flex flex-wrap gap-3">
          <a class="btn btn-primary rounded-xl" href="${prefix}#lead">Получить смету</a>
          <a class="btn btn-outline rounded-xl" href="${PHONE_HREF}">${PHONE}</a>
        </div>
      </div>
    </div>
  </section>
</main>

${footer(prefix)}

<script type="module" src="${prefix}assets/build/app.js?v=dev"></script>
</body>
</html>
`;
};

/* ---------------- запись ---------------- */
mkdirSync(join(root, 'katalog'), { recursive: true });
writeFileSync(join(root, 'katalog/index.html'), catalogPage(), 'utf8');
console.log('written katalog/index.html');

for (const m of data.models) {
  const dir = join(root, 'katalog', m.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), modelPage(m), 'utf8');
  console.log(`written katalog/${m.slug}/index.html`);
}
console.log(`models: ${data.models.length}`);
