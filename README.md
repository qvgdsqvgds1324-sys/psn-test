# ПСН — прицепы специального назначения

Статический сайт ПСН и новая интерактивная **3D-коллекция по фотографиям из чата MAX «ПСН»**.

- **Сайт:** https://qvgdsqvgds1324-sys.github.io/psn-test/
- **3D-витрина:** https://qvgdsqvgds1324-sys.github.io/psn-test/3d/
- **Первый проект коллекции:** [AQUA 08 — туалетный прицеп](https://qvgdsqvgds1324-sys.github.io/aqua08-toilet-trailer/) · [исходный репозиторий](https://github.com/qvgdsqvgds1324-sys/aqua08-toilet-trailer)
- **Репозиторий сайта:** https://github.com/qvgdsqvgds1324-sys/psn-test

## 3D-коллекция по фото

В переписке мама прислала названия пяти прицепов и фотографии из чата ПСН. По этим кадрам собраны пять новых процедурных 3D-моделей; AQUA 08 остаётся первой карточкой коллекции и ведёт на свою уже опубликованную витрину.

| № | Карточка | Прямая ссылка | GLB | Треугольников | Что показано |
|---|---|---|---|---:|---|
| 01 | **AQUA 08** | [витрина AQUA](https://qvgdsqvgds1324-sys.github.io/aqua08-toilet-trailer/) | — | — | первая карточка, опубликована ранее; в новой коллекции — постер и переход |
| 02 | **Прицеп для собак** | [`3d/#psn-dog`](https://qvgdsqvgds1324-sys.github.io/psn-test/3d/#psn-dog) | [psn-dog.glb](assets/models/psn-dog.glb) · 324 КБ | 44 780 | белый одноосный фургон, круглые жалюзи, боковая дверь, задние решётки, рифлёный носовой рундук |
| 03 | **Бортовой прицеп** | [`3d/#psn-flatbed`](https://qvgdsqvgds1324-sys.github.io/psn-test/3d/#psn-flatbed) | [psn-flatbed.glb](assets/models/psn-flatbed.glb) · 284 КБ | 36 292 | низкая одноосная платформа, откидные борта с рёбрами, рифлёный настил, запасное колесо на дышле |
| 04 | **Раскладной дом** | [`3d/#psn-foldhouse`](https://qvgdsqvgds1324-sys.github.io/psn-test/3d/#psn-foldhouse) | [psn-foldhouse.glb](assets/models/psn-foldhouse.glb) · 549 КБ | 35 732 | дом в компактном транспортном контуре: фанера, белая дверь с тёмным окном, быстрозажимные замки, синий патрубок |
| 05 | **Дом для спец служб** | [`3d/#psn-service`](https://qvgdsqvgds1324-sys.github.io/psn-test/3d/#psn-service) | [psn-service.glb](assets/models/psn-service.glb) · 245 КБ | 38 904 | белый модуль с алюминиевыми углами, оранжево-синей ливреей, надписями «3 минуты» / «112», сервисной дверью |
| 06 | **Прицеп для мотоциклов** | [`3d/#psn-moto`](https://qvgdsqvgds1324-sys.github.io/psn-test/3d/#psn-moto) | [psn-moto.glb](assets/models/psn-moto.glb) · 306 КБ | 38 396 | высокий белый фургон с опущенной рифлёной аппарелью, освещённым салоном, направляющими и запасным колесом |

Все пять web-моделей вместе занимают **1 748 400 байт** (≈1,67 МиБ), 194 104 треугольника. Формат — glTF 2.0 binary с meshopt-сжатием; декодер входит в бандл витрины. Материалы PBR, процедурные текстуры фанеры и рифлёного алюминия встроены в GLB.

### Что умеет витрина

- Вращение мышью/пальцем, зум колесом/pinch, плавная инерция, автооборот и сброс ракурса.
- Переключение пяти новых моделей по карточкам, превью коллекции, клавишам `←` / `→`; deep-link по `#psn-dog`, `#psn-flatbed`, `#psn-foldhouse`, `#psn-service`, `#psn-moto`.
- Кнопка **«Скачать GLB»** для каждой модели, отдельные постеры и карточка AQUA 08 первой в коллекции.
- Адаптивная вёрстка до 320 px, видимый фокус, `prefers-reduced-motion` (автооборот выключен), fallback без WebGL.
- Входы в витрину добавлены в шапку, мобильное меню, hero и новый промо-блок главной страницы, а также в каталог.

Подробности о референсах, ограничениях и конвейере — в [docs/3D_MODELS.md](docs/3D_MODELS.md).

> **Важно.** Это художественные визуальные реконструкции по фотографиям, не заводские чертежи и не официальные ТТХ. Размеры, массы и нагрузки намеренно не указаны. Фото из личной переписки в репозиторий не публиковались: использованы только как референсы для моделирования.

## Стек и локальный запуск

Основной сайт — статический HTML, Tailwind CSS v4, daisyUI, esbuild. Витрина `/3d/` — отдельная самодостаточная страница на Three.js r187, собираемая esbuild в один ESM-бандл.

```bash
pnpm install                 # или npm install
pnpm run serve               # http://127.0.0.1:8130/
pnpm run build:3d            # пересобрать assets/build/psn-viewer.js
pnpm run test:3d             # 38 браузерных проверок; сервер должен быть запущен
```

Для проверки на другом адресе: `pnpm run test:3d -- https://…/psn-test`. По умолчанию тест использует установленный Microsoft Edge; другой Chromium можно задать переменной `PSN_BROWSER`.

### Структура

| Путь | Назначение |
|---|---|
| `3d/index.html`, `3d/style.css` | оболочка 3D-витрины: hero, просмотрщик, карточка модели, коллекция, дисклеймер |
| `tools/models/viewer/data.js`, `main.js` | данные пяти моделей, Three.js-сцена, OrbitControls, загрузка GLB, доступность, тестовый API `window.__PSN_VIEWER__` |
| `assets/build/psn-viewer.js` | собранный минифицированный бандл витрины |
| `assets/models/psn-*.glb` | готовые web-модели |
| `assets/models/posters/` | постеры WebP 960×720; `aqua08.webp` взят из опубликованного проекта AQUA 08 |
| `assets/models/textures/` | исходные процедурные тайлы фанеры и checker plate (встроены в GLB) |
| `tools/models/build_psn_models.py`, `psn_library.py` | процедурные Blender-построители пяти моделей и общая библиотека деталей прицепа |
| `tools/models/generate_textures.py`, `optimize_posters.py`, `glb_stats.py` | генерация текстур, WebP-постеров, отчёт по геометрии |
| `scripts/capture-3d.mjs`, `scripts/test-3d.mjs` | съёмка чистых постеров из WebGL и приёмочные тесты |
| `docs/3d/` | финальные скриншоты витрины и входа с главной |
| `src/app.css`, `src/app.js`, `scripts/gen-pages.mjs` | существующая тема и генератор каталога сайта; в шапку/меню/футер добавлена ссылка на 3D |
| `index.html` | главная ПСН: добавлены ссылки на `/3d/` и промо-блок новой коллекции |

### Как воспроизвести модели

Модели строятся процедурно в Blender 5 через CAD-мост `cad`; исходники лежат в репозитории. Нужны Python с Pillow/numpy и Blender-окружение, предоставляемое `cad`.

```bash
python tools/models/generate_textures.py                 # checkerplate.jpg + plywood.jpg
cad server start
cad run tools/models/build_psn_models.py                 # все пять → tools/models/raw/*.glb
cad run tools/models/build_psn_models.py --only psn-dog  # одна модель

# Оптимизация web-версий (glTF Transform CLI 4.5+):
gltf-transform optimize tools/models/raw/psn-dog.glb assets/models/psn-dog.glb \
  --compress meshopt --simplify false --palette false --texture-compress false --join-meshes true

# Постеры из настоящей WebGL-сцены (сервер запущен на :8130 или передайте URL):
node scripts/capture-3d.mjs http://127.0.0.1:8130/3d/
python tools/models/optimize_posters.py
python tools/models/glb_stats.py
```

`tools/models/raw/` и `__pycache__/` исключены из git. Исходные фотографии из MAX хранились только локально вне репозитория и не входят в поставку.

## Деплой

Пуш в `main` → GitHub Pages публикует корень репозитория (`.nojekyll` уже есть). После обновления проверить:

- https://qvgdsqvgds1324-sys.github.io/psn-test/3d/ — загрузка моделей и постеров идёт с того же origin;
- https://qvgdsqvgds1324-sys.github.io/psn-test/ — видны пункт меню «3D-модели» и промо-блок;
- https://qvgdsqvgds1324-sys.github.io/psn-test/katalog/ — пункт меню ведёт на витрину.

## Что ещё требует подтверждения

- Существующие тексты, цены, характеристики и стоковые фото разделов основного каталога подготовлены ранее и требуют проверки владельцем: см. [docs/CONTENT_TO_CONFIRM.md](docs/CONTENT_TO_CONFIRM.md). Новые 3D-модели — отдельная визуальная коллекция и не заменяют официальные характеристики.
- Точные габариты, массы, допустимые нагрузки, комплектация и устройство механизма раскладывания дома по фото не определяются. Для карточки «Раскладной дом» показан компактный транспортный контур, запечатлённый на снимках; аппарель мотоциклетного прицепа зафиксирована в опущенном положении.
- Для публикации на основном домене ПСН потребуется настроить домен и формы; текущий адрес — тестовая публикация GitHub Pages.
