# ARCANA — Журнал изменений (CHANGELOG)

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
