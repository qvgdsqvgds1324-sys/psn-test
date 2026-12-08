// Генератор пяти дизайн-вариантов: один контент, пять визуальных систем.
// Запуск: node scripts/gen-variants.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = join(root, 'variants');
mkdirSync(outDir, { recursive: true });

const MODELS = [
  { name: 'ПСН-Тех 3500', cat: 'Перевозка техники', note: 'Рифлёный пол, аппарель, крепления', photo: '../assets/img/model-300.webp', badge: 'В наличии' },
  { name: 'ПСН-Фургон 4000', cat: 'Закрытые фургоны', note: 'Усиленный пол, двери под замок', photo: '../assets/img/model-400.webp', badge: 'Под заказ' },
  { name: 'ПСН-Мастер 4500', cat: 'Мастерские', note: 'Верстак, 220 В, отопление', photo: '../assets/img/model-500.webp', badge: 'Под заказ' },
  { name: 'ПСН-Реф 3000', cat: 'Рефрижераторы', note: 'Изотермический корпус 40–50 мм', photo: '../assets/img/model-500.webp', badge: 'Под заказ' },
];

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{font-family:var(--font-body);color:var(--ink);background:var(--bg);line-height:1.55;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
.wrap{width:100%;max-width:1320px;margin:0 auto;padding:0 clamp(16px,3vw,40px)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:var(--btn-radius);
  padding:14px 26px;font-weight:var(--btn-weight);font-size:15px;letter-spacing:var(--btn-track);border:1px solid transparent;cursor:pointer}
.btn--primary{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.btn--ghost{background:transparent;color:var(--ghost-ink);border-color:var(--ghost-border)}
.eyebrow{font-size:11px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:var(--accent);font-family:var(--font-body)}
h1{font-family:var(--font-display);font-weight:var(--h1-weight);font-size:clamp(34px,4.6vw,var(--h1-size));
  line-height:var(--h1-lh);letter-spacing:var(--h1-track);text-transform:var(--h1-case);color:var(--h1-color)}
h2{font-family:var(--font-display);font-weight:var(--h2-weight);font-size:clamp(24px,2.6vw,var(--h2-size));
  line-height:1.12;letter-spacing:var(--h1-track);text-transform:var(--h2-case);color:var(--h1-color)}
.lead{color:var(--muted);font-size:17px;max-width:52ch}

/* header */
.hdr{border-bottom:1px solid var(--line);background:var(--hdr-bg);color:var(--hdr-ink);position:relative;z-index:5}
.hdr__in{display:flex;align-items:center;gap:28px;min-height:var(--hdr-h)}
.hdr nav{display:none;gap:24px;font-size:14px;font-weight:600;letter-spacing:var(--nav-track);text-transform:var(--nav-case)}
@media(min-width:1024px){.hdr nav{display:flex}}
.hdr nav a{opacity:.85;white-space:nowrap}
.hdr nav a:hover{opacity:1;color:var(--accent)}
.logo{display:flex;align-items:center;gap:10px;font-weight:800}
.logo__mark{display:grid;place-items:center;width:40px;height:40px;border-radius:var(--mark-radius);
  background:var(--mark-bg);color:var(--mark-ink);font-size:13px;letter-spacing:.04em;font-family:var(--font-display);text-transform:uppercase}
.logo__name{font-size:13px;line-height:1.15;font-weight:800;letter-spacing:var(--nav-track);text-transform:var(--nav-case);white-space:nowrap;flex:0 0 auto}
.hdr__right{margin-left:auto;display:flex;align-items:center;gap:16px}
.hdr__phone{font-size:14px;font-weight:700;white-space:nowrap}
/* мобильная шапка */
.burger{display:none;position:relative}
.burger>summary{list-style:none;cursor:pointer;width:40px;height:40px;border:1px solid var(--line);border-radius:var(--btn-radius);display:grid;place-items:center}
.burger>summary::-webkit-details-marker{display:none}
.burger__icon{display:block;width:16px;height:2px;background:currentColor;position:relative}
.burger__icon::before,.burger__icon::after{content:"";position:absolute;left:0;width:16px;height:2px;background:currentColor}
.burger__icon::before{top:-5px}
.burger__icon::after{top:5px}
.burger__panel{position:absolute;right:0;top:calc(100% + 10px);background:var(--hdr-bg);border:1px solid var(--line);
  border-radius:var(--card-radius);padding:14px;display:grid;gap:10px;min-width:min(76vw,250px);z-index:30;
  box-shadow:0 18px 50px rgba(0,0,0,.18);font-size:14px;font-weight:600;color:var(--hdr-ink)}
.burger__panel a{white-space:nowrap}
.burger__panel .btn{width:100%}
@media(max-width:1023px){.burger{display:block}.hdr nav{display:none}}
@media(max-width:900px){.hdr__phone{display:none}}
@media(max-width:560px){.hdr__cta{display:none}}
@media(max-width:430px){.logo__name{display:none}}


/* hero */
.hero{position:relative;overflow:hidden;background:var(--hero-bg);color:var(--hero-ink)}
.hero__content{position:relative;z-index:2;padding:clamp(48px,7vw,110px) 0}
.hero__cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.hero__facts{display:grid;grid-template-columns:repeat(2,1fr);gap:1px;background:var(--line);border-top:1px solid var(--line)}
@media(min-width:720px){.hero__facts{grid-template-columns:repeat(4,1fr)}}
.fact{background:var(--fact-bg);padding:18px 20px}
.fact b{display:block;font-family:var(--font-display);font-size:22px;font-weight:var(--h2-weight);letter-spacing:var(--h1-track);text-transform:var(--h2-case)}
.fact span{font-size:12px;color:var(--muted)}

/* section */
.sec{padding:clamp(48px,6vw,96px) 0}
.sec--alt{background:var(--alt-bg)}
.sec__head{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:16px;margin-bottom:32px}

/* cards */
.grid{display:grid;gap:var(--card-gap);grid-template-columns:1fr}
@media(min-width:640px){.grid{grid-template-columns:repeat(2,1fr)}}
@media(min-width:1024px){.grid{grid-template-columns:repeat(4,1fr)}}
.card{background:var(--card-bg);border:1px solid var(--card-border);border-radius:var(--card-radius);overflow:hidden;
  display:flex;flex-direction:column;transition:var(--card-transition)}
.card:hover{transform:var(--card-hover)}
.card__img{position:relative;background:var(--img-bg);overflow:hidden}
.card__img img{width:100%;aspect-ratio:16/10;object-fit:cover;mix-blend-mode:var(--img-blend)}
.card__badge{position:absolute;top:12px;left:12px;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;
  padding:5px 9px;border-radius:var(--badge-radius);background:var(--badge-bg);color:var(--badge-ink)}
.card__body{padding:18px 18px 20px;display:flex;flex-direction:column;gap:6px;flex:1}
.card__cat{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);font-weight:700}
.card__name{font-family:var(--font-display);font-size:19px;font-weight:var(--h2-weight);letter-spacing:var(--h1-track);text-transform:var(--h2-case)}
.card__note{font-size:13px;color:var(--muted);flex:1}
.card__foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}
.card__price{font-size:13px;font-weight:700;color:var(--price-ink)}

