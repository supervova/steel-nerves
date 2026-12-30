# Методика LSD (`@layer` / `@scope` Design)

Методика организации CSS на нативных `@layer` и `@scope` с минимальной специфичностью, плоскими селекторами и расширением через CSS-переменные. Сборка и фоллбэки — PostCSS.

Справка дополняет [LSD SKILL.md](../../.agents/skills/engineering-ops/lsd/SKILL.md). При расхождении правил приоритет у SKILL.md.

Целевое покрытие: ≥ 85% браузеров. Фоллбэки и трансформации делает PostCSS.

## Архитектура слоёв

Порядок приоритета задаётся через `@layer` в entry-точке:

```css
@layer base, content, layout, components, features, pages, utils, print;
@layer components.ui, components.form, components.sections;
```

1. **`base`** — токены, ресет, корневые HTML-элементы, базовая типографика, UI-примитивы.
2. **`content`** — семантические элементы (заголовки, списки, таблицы).
3. **`layout`** — контейнеры, сетка, базовый раздел страницы `.section` и его модификаторы `.section-bg`, `.section-inverted`.
4. **`components`**
   - `components.ui` — UI-компоненты фреймворка: составные и нейтральные (`.accordion`, `.alert`, `.modal`).
   - `components.form` — поля и контрольные элементы формы.
   - `components.sections` — проектные компоненты. Как правило, специфичны для конкретного приложения и не переиспользуются, но это не строгое ограничение. Сюда относятся сложные компоненты («организмы»), которые состоят из групп элементов `components.ui` и/или `components.form` и формируют относительно законченные и самостоятельные разделы веб-страниц или интерфейса веб-приложения (`.header`, `.sidenav`, `.hero`, `.features`), а также небольшие проектные элементы, не являющиеся «организмами» (`.logo`).
5. **`features`** — стили частей системы, реализующих конкретный пользовательский сценарий или бизнес-возможность: auth, checkout, onboarding, settings, billing и т.д.
6. **`pages`** — стили страниц/экранов.
7. **`utils`** — утилиты.
8. **`print`** — стили печати.

## Принципы

### 1. Фреймворк ≠ бизнес-логика

Фреймворк (`base + content + layout + components.(ui, form) + utils`) не знает о `.checkout` или `.cart`. Прикладные стили (`components.sections`, `features`, `pages`) зависят от фреймворка, но фреймворк никогда не зависит от них.

### 2. Каждый прикладной компонент имеет корневой класс

```html
<section class="checkout"></section>
```

Это якорь для композиции и scoped-стилей.

### 3. Компоненты не зависят от селекторов фреймворка в CSS

❌ Плохо:

```css
.row .card {
  background: pink;
}
```

✅ Хорошо — корень компонента стилизуется снаружи `@scope` (через переменные), `@scope` изолирует только потомков:

```css
.checkout-cart {
  /* styles similar to .card, but via variables */
  background: var(--card-bg);
}

@scope (.checkout-cart) {
  header {
    padding: var(--size-2);
  }
}
```

**Композиция классов в HTML допустима**, только если не создаёт CSS-зависимостей:

```html
<div class="card checkout-cart"></div>
```

Но в CSS никогда не пишем `.card.checkout-cart` или `.row .card` — только через `@scope` или переменные.

### 4. Layout-утилиты не используются как селекторы

❌ `.row.mb-2 { ... }`

Layout-классы — только для разметки.

### 5. Не модифицируй фреймворк глобально

❌ Плохо:

```css
.btn {
  border-radius: 0; /* global override */
}

.checkout .btn {
  border-radius: 0; /* depends on a framework selector */
}
```

✅ Хорошо:

```css
@scope (.checkout) {
  .btn {
    border-radius: 0;
  }
}
```

Или через переменные:

```css
.checkout {
  --btn-radius: 0;
}
```

### 6. Селекторы плоские

Вложенность ≤ 3 уровней. Длинные цепочки селекторов — через `:where()` для снижения специфичности.

✅ Пример `:where()` внутри `@scope`:

```css
@scope (.card) {
  :where(header) {
    padding: var(--size-2); /* easily overridden by the .p-0 utility */
  }
}
```

### 7. Изоляция страниц

```html
<main class="page-checkout"></main>
```

```css
@layer pages {
  @scope (.page-checkout) {
    .checkout-cart { ... }
  }
}
```

### 8. Состояния — только через `.is-*` / `.has-*`

