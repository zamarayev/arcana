# ARCANA — Словарь данных (Knowledge Package v4.0)

Типы TypeScript определены в `src/domain/types/knowledge.ts`, а JSON Schema Draft 2020-12 — в `src/domain/schemas/knowledgeSchemas.ts`.

## 1. Основные сущности

| Сущность | Схема (`knowledgeSchemas.ts`) | Назначение | Ключевые инварианты |
|---|---|---|---|
| `TarotCardV4` | `TAROT_CARD_V4_SCHEMA` | Канонические 78 карт | `oneOf`: `MajorCardV4` (`number: 0..21`, запрещены `suit`/`rank`) vs `MinorCardV4` (`suit`, `rank`, `number: 1..14`) |
| `Tradition` | `TRADITION_SCHEMA` | 8 традиций Таро | Явные `supportsReversed`, `isPsychologicalLens`, `sourceRefs` |
| `Deck` | `DECK_SCHEMA` | 4 колоды/издания | `id`, `traditionId`, `creator`, `license` |
| `Interpretation` | `INTERPRETATION_SCHEMA` | Структурированные трактовки по традициям | Поля `meaning`, `light`, `shadow`, `motivation`, `fears`, `needs`, `resources`, `limitations`, `behavior`, `advice`, `warning`, `contexts`, `claimRefs`. Для `supportsReversed = false` ориентация `reversed` запрещена |
| `SymbolElement` | `SYMBOL_ELEMENT_SCHEMA` | Атомарная символика | `scope: deck_specific` обязан содержать валидный `deckId`; `visualObservation` и `interpretation` разделены |
| `PsychologyProfile` | `PSYCHOLOGY_PROFILE_SCHEMA` | Рефлексивная психологическая линза | Архетипы, внутренние конфликты, защиты, тень, ресурсы, вопросы и `epistemicNote` |
| `Correspondence` | `CORRESPONDENCE_SCHEMA` | Типизированные соответствия (`oneOf`) | `hebrew_letter`, `tree_of_life_path` (только Старшие); `sephirah`, `astrological_decan` (только Младшие); `planetary`, `zodiac`, `elemental`, `numerological` |
| `NumerologyProfile` | `NUMEROLOGY_PROFILE_SCHEMA` | Нумерология 1–10 и редукции Старших | `targetType: card` проверяет существование карты; `targetType: number` проверяет `1..10` |
| `CourtRankProfile` | `COURT_RANK_PROFILE_SCHEMA` | Матрица Page/Knight/Queen/King | `asPerson`, `asEvent`, `asAdvice`, `maturityLevel`, `behaviorStyle`, `strengths`, `shadowPatterns` |
| `Source` | `SOURCE_SCHEMA` | Источники без вымышленных URL/DOI | `id`, `title`, `sourceType`, `license` |
| `Claim` | `CLAIM_SCHEMA` | Проверяемость утверждений | `origin`, `confidence`, обязательный непустой `sourceRefs` |
| `SpreadV4` | `SPREAD_V4_SCHEMA` | Каталог 33 раскладов в 13 категориях | `cardCount === positions.length`, уникальный `drawingOrder`, валидные `relationships` |
| `SolarModel` | `SOLAR_MODEL_SCHEMA` | Отдельная модель Соляра ARCANA | Строго `cardCount = 13`, `positions.length = 13`, `requiresBirthTimeOrPlace = false` |
| `SynthesisRule` | `SYNTHESIS_RULE_SCHEMA` | Декларативные AST-правила | `condition` проходит `validateAstNode` (глубина ≤ 5, узлы ≤ 25, непустые `and`/`or`) |
| `KnowledgePackageManifest` | `MANIFEST_SCHEMA` | Манифест пакета v4.0.0 | Список модулей, версий и локалей (`ru`, `uk`, `en`) |
