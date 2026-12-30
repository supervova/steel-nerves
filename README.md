# Железные нервы

Заготовка сайта `nerves-of-steel`: Astro SSG, TypeScript, нативный CSS/PostCSS, методика LSD, Vanilla JS. Нет подключённой CMS и серверных обработчиков.

## Параметры и статус

Согласованные параметры и результат инициализации — в [PROJECT.md](PROJECT.md). Повторно запускать стартовый промт без отдельного запроса не нужно.

Зарегистрирован домен `железныенервы.рф`. Сайт не опубликован. Палитра: `hsl(205 87% 36%)`. Для заголовков подключён локальный Bebas Neue с системным fallback, основной текст — системный sans-serif. Начертания 400 и 700 подключены через `@font-face` с `font-display: swap`; основное начертание заголовков Bold 700 предзагружается. Параметры заголовков указаны в PROJECT.md, [fallback и проверки](docs/ui/foundations/web-fonts.md) описаны отдельно. Favicon пока нейтральный. Главная и 404 остаются техническим скелетом.

Авторство — ссылка `rel="author"` на заполненный `public/humans.txt`. Примеры UI не подключены к стартовой странице; лишний клиентский JS не загружается.

## Команды

Нужны Node.js >=22.12.0 и pnpm. Astro закреплён на 7.3.8 для совместимости с этим Node.js; TypeScript 6 соответствует peer-диапазону astro check. Версии пакетов фиксируются pnpm-lock.yaml после установки.

```sh
pnpm install
pnpm dev
pnpm build
pnpm preview
```

| Команда | Назначение |
| --- | --- |
| `pnpm dev` | Astro + наблюдение за исходными SVG/изображениями; по умолчанию localhost:4321 |
| `pnpm dev --host 127.0.0.1` | Явный адрес dev-сервера без открытия окна |
| `pnpm build` | Генерация спрайта/изображений, затем статический dist/ |
| `pnpm preview` | Локальная проверка готового dist/ |
| `pnpm lint` | ESLint и Stylelint |
| `pnpm typecheck` | Astro/TypeScript diagnostics |
| `pnpm format` | Prettier для исходников и конфигурации |
| `pnpm ci:local` | Lint, typecheck, build |
| `pnpm check:placeholders` | Неинициализированные значения и следы исходного проекта |
| `python3 .agents/skills/scripts/validate_collection.py` | Структура и локальные ссылки коллекции скиллов |

## Структура

```text
.agents/skills/            Оркестраторы, контекст и общие методики агента
.vscode/settings.json     Необязательные локальные настройки редактора
public/                   Статические файлы, копируемые в сборку
  assets/icons/           Генерируемый sprite.svg
  assets/img/             Генерируемые оптимизированные изображения
  favicon.svg             Нейтральная иконка сайта
  humans.txt              Авторство и сведения о сайте
scripts/                  Общие инструменты разработки и проверки
  dev.js                  Astro и наблюдатели ресурсов
  build-svg-sprite.js      src/assets/icons → public/assets/icons/sprite.svg
  optimize-public-images.js  src/assets/img → public/assets/img
  check-placeholders.mjs   Строгая проверка шаблонных значений/старых маркеров
  check-placeholders.config.json  Маркеры и исключения справочных примеров
src/
  assets/                 Исходные img/icons/fonts/video; пустые папки с .gitkeep
  components/
    form/                 Универсальное поле формы
    sections/             Один минимальный пример секции
    ui/                   Общие UI без бизнес-данных и CMS
  js/                     Не подключённые по умолчанию модули dialog/lightbox/validation
  layouts/                Минимальный base-layout.astro и глобальные стили
  lib/                    Место для модулей, необходимых конкретному проекту
  pages/                  Главная и 404; новые прототипы — dev/playground/
  styles/
    base/                 Токены, reset, mixins, custom media и корневые элементы
    content/              Семантическая типографика
    layout/               Контейнеры и компоновка
    components/           Общие UI-примитивы
      form/               Стили полей и контролов
      ui/                 Общие UI-компоненты
      sections/           Один пример секции
    features/             Один пример прикладного сценария
    pages/                Один пример изоляции страницы
    utils/                Общие утилиты и анимации
    layers.css            Порядок слоёв LSD
    main.css              Точка входа CSS
    print.css             Стили печати
docs/
  adr/                    Шаблон и правила записи архитектурных решений
  dev/                    Инженерные инструкции
    lsd.md                Полная справка по LSD
  discovery/              Будущие исследования и исходные дизайн-материалы
  notes/                  Рабочие заметки
  source-of-truth/        Действующие правила и проверенное состояние
  ui/                     Основы дизайна и правила использования UI-компонентов
    foundations/          Цвет, типографика, компоновка и интервалы
  init-prompt.md          Однократная инициализация проекта
  stacks.md               Карта смены стека без реализации
AGENTS.md                 Универсальные правила Codex
PROJECT.md                Параметры, решения и статус инициализации
.env.example              Описание окружения; ядро не требует переменных
astro.config.mjs          Статический Astro, site и общая сборка
package.json              Команды, зависимости, PostCSS/Stylelint/Prettier
pnpm-lock.yaml            Точные версии установленных зависимостей
pnpm-workspace.yaml       Разрешения build-скриптов зависимостей
eslint.config.js          Правила JavaScript
.editorconfig             Отступы, переносы и кодировка
.gitignore                Исключения генераторов и локальных файлов
tsconfig.json             Строгий TypeScript для Astro
```

Генераторы не изменяют исходные ассеты; после изменения иконок/изображений dev-наблюдатели обновляют public/assets. Эти файлы генерируются перед сборкой; sprite.svg игнорируется Git. Шрифты не обрабатываются генератором изображений. Нейтральные UI-иконки можно заменить своими, сохранив соответствующие имена или обновив компоненты. Добавляя UI, подключать его JS только там, где требуется поведение.

## Правила и смена стека

[Документация UI](docs/ui/README.md), [LSD](docs/dev/lsd.md), [карта стеков](docs/stacks.md), [правила агента](AGENTS.md), [контекст проекта](PROJECT.md).

Проверка плейсхолдеров пропускает node_modules, .git, dist, .astro, PROJECT.md и docs/init-prompt.md. Справочные библиотеки скиллов исключены только из поиска двойных фигурных скобок: в них находятся рабочие примеры React/Vue и шаблонов. Старые маркеры в этих библиотеках проверяются. Реестр legacyMarkers в scripts/check-placeholders.config.json не проверяет сам себя; после завершённой инициализации его можно очистить. Не добавлять туда токены и пароли.