- `.is-*` — состояние самого элемента: `.modal.is-open`.
- `.has-*` — у родителя есть потомок в состоянии: `.card.has-dropdown-open`.

Допустимо использовать `:has()` с фоллбэком на `.has-*`:

```css
@scope (.accordion) {
  header:has(hgroup),
  header.has-hgroup {
    /* styles */
  }
}
```

### 9. Расширение через переменные

Лучший способ модификации:

```css
.btn {
  --btn-bg: var(--color-primary);
}

.checkout {
  --btn-bg: var(--color-accent);
}
```

### 10. `::details-content` внутри `@scope`

```css
@scope (.accordion) {
  ::details-content {
    padding: var(--size-3);
  }
}
```

Это исключение из правила «корневой элемент вне `@scope`», так как `::details-content` — контейнер реального контента `<details>`.

## Основные правила

### 1) Селекторы

- Корневые классы разделов страницы называть по роли раздела, без префикса: `.hero`, `.features`, а не по названию раздела сайта (`.service-hero`, `.service-features`). Каждый раздел получает базовый класс `.section`: `<section class="section hero">`. Изоляцию стилей конкретной страницы сохранять через `.page-*` и `@scope`.
- **`@scope` только для потомков**: корневой элемент `.comp` стилизуется снаружи, `@scope (.comp)` изолирует только вложенные элементы. Не дублировать стили корня внутри `:scope`. Исключение: `::details-content`.
- Внутри `@scope` — по возможности **HTML-теги**; классы — для модификаторов и утилит.
- Семантических потомков (`header`, `footer`, `nav` и т.п.) стилизовать по тегам, а не по классам: так они не пересекаются с корневыми классами `.header`, `.sidenav`.
- Названия классов остальных потомков — **без родительского префикса**: например, `.body`, `.actions`, `.meta`.
- Названия классов-модификаторов — **с родительским префиксом, через дефис** (`comp-mod`: `primary`, `ghost`, `large`, `top`, `end`): например, `.btn-primary`, `.tooltip-end`, `.section-inverted`. Классы-модификаторы корня задаются **снаружи** `@scope`, через них переопределяются переменные/стили корня; внутри `@scope` стилизуются только потомки. Если модификатору нужна точечная правка потомка — отдельный `@scope (.comp.comp-lg) { ... }`.
- Имена классов для асинхронных, динамических состояний — с префиксами `.is-`/`.has-`: `.is-open` (модальные окна и поповеры), `.is-active` (кнопки, пункты меню, совпадающие со страницей), `.is-loading`, `.has-dropdown-open`, `.has-modal`.
- Селекторы состояний (`.is-`, `.has-`, атрибуты, псевдоклассы) группировать в одном правиле с базовым селектором (например, `.drawer { &[open], &.is-open { … }}`, `a { &[aria-current] { … }}`), не разносить по отдельным блокам.
- Для компонентов, стили которых зависят от наличия определённых потомков, использовать `:has()` и `:is()` с фоллбэками `.is-`/`.has-`: `header:has(hgroup), header.has-hgroup { … }` (внутри `@scope` компонента).
- Утилиты в духе Tailwind: `.d-flex`, `.mt-1`. Брейкпоинты через `:`: `.tablet\:d-flex`.
- Размеры сетки: `.col-1\/3`, `.col-5\/12`.

### 2) Структура файла

1. Комментарии-разделы:

```css
/* -------------------------------------------------------------------------- */
/* #region: SECTION_NAME                                                      */
/* -------------------------------------------------------------------------- */

/* section code */

/* #endregion */
```

2. Порядок: **BASE** (корневой элемент + переменные) → **CHILDREN** (`@scope` для потомков) → **MODIFIERS** → дополнительные разделы.

### 3) Переменные

- Основа — **CSS Custom Properties** (дизайн-токены `--color-*`, `--size-*`).
- Модификаторы меняют **переменные**, а не дублируют набор свойств.
- Для вычислений и шаблонов используется PostCSS, а не Sass.
- Базовые интервалы:
  - `--spacer` — высота строки, равна `var(--size-3)`; не меняется в медиазапросах.
  - `--spacer-xl` — отступ между соседними разделами `.section` и вертикальный `padding` разделов с собственным фоном: `var(--size-8)` на телефонах, `calc(var(--spacer) * 5)` (`120px`) на планшетах и выше. Может переопределяться на уровне проекта.
