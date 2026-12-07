# ARCANA — Отчёт валидации Knowledge Package v4.0

## 1. Проверка схем и целостности

Валидаторы реализованы в `src/validation/schemaValidator.ts` (JSON Schema Draft 2020-12: `oneOf`, `if/then/else`, `$defs/$ref`, `enum`, `const`, `pattern`, `minimum`/`maximum`, `minItems`/`maxItems`) и `src/validation/integrityValidator.ts`.

Запуск живого пакета `KNOWLEDGE_PACKAGE_V4` через `validateKnowledgePackageIntegrity` (`src/validation/knowledgePackage.test.ts`):

- **Статус**: `valid: true`, `errors: []` (0 ошибок).
- **Карты**: 78 (22 Старших Аркана, 40 числовых Младших Арканов, 16 Придворных карт).
- **Традиции**: 8 (`arcana_editorial`, `rws`, `golden_dawn`, `marseille`, `thoth`, `etteilla`, `french_occult`, `jungian_lens`).
- **Колоды**: 4 (`deck_arcana_rws`, `deck_marseille_classic`, `deck_thoth_reference`, `deck_etteilla_reference`).
- **Расклады**: 33 уникальных расклада (`SPREADS_V4`), покрывающих все 13 категорий (`universal`, `love`, `career`, `finance`, `family`, `friendship`, `creativity`, `self_discovery`, `psychology`, `spirituality`, `choices`, `life_changes`, `wellbeing`) + 7 раскладов из модуля расширения (`EXPANSION_SPREADS`).
- **Соляр**: `SOLAR_MODEL_V4` (строго 13 позиций, от дня рождения к следующему дню рождения).

## 2. Покрытие тестами (`npx vitest run`)

Выполнены 5 наборов тестов (39/39 пройдены успешно):

- `src/domain/solar.test.ts` — 5 тестов.
- `src/domain/synthesis.test.ts` — 4 теста.
- `src/domain/swipe.test.ts` — 5 тестов.
- `src/domain/pinchZoom.test.ts` — 2 теста.
- `src/validation/knowledgePackage.test.ts` — 23 теста:
  - Валидация полного датасета по схемам и инвариантам.
  - **7 контрольных сценариев** (Шут/Маг по традициям и запрет переворотов; Тройка Мечей/Королева Кубков; различия Golden Dawn vs Thoth vs French Occult; символика по колодам; нумерология; связи позиций в Кельтском кресте; синтез расклада из 3 карт).
  - **14 негативных тестов** (Старший с `suit`; Младший без `rank`; неверный номер карты; дублирующийся ID; несуществующие `claimRefs`/`traditionId`; `deck_specific` без `deckId`; `hebrew_letter` на Младшем Аркане; несовместимый `NumerologyProfile`; битые `relationships`; дубль `drawingOrder`; пустые `and`/`or` в AST; глубина AST > 5; невалидный `Claim`; `SolarModel` с 12 позициями).
  - **Тест миграции legacy-записей** (сохранение заметок, тегов, снимков, разрешение `major-0` и `pentacles-king`, логирование неизвестного ID через `MigrationIssue`).

## 3. Проверка сборки и типов

- `npm run lint` (`tsc --noEmit`): завершён успешно, 0 ошибок.
- `compile_applet` / `vite build`: сборка успешна.