/* steps */
.steps{display:grid;gap:var(--card-gap);grid-template-columns:1fr}
@media(min-width:760px){.steps{grid-template-columns:repeat(3,1fr)}}
.step{padding:22px;border:1px solid var(--card-border);border-radius:var(--card-radius);background:var(--card-bg)}
.step b{display:block;font-family:var(--font-display);font-size:13px;letter-spacing:.16em;color:var(--accent);margin-bottom:10px}

/* footer */
.ftr{background:var(--ftr-bg);color:var(--ftr-ink);padding:36px 0;border-top:1px solid var(--line)}
.ftr__in{display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between;font-size:13px;opacity:.85}

/* мобильные уточнения — обязательно в конце, иначе базовые правила перебивают */
@media(max-width:560px){
  .hero__cta{flex-direction:column;align-items:stretch;gap:10px}
  .hero__cta .btn{width:100%}
  .hero__cta>span{text-align:center}
  .sec__head{flex-direction:column;align-items:stretch;gap:14px}
  .sec__head .btn{width:100%}
}
`;

const THEMES = {
  v1: {
    title: 'Вариант 1 — «Американский индастриал»',
    heroStyle: 'overlay',
    css: `
:root{
  --font-body:"Manrope",system-ui,sans-serif;
  --font-display:"Oswald","Manrope",system-ui,sans-serif;
  --bg:#0B0B0C; --ink:#F2F2F0; --muted:#A9A9A4; --line:#26262A;
  --accent:#FFC400; --accent-ink:#101010;
  --ghost-ink:#F2F2F0; --ghost-border:#4A4A4E;
  --hdr-bg:#0B0B0C; --hdr-ink:#EDEDEA;
  --mark-bg:#FFC400; --mark-ink:#101010; --mark-radius:3px;
  --hero-bg:#0B0B0C; --hero-ink:#F5F5F2; --fact-bg:#141416;
  --card-bg:#141416; --card-border:#2A2A2E; --card-radius:3px; --card-gap:16px;
  --card-transition:border-color .2s ease, transform .2s ease; --card-hover:translateY(-2px);
  --img-bg:#1B1B1E; --img-blend:normal;
  --badge-bg:#FFC400; --badge-ink:#101010; --badge-radius:2px;
  --price-ink:#FFC400;
  --alt-bg:#0F0F11; --ftr-bg:#08080A; --ftr-ink:#CFCFC9;
  --btn-radius:3px; --btn-weight:700; --btn-track:.06em;
  --h1-size:78px; --h1-lh:.98; --h1-track:-.01em; --h1-case:uppercase; --h1-color:#F5F5F2; --h1-weight:600;
  --h2-size:40px; --h2-weight:500; --h2-case:uppercase;
  --nav-case:uppercase; --nav-track:.08em; --hdr-h:76px;
}
`,
    heroMarkup: (m) => `