- Разделам с собственным фоном (тёмный, brand, фото и т.д.) присваивать модификатор `.section-bg` (слой `layout`): вместо внешнего отступа он задаёт внутренний вертикальный `padding`, а соседние `.section-bg` стыкуются без зазора.
- Цвет и фон раздела задают отдельные модификаторы (`.section-inverted`, `.section-brand`, `.section-photo`): они переопределяют переменные фона и цветов текста, включая заголовки и подписи, а не пишут стили потомков. Использовать их вместо дублирования этих стилей в отдельных разделах. Пример разметки: `<section class="section section-bg section-inverted hero">`.
- Отступы до первого и после последнего раздела (от шапки и подвала) в `layout` не задаются — решаются на уровне проекта.

```css
@layer base {
  :root {
    --spacer: var(--size-3);
    --spacer-xl: var(--size-8);

    @media (--tablet) {
      --spacer-xl: calc(var(--spacer) * 5);
    }
  }
}

@layer layout {
  .section + .section {
    margin-top: var(--spacer-xl);
  }

  .section-bg {
    padding-top: var(--spacer-xl);
    padding-bottom: var(--spacer-xl);
  }

  .section-bg + .section-bg {
    margin-top: 0;
  }
}
```

Для `padding`, `margin`, `gap` и их отдельных направлений почти всегда использовать переменные интервалов вместо сырых пикселей:

| Переменная  | Значение |
| ----------- | -------- |
| `--size-1`  | 8px      |
| `--size-1h` | 12px     |
| `--size-2`  | 16px     |
| `--size-2h` | 20px     |
| `--size-3`  | 24px     |
| `--size-4`  | 32px     |
| `--size-5`  | 40px     |
| `--size-6`  | 48px     |
| `--size-7`  | 56px     |
| `--size-8`  | 64px     |

Значения больше `64px`, кратные `24px`, записывать как `calc(var(--spacer) * N)`, где `--spacer` = `24px`, а `N` — множитель. Например, `72px` → `calc(var(--spacer) * 3)`, `120px` → `calc(var(--spacer) * 5)`. Значения, не попадающие в эту шкалу, записывать сырыми пикселями; ноль — как `0`.

### 4) Современный CSS + PostCSS (fallback/сборка)

Используется нативно:

- `@scope`, `@layer`, `:has()`, `:is()` / `:where()`, логические свойства (`margin-inline`, `inset-inline`), Grid/Flex + `gap`, кастомные медиазапросы (`@custom-media --tablet …` → `@media (--tablet)`), `@starting-style`.
- Исключения: использовать `{margin,padding}-{top,bottom}` вместо `{margin,padding}-block-{start,end}` и `{max-,min-}width`/`height` вместо `{max-,min-}{inline,block}-size`.

Плагины PostCSS:

- `postcss-import`, `postcss-mixins`, `postcss-advanced-variables` (переменные/циклы/условия), `postcss-nesting` (нативный синтаксис вложения), `postcss-custom-media`, `postcss-pxtorem` (px → rem), `postcss-calc` (математика), `postcss-preset-env` (включая Autoprefixer). Дополнительно настроен `postcss-discard-comments`; фактический порядок и параметры плагинов — в package.json.

### 5) Доступность

- Состояния: `:hover`, `:focus-visible`, `:active`, `:disabled`.
- Усиление для мыши: `@media (any-hover: hover) { … }`.
- Семантика: например, `[role='button']` при необходимости.
- Тегам `<ul>` и `<ol>` не добавлять `role="list"`: у них уже есть нативная семантика списка. Для оформления списка без маркеров использовать CSS-класс, а не ARIA-роль.
- Кросс-браузерные фиксы (`::-moz-focus-inner` и т.п.) — точечно.

### 6) Баланс функциональности и простоты

- Минимум «магии» и вложенности (≤ 3 уровня).
- Без скрытых зависимостей: открыл селектор — видишь все стили.
- Не добавлять миксины и циклы «потому что можем». Только если это реально упрощает поддержку.

### 7) Миксины (`postcss-mixins`) — только для переиспользования

- Общие паттерны выносить в `@define-mixin …` и применять через `@mixin …`.
- Варианты компонента при необходимости генерировать через переменные/циклы (`postcss-advanced-variables`).
- Уникальные стили писать прямо в селекторе.

### 8) Формат кода

