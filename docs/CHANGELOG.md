# ARCANA — Журнал изменений (CHANGELOG)

## [4.2.1 — Corrections v2] — Надёжность, оптимизация бандла, PWA и UI/Docs синхронизация

### Добавлено и исправлено
- **CI и зависимости**: добавлен GitHub Actions workflow (`.github/workflows/ci.yml`) с проверками в нескольких часовых поясах (`Pacific/Kiritimati`, `America/Los_Angeles`); синхронизирован `package-lock.json` для `npm ci` (`bun.lock` сохранён как `NEEDS_OWNER_DECISION`).
- **Надёжность хранилища (`src/infrastructure/storage.ts`, `src/data/knowledge/legacyCardIdMap.ts`)**: managed singleton IndexedDB, `localStorage` fallback-реконсиляция, безопасный batch-импорт JSON и синхронная таблица legacy-ID с защитой от сбоев миграции.
- **Прослеживаемость и Соляр**: компонент `ProvenanceFooter.tsx` с локализованной уверенностью и списком источников (вывод `license` и неподтверждённых URL временно скрыт в UI до решения владельца по `D-004`); локальная календарная граница в `src/domain/solar.ts`.
- **Оптимизация и PWA (`PHASE 6B`)**: 83 WebP-копии карт (`src/assets/images-webp/`, `-89.8%`, оригиналы сохранены), `React.lazy` + `lazyWithRetry` для 7 экранов, асинхронные чанки знаний с кешем (`asyncCache.ts`), локальные шрифты `@fontsource/*`, растровые PNG-иконки (`192/512/maskable/apple-touch-icon`), Workbox `vite-plugin-pwa` с очисткой `arcana-shell-v3` и удалением дублирующих JSON/MD из `dist/assets/aistudio/` (`dist/` `106.36 -> 27.37 MB`, стартовый JS `8.05 MB -> 743 kB`).
- **Витрина, доступность и документация (`PHASE 7–8`)**: некликабельная демо-витрина в `ShopView.tsx` с бейджем «Демо» и подписью «Пример продавца» (ссылки `example.org` удалены), контрастность WCAG AA (`#AAA5B8`/`#9D97B0`), мобильная эргономика `360–390px` (`>= 44px`), синхронизация `README.md`, `CLAUDE.md` и `docs/*`.

## [4.2.0] — Knowledge Expansion v4.1 & Knowledge Package v4.2

### Добавлено
- Расширение трактовок v4.1 (`490` записей) и тематических контекстов, символики, психопрофилей, соответствий и комбинаций v4.2 (`3 424` контекста с `contextProvenance`, `334` символа, `134` психопрофиля, `262` соответствия, `60` комбинаций; `20` источников и `12` утверждений).
- Независимые настройки трактований для Энциклопедии и Профиля (`InterpretationSettingsPanel.tsx`, `CardInterpretationBlocks.tsx`) и расширенный аудит `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md`.

## [4.0.0] — Knowledge Package v4.0 + Expansion Module Integration

### Добавлено
- **Контракты и схемы v4**: `src/domain/types/knowledge.ts`, `src/domain/schemas/knowledgeSchemas.ts` (JSON Schema Draft 2020-12).
- **Модуль расширения (`ARCANA_Module_Data_8415bd0e.md`)**: парсер `src/data/knowledge/expansionModule.ts` (7 раскладов, `majorArcanaEsoteric`, `numerology`, `courtCardsMatrix`, `spreadAnalysisRules`).
- **Модульная база знаний (`src/data/knowledge/*`)**:
  - 78 карт (`cardsV4.ts`) и 156 соответствий `LEGACY_ID_MAPPINGS` + `migrateLegacyReadings`.
  - 8 традиций и 4 колоды (`traditionsAndDecks.ts`).
  - 10 источников и 11 утверждений (`sourcesAndClaims.ts`).
  - Трактовки по традициям без фабрикации переворотов при `supportsReversed = false` (`interpretationsV4.ts`).
  - Типизированные соответствия (Golden Dawn vs Thoth vs French Occult), атомарная символика, юнгианский психологический профиль, нумерология и матрица Придворных карт (`correspondencesAndPsychology.ts`).
  - 33 расклада по всем 13 категориям + отдельная модель `SOLAR_MODEL_V4` на 13 карт (`spreadsV4.ts`).
  - Декларативный AST-движок синтеза `src/engine/synthesis/astSynthesis.ts` и правила `src/data/knowledge/synthesisRules.ts`.
- **Адаптер и валидация**: `src/adapters/knowledgeAdapter.ts`, `src/validation/schemaValidator.ts`, `src/validation/integrityValidator.ts`, `src/validation/knowledgePackage.test.ts`.
- **Локализация**: полная поддержка RU / UK / EN в UI и базе знаний (`src/data/knowledge/localization.ts`, `src/i18n/translations.ts`).

### Обновлено
- **Энциклопедия (`src/views/EncyclopediaView.tsx`)**: выбор традиции (8 систем), скрытие перевёрнутых при `supportsReversed = false`, глубокий эзотерический блок Старших Арканов, нумерология, матрица Придворных карт, соответствия, сворачиваемые атомарная символика, психология и источники/утверждения.
- **Карта дня (`src/views/DailyView.tsx`)**: 11 независимых категорий дня с привязкой к локальной дате устройства и отдельным предупреждением для `wellbeing`.
- **Расклады и Соляр (`src/views/SpreadsView.tsx`, `src/views/SolarView.tsx`, `src/components/ReadingSynthesisPanel.tsx`)**: отображение связей и ограничений расклада, передача `preferredTradition`, вывод стихийных слепых зон, доли Старших Арканов, AST-наблюдений и шаблона синтез-промпта.
- **Профиль (`src/views/ProfileView.tsx`)**: переключатель языка RU/UK/EN и выбор традиции по умолчанию.
- **Хранилище (`src/infrastructure/storage.ts`)**: автоматическая неразрушающая миграция legacy-записей при чтении и импорте JSON.
