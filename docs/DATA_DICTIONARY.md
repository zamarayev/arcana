# ARCANA — Словарь данных (Knowledge Package v4.2)

Типы TypeScript определены в `src/domain/types/knowledge.ts`, а JSON Schema Draft 2020-12 — в `src/domain/schemas/knowledgeSchemas.ts`.

## 1. Основные сущности

| Сущность | Схема (`knowledgeSchemas.ts`) | Назначение | Ключевые инварианты |
|---|---|---|---|
| `TarotCardV4` | `TAROT_CARD_V4_SCHEMA` | Канонические 78 карт | `oneOf`: `MajorCardV4` (`number: 0..21`, запрещены `suit`/`rank`) vs `MinorCardV4` (`suit`, `rank`, `number: 1..14`) |
| `Tradition` | `TRADITION_SCHEMA` | 8 традиций Таро | Явные `supportsReversed`, `isPsychologicalLens`, `sourceRefs` |
| `Deck` | `DECK_SCHEMA` | 4 колоды/издания | `id`, `traditionId`, `creator`, `license` |
| `Interpretation` | `INTERPRETATION_SCHEMA` | Структурированные трактовки по традициям (`700` записей) | Поля `meaning`, `light`, `shadow`, `motivation`, `fears`, `needs`, `resources`, `limitations`, `behavior`, `advice`, `warning`, `contexts`, `claimRefs`, `contextProvenance` (`3 424` записей в v4.2). Для `supportsReversed = false` ориентация `reversed` запрещена |
| `SymbolElement` | `SYMBOL_ELEMENT_SCHEMA` | Атомарная символика (`416` записей) | `scope: deck_specific` обязан содержать валидный `deckId`; `visualObservation` и `interpretation` разделены; `provenance` |
| `PsychologyProfile` | `PSYCHOLOGY_PROFILE_SCHEMA` | Рефлексивная психологическая линза (`156` записей) | Архетипы, внутренние конфликты, защиты, тень, ресурсы, вопросы и `epistemicNote` |
| `Correspondence` | `CORRESPONDENCE_SCHEMA` | Типизированные соответствия (`501` запись, `oneOf`) | `hebrew_letter`, `tree_of_life_path` (только Старшие); `sephirah`, `astrological_decan` (только Младшие); `planetary`, `zodiac`, `elemental`, `numerological` |
| `NumerologyProfile` | `NUMEROLOGY_PROFILE_SCHEMA` | Нумерология 1–10 и редукции Старших | `targetType: card` проверяет существование карты; `targetType: number` проверяет `1..10` |
| `CourtRankProfile` | `COURT_RANK_PROFILE_SCHEMA` | Матрица Page/Knight/Queen/King | `asPerson`, `asEvent`, `asAdvice`, `maturityLevel`, `behaviorStyle`, `strengths`, `shadowPatterns` |
| `Source` | `SOURCE_SCHEMA` | 17 источников (`sourcesAndClaims.ts` & JSON-реестр) | `id`, `title`, `sourceType`, `license` (вывод в UI скрыт флагом `SHOW_PROVENANCE_UI = false`) |
| `Claim` | `CLAIM_SCHEMA` | 12 проверяемых утверждений | `origin`, `confidence`, обязательный непустой `sourceRefs` |
| `SpreadV4` | `SPREAD_V4_SCHEMA` | Каталог 39 раскладов (32 базовых + 7 расширения) в 13 категориях | `cardCount === positions.length`, уникальный `drawingOrder`, валидные `relationships` |
| `SolarModel` | `SOLAR_MODEL_SCHEMA` | Отдельная модель Соляра ARCANA | Строго `cardCount = 13`, `positions.length = 13`, `requiresBirthTimeOrPlace = false` |
| `SynthesisRule` | `SYNTHESIS_RULE_SCHEMA` | 94 декларативных правила (комбинации и AST) | `condition` проходит `validateAstNode` (глубина ≤ 5, узлы ≤ 25, непустые `and`/`or`) |
| `KnowledgePackageManifest` | `MANIFEST_SCHEMA` | Манифест пакета `4.2.0` | Список модулей, версий, счётчиков и локалей (`ru`, `uk`, `en`) |