- Одинарные кавычки в строках/URL.
- Вложенность ≤ 3.
- Разделы — как в п. 2 (region-комментарии, заглавные названия).
- Комментарии — **на английском**.
- Одна пустая строка между разделами.
- Порядок свойств комбинированный: алфавитный + группировка крупных кластеров (фон, display, типографика):
  - вендорские префиксы (если есть) в алфавитном порядке
  - `all`
  - `accent-color`
  - `animation`
  - `appearance`
  - `background` и все `background-*` в алфавитном порядке
  - `border` и все `border-*`, включая `border-radius`, в алфавитном порядке
  - `box-shadow`
  - `box-sizing`
  - `contain`
  - `color`
  - `cursor`
  - `display` и все связанные настройки в алфавитном порядке: `align-items`, `flex-shrink`, `justify-content`, `place-items` и т.д.
  - `filter`
  - `font` и любые `font-*` в алфавитном порядке; а также `letter-spacing`, `line-height`, `text-align`, `text-decoration`, `text-transform`, `white-space`, `word-wrap`
  - `margin` и любые `margin-*`
  - `padding` и любые `padding-*`
  - `opacity`
  - `outline`
  - `overflow`
  - `pointer-events`
  - `position` и все настройки: `top`, `right`, `inset` и т.д.
  - `rotate`
  - `scale`
  - `touch-action`
  - `transform`
  - `transition`
  - `translate`
  - `user-select`
  - `vertical-align`
  - `width` и `max`-/`min`-значения
  - `height` и `max`-/`min`-значения
  - `z-index`

### 9) JavaScript (ES2022)

- Только `import`/`export` (модули).
- `const` > `let`; `var` запрещён.
- Функции — стрелочные, если не нужен `this`; иначе `function`.
- Без `for...in`; использовать `Object.keys()` / `Object.values()` / `Object.entries()`.
- Стиль: ESLint (Airbnb) + Prettier — одинарные кавычки, `trailing-comma: es5`, точки с запятой обязательны.
- Публичные функции и классы — с JSDoc.

### 10) HTML

- Семантические теги вместо `div`/`span`: `header`, `nav`, `main`, `section`, `article`, `aside`, `footer`, `button`, `a`. Интерактивное — только `button`/`a`, не `div` с обработчиком.
- Один `h1` на страницу, уровни заголовков без пропусков.
- `lang` на `<html>`; `alt` у `img` (пустой — у декоративных); `width`/`height` у `img`; `loading="lazy"` для изображений вне первого экрана; `<label>` для каждого поля формы; `type` у `button`.
- Нативные элементы (`details`, `dialog`, `popover`) — до JS-реализаций.
- Без инлайновых стилей (`style=""`) и лишних обёрток.

### 11) Шаблонизаторы (Handlebars, Nunjucks, Liquid, Pug, Twig)

- Если шаблонизатор не указан — уточнить, не смешивать синтаксисы.
- Шаблон отвечает за отображение: подготовка и фильтрация данных — вне шаблона, логики минимум.
- Один компонент LSD — один partial/include/macro с корневым классом; варианты и модификаторы передавать параметрами, а не копировать разметку.
- Автоэкранирование не отключать: «сырой» вывод (тройные фигурные скобки Handlebars, `|safe`, `!{}`, `|raw`) — только для доверенного HTML.

### 12) React

- Функциональные компоненты и хуки; TSX, props типизировать, публичные компоненты — с JSDoc.
- Стили — обычные `.css`-файлы по LSD, подключаются через `import './comp.css'`; CSS-in-JS не использовать.
- CSS Modules (`*.module.css`) — допустимое исключение для локальных компонентов приложения, когда нужна изоляция имён. Файл по-прежнему лежит внутри нужного `@layer`, токены берутся из фреймворка. `@scope`, корневой класс-якорь, префиксы и модификаторы LSD не применяются: классы локальные и плоские. Состояния — атрибутами (`data-*`, `aria-*`) вместо `.is-*`/`.has-*`. Компоненты фреймворка (`components.ui`, `components.form`) и всё, что переиспользуется между проектами, — только обычный LSD-CSS.
- Состояния — классами `.is-*`/`.has-*` или атрибутами (`aria-*`, `open`), не inline-стилями.
- Не хранить производное состояние; эффекты — только для синхронизации с внешним миром; стабильные `key` (не индекс для динамических списков).
- Семантика и доступность как в HTML: `button`, `htmlFor`, без `div onClick`.

### 13) Astro