<section class="hero hero--overlay">
  <div class="hero__bg"><img src="../assets/img/model-400.webp" alt="Прицеп специального назначения"></div>
  <div class="hero__scrim"></div>
  <div class="wrap hero__content">
    <span class="eyebrow">Дилер · Прицепы специального назначения</span>
    <h1>Прицеп, который<br>не подведёт</h1>
    <p class="lead">Перевозка техники, фургоны, мастерские, рефрижераторы. Подбираем под задачу, считаем смету за день, доставляем по РФ.</p>
    <div class="hero__cta">
      <a class="btn btn--primary" href="#">Подобрать прицеп →</a>
      <a class="btn btn--ghost" href="#">Каталог</a>
    </div>
  </div>
</section>
<div class="wrap" style="padding:0"><div class="hero__facts">
  <div class="fact"><b>6</b><span>направлений</span></div>
  <div class="fact"><b>1 день</b><span>смета</span></div>
  <div class="fact"><b>24 мес</b><span>гарантия по договору</span></div>
  <div class="fact"><b>по РФ</b><span>доставка</span></div>
</div></div>`,
    extraCss: `
.hero--overlay{min-height:min(78vh,720px);display:flex;flex-direction:column;justify-content:flex-end}
.logo__name{font-size:10px;letter-spacing:.06em}
.hdr nav{gap:18px;font-size:12.5px}
.hdr__in{gap:20px}
.hero__bg{position:absolute;inset:0;z-index:0}
.hero__bg img{width:100%;height:100%;object-fit:cover;filter:grayscale(15%) contrast(1.05)}
.hero__scrim{position:absolute;inset:0;z-index:1;background:linear-gradient(100deg,rgba(8,8,10,.96) 0%,rgba(8,8,10,.82) 42%,rgba(8,8,10,.25) 100%)}
.hero--overlay .hero__content{padding-top:clamp(90px,16vh,220px)}
`,
  },

  /* светлая версия варианта 1 — та же типографика, белый фон */
  v1l: {
    title: 'Вариант 1L — «Американский индастриал, светлый»',
    heroStyle: 'frame',
    css: `
:root{
  --font-body:"Manrope",system-ui,sans-serif;
  --font-display:"Oswald","Manrope",system-ui,sans-serif;
  --bg:#FFFFFF; --ink:#101010; --muted:#61615E; --line:#101010;
  --accent:#FFC400; --accent-ink:#101010;
  --ghost-ink:#101010; --ghost-border:#101010;
  --hdr-bg:#FFFFFF; --hdr-ink:#101010;
  --mark-bg:#FFC400; --mark-ink:#101010; --mark-radius:2px;
  --hero-bg:#FFFFFF; --hero-ink:#101010; --fact-bg:#FFFFFF;
  --card-bg:#FFFFFF; --card-border:#DCDCD8; --card-radius:2px; --card-gap:16px;
  --card-transition:border-color .2s ease, transform .2s ease; --card-hover:translateY(-2px);
  --img-bg:#F4F4F2; --img-blend:normal;
  --badge-bg:#FFC400; --badge-ink:#101010; --badge-radius:2px;
  --price-ink:#101010;
  --alt-bg:#F6F6F3; --ftr-bg:#101010; --ftr-ink:#EFEFEA;
  --btn-radius:2px; --btn-weight:700; --btn-track:.06em;
  --h1-size:78px; --h1-lh:.98; --h1-track:-.01em; --h1-case:uppercase; --h1-color:#101010; --h1-weight:600;
  --h2-size:40px; --h2-weight:500; --h2-case:uppercase;
  --nav-case:uppercase; --nav-track:.08em; --hdr-h:76px;
}
`,
    heroMarkup: () => `