- Стили — отдельные `.css`-файлы, а не `<style>` в `.astro`: scoped-изоляция Astro (`data-astro-cid-*`) конфликтует с `@scope`/`@layer`. `is:global` не использовать.
- Глобальные слои (`base`, `content`, `layout`, `components.ui`, `utils`) собираются через `main.css`, который подключается в `BaseLayout`.
- Локальные компоненты/секции — либо в `main.css`, либо импортом во frontmatter конкретного `.astro`-файла (Vite положит стили только на страницы, где компонент используется, а Astro не добавит `data-astro-cid-*`):

```astro
---
import '../styles/sections/hero.css';
---
```

- `main.css` с порядком `@layer base, content, layout, components, features, pages, utils, print;` импортировать в `BaseLayout` первым — выше импортов компонентов и `<slot />`, чтобы порядок слоёв зафиксировался до любых чанков.
- Интерактивные React-острова (`client:*`) — только там, где нужна интерактивность.

## Быстрый шаблон (CSS + PostCSS)

Образец того, как стили в стеке CSS + PostCSS пишутся в одном файле. В проекте общий файл собирается из множества через `@import`.

```css
/* layers order */
@layer base, content, layout, components, features, pages, utils, print;
@layer components.ui, components.form, components.sections;

/* custom media (compiled by postcss-custom-media) */
@custom-media --tablet (width >= 768px);

/* shared tokens */
@layer base {
  :root {
    --color-bg: hsl(0 0% 100%);
    --color-text: hsl(220 15% 15%);
    --color-brand: hsl(220 80% 50%);
    --size-2: 16px;
    /* etc */
  }
}

/* mixins (postcss-mixins) */
@define-mixin text-truncate {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}

/* component with @scope */
@layer components.ui {
  .comp {
    --comp-bg: var(--color-bg);
    --comp-text: var(--color-text);

    /* base styles for root element */
    @mixin text-truncate;

    background: var(--comp-bg);
    color: var(--comp-text);
    display: inline-flex;
    align-items: center;
    gap: var(--size-2);
    justify-content: center;
    transition:
      background-color var(--duration-100) var(--easing-base),
      color var(--duration-100) var(--easing-base);

    @media (any-hover: hover) {
      &:hover {
        filter: var(--filter-brightness-up);
      }
    }
  }

  .comp-primary {
    --comp-bg: var(--color-brand);
    --comp-text: white;
  }

  .comp-ghost {
    --comp-bg: transparent;
    --comp-text: var(--color-brand);
  }

  @scope (.comp) {
    /* children */
    .icon {
      width: var(--size-2);
      height: var(--size-2);
    }
  }
}

/* utilities */
@layer utils {
  .mt-2 {
    margin-top: var(--size-2);
  }
  .tablet\:d-flex {
    @media (--tablet) {
      display: flex;
    }
  }
}
```

## `main.css` и импорты

Всё собирается через `postcss-import` в **один** `main.css`.

```css
@layer base, content, layout, components, features, pages, utils, print;
@layer components.ui, components.form, components.sections;

@import url('./base/mixins.css');
@import url('./base/custom.css');
@import url('./base/reset.css');
@import url('./base/vars.css');
@import url('./base/vars-light.css');
@import url('./base/doc.css');
@import url('./content/base.css');
@import url('./layout/containers.css');
@import url('./components/accordion.css');
@import url('./components/sections/header.css');
@import url('./utils/base.css');
@import url('./print.css');
/* features/* and pages/* are imported here as needed */
```

Слой предпочтительно указывать в импортируемом файле — так его можно импортировать и в TSX с сохранением каскада. Допускается и определение в `main.css`, например:

```css
@import url('./utils/base.css') layer(utils);
```

## Примечания

- **px → rem**: функций не пишем — всё делает `postcss-pxtorem`.
- **Циклы/условия/переменные**: `postcss-advanced-variables` (Sass-подобный синтаксис: `$var`, `@each`/`@for`, интерполяция `$(…)`).
- **Вложение**: нативный синтаксис с `&` (`&:hover`, `&[open]`, `&.is-open`), `postcss-nesting` транспилирует для старых браузеров.
- **Кастомные медиа**: объявляются в одном файле, используются как `@media (--tablet)`.
- **Слои**: порядок `@layer base, content, layout, components, features, pages, utils, print;` и `@layer components.ui, components.form, components.sections;` фиксируется один раз в точке входа.
- **Специфичность**: для «лёгких» контекстов — `:where()`, для усиления — `:is()` или добавочный класс-контейнер.
- **Адаптивность**: контейнерные запросы можно добавить позднее; пока — кастомные медиа.