<section class="hero hero--frame">
  <div class="wrap hero__grid">
    <div class="hero__text">
      <span class="eyebrow">Дилер · Прицепы специального назначения</span>
      <h1>Прицеп, который<br>не подведёт</h1>
      <p class="lead">Перевозка техники, фургоны, мастерские, рефрижераторы. Подбираем под задачу, считаем смету за день, доставляем по РФ.</p>
      <div class="hero__cta">
        <a class="btn btn--primary" href="#">Подобрать прицеп →</a>
        <a class="btn btn--ghost" href="#">Каталог</a>
      </div>
    </div>
    <div class="hero__pic"><img src="../assets/img/model-400.webp" alt="Прицеп специального назначения"></div>
  </div>
</section>
<div class="wrap"><div class="hero__facts">
  <div class="fact"><b>6</b><span>направлений</span></div>
  <div class="fact"><b>1 день</b><span>смета</span></div>
  <div class="fact"><b>24 мес</b><span>гарантия по договору</span></div>
  <div class="fact"><b>по РФ</b><span>доставка</span></div>
</div></div>`,
    extraCss: `
.hdr{border-bottom-width:2px}
.logo__name{font-size:10px;letter-spacing:.06em}
.hdr nav{gap:18px;font-size:12.5px}
.hdr__in{gap:20px}
.btn--primary:hover{background:#E6B000;border-color:#E6B000}
.hero--frame{padding:clamp(36px,4.5vw,64px) 0 0;background:#fff}
.hero__grid{display:grid;gap:32px;align-items:center}
@media(min-width:960px){.hero__grid{grid-template-columns:1.02fr .98fr;gap:48px}}
.hero--frame h1{margin-top:14px}
.hero--frame .lead{margin-top:16px}
.hero__pic{border:2px solid #101010;background:#F4F4F2;line-height:0}
.hero__pic img{width:100%;aspect-ratio:4/3;object-fit:cover}
.hero__facts{margin-top:clamp(28px,3.5vw,48px);border-top:2px solid #101010;border-bottom:2px solid #101010;background:#fff}
.hero__facts .fact{border-right:1px solid #E2E2DE}
.hero__facts .fact:last-child{border-right:0}
.fact{background:#fff}
.fact b{color:#101010}
.card{border-width:1px}
.card:hover{border-color:#101010;box-shadow:6px 6px 0 #FFC400}
.sec--alt{background:#F6F6F3;border-block:1px solid #E2E2DE}
.step{border:1px solid #DCDCD8;border-top:3px solid #FFC400}
.eyebrow{color:#101010;background:#FFC400;padding:4px 8px;letter-spacing:.12em}
/* жёлтый текст на белом не проходит по контрасту — оставляем жёлтый только как заливку */
.card__cat{color:#101010;font-weight:800}
.step b{color:#101010}
.hdr nav a:hover{color:#101010;text-decoration:underline;text-underline-offset:4px}
.ftr{border-top:0}
`,
  },

  v2: {
    title: 'Вариант 2 — «Европейский инженерный»',
    heroStyle: 'split',
    css: `
:root{
  --font-body:"Manrope",system-ui,sans-serif;
  --font-display:"Manrope",system-ui,sans-serif;
  --bg:#FFFFFF; --ink:#12161A; --muted:#6B7280; --line:#E4E7E9;
  --accent:#C1121F; --accent-ink:#FFFFFF;
  --ghost-ink:#12161A; --ghost-border:#C9CFD3;
  --hdr-bg:#FFFFFF; --hdr-ink:#12161A;
  --mark-bg:#C1121F; --mark-ink:#FFFFFF; --mark-radius:2px;
  --hero-bg:#F4F5F3; --hero-ink:#12161A; --fact-bg:#FFFFFF;
  --card-bg:#FFFFFF; --card-border:#E4E7E9; --card-radius:2px; --card-gap:20px;
  --card-transition:border-color .2s ease; --card-hover:none;
  --img-bg:#F7F8F7; --img-blend:normal;
  --badge-bg:#12161A; --badge-ink:#FFFFFF; --badge-radius:2px;
  --price-ink:#12161A;
  --alt-bg:#F7F8F7; --ftr-bg:#12161A; --ftr-ink:#DDD;
  --btn-radius:2px; --btn-weight:700; --btn-track:.02em;
  --h1-size:60px; --h1-lh:1.04; --h1-track:-.025em; --h1-case:none; --h1-color:#12161A; --h1-weight:800;
  --h2-size:34px; --h2-weight:800; --h2-case:none;
  --nav-case:none; --nav-track:0; --hdr-h:84px;
}
`,
    heroMarkup: () => `
<section class="hero hero--split">
  <div class="wrap hero__grid">
    <div class="hero__text">
      <span class="eyebrow">Дилер прицепов специального назначения</span>
      <h1>Прицеп под задачу:<br>от техники до мастерской</h1>
      <p class="lead">Шесть направлений, точные характеристики, прозрачная смета. Помогаем выбрать конфигурацию и оформить документы.</p>
      <div class="hero__cta">
        <a class="btn btn--primary" href="#">Получить смету</a>
        <a class="btn btn--ghost" href="#">Смотреть модели</a>
      </div>
      <div class="hero__meta">
        <span>Гарантия по договору</span><span>·</span><span>Доставка по РФ</span><span>·</span><span>Документы для ГИБДД</span>
      </div>
    </div>
    <div class="hero__pic"><img src="../assets/img/model-400.webp" alt="Закрытый прицеп-фургон"></div>
  </div>
</section>
<div class="wrap"><div class="hero__facts">
  <div class="fact"><b>6</b><span>направлений</span></div>
  <div class="fact"><b>1 день</b><span>на смету</span></div>
  <div class="fact"><b>3–7 дней</b><span>поставка со склада</span></div>
  <div class="fact"><b>по РФ</b><span>доставка</span></div>
</div></div>`,
    extraCss: `
.hero--split{background:var(--hero-bg);padding:clamp(40px,5vw,72px) 0 0}
.hero__grid{display:grid;gap:40px;align-items:center}
@media(min-width:960px){.hero__grid{grid-template-columns:1.02fr 1fr;gap:56px}}
.hero__pic{background:#fff;border:1px solid var(--line);padding:10px}
.hero__pic img{width:100%;aspect-ratio:4/3;object-fit:cover}
.hero__meta{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px;font-size:13px;color:var(--muted)}
.hero__facts{margin-top:clamp(32px,4vw,56px);border:1px solid var(--line);border-bottom:0;background:var(--line);gap:1px;display:grid}
`,
  },

  v3: {
    title: 'Вариант 3 — «Британский heritage»',
    heroStyle: 'center',
    css: `
:root{
  --font-body:"Manrope",system-ui,sans-serif;
  --font-display:"Playfair Display",Georgia,serif;
  --bg:#F3EFE6; --ink:#1E2A24; --muted:#6E7568; --line:#DCD5C4;
  --accent:#0E3B2E; --accent-ink:#F3EFE6;
  --ghost-ink:#1E2A24; --ghost-border:#B9B39F;
  --hdr-bg:#F3EFE6; --hdr-ink:#1E2A24;
  --mark-bg:#0E3B2E; --mark-ink:#F3EFE6; --mark-radius:999px;
  --hero-bg:#F3EFE6; --hero-ink:#1E2A24; --fact-bg:#F3EFE6;
  --card-bg:#FAF7F0; --card-border:#DCD5C4; --card-radius:8px; --card-gap:22px;
  --card-transition:box-shadow .25s ease; --card-hover:translateY(-2px);
  --img-bg:#EDE8DB; --img-blend:normal;
  --badge-bg:#0E3B2E; --badge-ink:#F3EFE6; --badge-radius:999px;
  --price-ink:#0E3B2E;
  --alt-bg:#EDE8DB; --ftr-bg:#0E3B2E; --ftr-ink:#E8E3D6;
  --btn-radius:999px; --btn-weight:600; --btn-track:.02em;
  --h1-size:64px; --h1-lh:1.04; --h1-track:-.01em; --h1-case:none; --h1-color:#1E2A24; --h1-weight:700;
  --h2-size:38px; --h2-weight:700; --h2-case:none;
  --nav-case:none; --nav-track:0; --hdr-h:88px;
}
`,
    heroMarkup: () => `
<section class="hero hero--center">
  <div class="hero__frame"><img src="../assets/img/model-400.webp" alt="Прицеп-фургон"></div>
  <div class="wrap hero__content">
    <span class="eyebrow">Семейное дело с 2014 года</span>
    <h1>Прицепы, которым<br>доверяют маршрут</h1>
    <p class="lead" style="margin:0 auto">Подбираем прицепы специального назначения под ваш промысел и маршрут: от перевозки техники до выездной мастерской.</p>
    <div class="hero__cta" style="justify-content:center">
      <a class="btn btn--primary" href="#">Подобрать прицеп</a>
      <a class="btn btn--ghost" href="#">Наш каталог</a>
    </div>
  </div>
</section>
<div class="wrap"><div class="hero__facts hero__facts--cream">
  <div class="fact"><b>12 лет</b><span>на рынке</span></div>
  <div class="fact"><b>6</b><span>направлений</span></div>
  <div class="fact"><b>Лично</b><span>проверяем каждый прицеп</span></div>
  <div class="fact"><b>по РФ</b><span>доставка</span></div>
</div></div>`,
    extraCss: `
.hero--center{text-align:center;padding-top:clamp(24px,3vw,44px)}
.hero__frame{max-width:1320px;margin:0 auto;padding:0 clamp(16px,3vw,40px)}
.hero__frame img{width:100%;height:clamp(240px,38vw,440px);object-fit:cover;border-radius:10px}
.hero--center .hero__content{padding-top:clamp(28px,3.5vw,44px)}
.hero--center .eyebrow{margin-bottom:14px}
.hero--center .lead{margin-top:16px}
.hero--center h1{margin:0 auto;max-width:20ch}
.hero__facts--cream{border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
`,
  },

  v4: {
    title: 'Вариант 4 — «Скандинавский минимализм»',
    heroStyle: 'stack',
    css: `
:root{
  --font-body:"Manrope",system-ui,sans-serif;
  --font-display:"Manrope",system-ui,sans-serif;
  --bg:#FFFFFF; --ink:#111214; --muted:#7A7F85; --line:#ECEDEE;
  --accent:#111214; --accent-ink:#FFFFFF;
  --ghost-ink:#111214; --ghost-border:#DFE2E4;
  --hdr-bg:#FFFFFF; --hdr-ink:#111214;
  --mark-bg:#111214; --mark-ink:#FFFFFF; --mark-radius:12px;
  --hero-bg:#FFFFFF; --hero-ink:#111214; --fact-bg:#FFFFFF;
  --card-bg:#FFFFFF; --card-border:#ECEDEE; --card-radius:18px; --card-gap:24px;
  --card-transition:transform .3s ease; --card-hover:translateY(-3px);
  --img-bg:#F4F5F5; --img-blend:normal;
  --badge-bg:#111214; --badge-ink:#FFFFFF; --badge-radius:999px;
  --price-ink:#111214;
  --alt-bg:#FAFAFA; --ftr-bg:#111214; --ftr-ink:#D9DADC;
  --btn-radius:999px; --btn-weight:700; --btn-track:0;
  --h1-size:76px; --h1-lh:1.02; --h1-track:-.035em; --h1-case:none; --h1-color:#111214; --h1-weight:800;
  --h2-size:44px; --h2-weight:800; --h2-case:none;
  --nav-case:none; --nav-track:0; --hdr-h:80px;
}
`,
    heroMarkup: () => `
<section class="hero hero--stack">
  <div class="wrap">
    <div class="hero__top">
      <span class="eyebrow">Прицепы специального назначения</span>
      <h1>Только то,<br>что действительно нужно</h1>
      <p class="lead">Шесть направлений без витринного шума. Считаем смету за день и не продаём лишних опций.</p>
      <div class="hero__cta">
        <a class="btn btn--primary" href="#">Смотреть каталог</a>
        <a class="btn btn--ghost" href="#">Задать вопрос</a>
      </div>
    </div>
    <div class="hero__band"><img src="../assets/img/model-400.webp" alt="Прицеп-фургон"></div>
  </div>
</section>
<div class="wrap"><div class="hero__facts">
  <div class="fact"><b>6</b><span>направлений</span></div>
  <div class="fact"><b>1 день</b><span>на смету</span></div>
  <div class="fact"><b>0 ₽</b><span>за подбор</span></div>
  <div class="fact"><b>по РФ</b><span>доставка</span></div>
</div></div>`,
    extraCss: `
.hero--stack{padding:clamp(44px,6vw,90px) 0 0}
.hero__top{max-width:760px}
.hero__band{margin-top:clamp(36px,5vw,64px);border-radius:22px;overflow:hidden}
.hero__band img{width:100%;height:clamp(240px,36vw,460px);object-fit:cover}
.hero__facts{margin-top:clamp(36px,5vw,64px);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.fact b{font-size:30px}
`,
  },

  v5: {
    title: 'Вариант 5 — «Конфигуратор»',
    heroStyle: 'config',
    css: `
:root{
  --font-body:"Manrope",system-ui,sans-serif;
  --font-display:"Manrope",system-ui,sans-serif;
  --bg:#FFFFFF; --ink:#161A33; --muted:#6C7289; --line:#E8E9F2;
  --accent:#4F46E5; --accent-ink:#FFFFFF;
  --ghost-ink:#4F46E5; --ghost-border:#D6D3FB;
  --hdr-bg:rgba(255,255,255,.86); --hdr-ink:#161A33;
  --mark-bg:linear-gradient(135deg,#4F46E5,#9333EA); --mark-ink:#FFFFFF; --mark-radius:12px;
  --hero-bg:#FFFFFF; --hero-ink:#161A33; --fact-bg:#FFFFFF;
  --card-bg:#FFFFFF; --card-border:#EDEDF6; --card-radius:20px; --card-gap:22px;
  --card-transition:transform .25s ease, box-shadow .25s ease; --card-hover:translateY(-4px);
  --img-bg:#F5F5FB; --img-blend:normal;
  --badge-bg:#EEF0FF; --badge-ink:#4F46E5; --badge-radius:999px;
  --price-ink:#161A33;
  --alt-bg:#FAFAFF; --ftr-bg:#12142B; --ftr-ink:#C9CBE0;
  --btn-radius:999px; --btn-weight:700; --btn-track:0;
  --h1-size:66px; --h1-lh:1.04; --h1-track:-.03em; --h1-case:none; --h1-color:#161A33; --h1-weight:800;
  --h2-size:38px; --h2-weight:800; --h2-case:none;
  --nav-case:none; --nav-track:0; --hdr-h:78px;
}
body{background:
  radial-gradient(900px 420px at 88% -8%, #EEF0FF 0%, transparent 62%),
  radial-gradient(700px 380px at 4% 4%, #FDF2F8 0%, transparent 58%), #fff}
`,
    heroMarkup: () => `
<section class="hero hero--config">
  <div class="wrap hero__grid">
    <div>
      <span class="eyebrow">Подбор за 3 шага</span>
      <h1>Соберите прицеп<br>под свою задачу</h1>
      <p class="lead">Ответьте на три вопроса — покажем подходящие модели, цену и срок поставки.</p>
      <div class="hero__cta">
        <a class="btn btn--primary" href="#">Начать подбор →</a>
        <span class="hero__hint">1 минута · без звонка</span>
      </div>
    </div>
    <div class="cfg">
      <div class="cfg__bar"><span class="cfg__dot cfg__dot--on"></span><span class="cfg__dot"></span><span class="cfg__dot"></span><span class="cfg__step">Шаг 1 из 3</span></div>
      <div class="cfg__q">Что будете перевозить?</div>
      <div class="cfg__opts">
        <button class="cfg__opt is-active">Технику</button>
        <button class="cfg__opt">Оборудование</button>
        <button class="cfg__opt">Продукты</button>
        <button class="cfg__opt">Лодку</button>
      </div>
      <div class="cfg__q">Габариты груза</div>
      <div class="cfg__range"><span>до 3 м</span><b>3,5 м</b><span>до 5 м</span></div>
      <div class="cfg__foot"><span>Подходит: <b>ПСН-Тех 3500</b></span><button class="cfg__next">Далее →</button></div>
    </div>
  </div>
</section>
<div class="wrap"><div class="hero__facts">
  <div class="fact"><b>3 шага</b><span>подбор</span></div>
  <div class="fact"><b>1 день</b><span>смета</span></div>
  <div class="fact"><b>6</b><span>направлений</span></div>
  <div class="fact"><b>по РФ</b><span>доставка</span></div>
</div></div>`,
    extraCss: `
.hdr{backdrop-filter:blur(12px);position:sticky;top:0}
.hero--config{padding:clamp(40px,5vw,80px) 0 0}
.hero__grid{display:grid;gap:40px;align-items:center}
@media(min-width:960px){.hero__grid{grid-template-columns:1fr 1fr;gap:48px}}
.hero__hint{font-size:13px;color:var(--muted);align-self:center}
.cfg{background:#fff;border:1px solid #E9E9F5;border-radius:24px;padding:24px;box-shadow:0 24px 70px rgba(79,70,229,.12)}
.cfg__bar{display:flex;align-items:center;gap:6px;margin-bottom:20px}
.cfg__dot{width:34px;height:5px;border-radius:999px;background:#EDEDF6}
.cfg__dot--on{background:var(--accent)}
.cfg__step{margin-left:auto;font-size:12px;color:var(--muted)}
.cfg__q{font-weight:800;font-size:15px;margin:16px 0 10px}
.cfg__opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cfg__opt{border:1px solid #E4E4F1;background:#fff;border-radius:14px;padding:13px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-align:left}
.cfg__opt.is-active{border-color:var(--accent);background:#F2F1FF;color:var(--accent)}
.cfg__range{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--muted);
  background:#F7F7FE;border-radius:12px;padding:12px 14px}
.cfg__range b{color:var(--ink);font-size:14px}
.cfg__foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px;padding-top:16px;border-top:1px solid #F0F0F8;font-size:13px;color:var(--muted)}
.cfg__foot b{color:var(--ink)}
.cfg__next{background:var(--accent);color:#fff;border:0;border-radius:999px;padding:11px 20px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.hero__facts{margin-top:clamp(36px,5vw,64px);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
`,
  },
};

const page = (key) => {
  const t = THEMES[key];
  const cards = MODELS.map(
    (m) => `
      <article class="card">
        <div class="card__img"><img src="${m.photo}" alt="${m.name}"><span class="card__badge">${m.badge}</span></div>
        <div class="card__body">
          <span class="card__cat">${m.cat}</span>
          <span class="card__name">${m.name}</span>
          <span class="card__note">${m.note}</span>
          <div class="card__foot"><span class="card__price">Цена по запросу</span><a class="btn btn--ghost" style="padding:8px 16px;font-size:13px" href="#">Смета</a></div>
        </div>
      </article>`
  ).join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<link rel="stylesheet" href="fonts/fonts.css">
<style>
@font-face{font-family:"Manrope";src:url("../assets/fonts/manrope-cyrillic-wght-normal.woff2") format("woff2");font-weight:200 800;font-display:swap}
@font-face{font-family:"Manrope";src:url("../assets/fonts/manrope-latin-wght-normal.woff2") format("woff2");font-weight:200 800;font-display:swap}
${BASE_CSS}
${t.css}
${t.extraCss}
</style>
</head>
<body>
<header class="hdr"><div class="wrap hdr__in">
  <a class="logo" href="#"><span class="logo__mark">ПСН</span><span class="logo__name">Прицепы<br>специального назначения</span></a>
  <nav><a href="#">Каталог</a><a href="#">Направления</a><a href="#">Как купить</a><a href="#">Оплата и доставка</a><a href="#">Контакты</a></nav>
  <div class="hdr__right">
    <span class="hdr__phone">+7 (499) 638-24-05</span>
    <a class="btn btn--primary hdr__cta" style="padding:11px 20px;font-size:13px" href="#">Получить смету</a>
    <details class="burger">
      <summary aria-label="Меню"><span class="burger__icon"></span></summary>
      <div class="burger__panel">
        <a href="#">Каталог</a>
        <a href="#">Направления</a>
        <a href="#">Как купить</a>
        <a href="#">Оплата и доставка</a>
        <a href="#">Контакты</a>
        <a class="btn btn--primary" style="padding:11px 18px;font-size:13px" href="#">Получить смету</a>
      </div>
    </details>
  </div>
</div></header>

${t.heroMarkup()}

<section class="sec">
  <div class="wrap">
    <div class="sec__head">
      <div><span class="eyebrow">Каталог</span><h2 style="margin-top:8px">Модели, которые берут чаще</h2></div>
      <a class="btn btn--ghost" href="#">Все модели →</a>
    </div>
    <div class="grid">${cards}</div>
  </div>
</section>

<section class="sec sec--alt">
  <div class="wrap">
    <div class="sec__head"><h2>Как купить</h2></div>
    <div class="steps">
      <div class="step"><b>01</b><strong>Заявка</strong><p style="font-size:14px;color:var(--muted);margin-top:8px">Описываете, что перевозите и в каких условиях.</p></div>
      <div class="step"><b>02</b><strong>Смета</strong><p style="font-size:14px;color:var(--muted);margin-top:8px">Присылаем 2–3 конфигурации с ценой и сроком.</p></div>
      <div class="step"><b>03</b><strong>Поставка</strong><p style="font-size:14px;color:var(--muted);margin-top:8px">Договор, оплата, выдача со склада или доставка.</p></div>
    </div>
  </div>
</section>

<footer class="ftr"><div class="wrap ftr__in"><span>© 2026 Прицепы специального назначения</span><span>+7 (499) 638-24-05 · familycampers@ya.ru</span></div></footer>
</body>
</html>`;
};

for (const key of Object.keys(THEMES)) {
  writeFileSync(join(outDir, `${key}.html`), page(key), 'utf8');
  console.log(`variants/${key}.html`);
}

// общий файл шрифтов
writeFileSync(
  join(outDir, 'fonts', 'fonts.css'),
  `@font-face{font-family:"Oswald";src:url("oswald-cyr.woff2") format("woff2");font-weight:400 700;font-display:swap;unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:"Oswald";src:url("oswald-lat.woff2") format("woff2");font-weight:400 700;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC}
@font-face{font-family:"Playfair Display";src:url("playfair-cyr.woff2") format("woff2");font-weight:400 800;font-display:swap;unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:"Playfair Display";src:url("playfair-lat.woff2") format("woff2");font-weight:400 800;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC}
`,
  'utf8'
);
console.log('variants/fonts/fonts.css');
