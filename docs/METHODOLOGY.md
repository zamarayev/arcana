# ARCANA — Методология Knowledge Package v4.2

## 1. Восемь традиций и политика перевёрнутых карт

Модуль `src/data/knowledge/traditionsAndDecks.ts` задаёт восемь раздельных традиций Таро, не смешиваемых в один текст:

| ID | Название | Категория | `supportsReversed` | Примечание |
|---|---|---|---|---|
| `arcana_editorial` | ARCANA Editorial | `editorial_system` | `true` | Базовая редакция на основе `tarot-library-arcana.json` и `ARCANA_Module_Data` |
| `rws` | Rider–Waite–Smith | `historical_tarot` | `true` | Классическая символика 1909–1910 гг. (Сила VIII, Справедливость XI) |
| `golden_dawn` | Hermetic Order of the Golden Dawn | `esoteric_order` | `false` | Справедливость VIII (Lamed), Сила XI (Teth), Император Heh, Звезда Tzaddi, деканы 2–10 |
| `marseille` | Tarot de Marseille | `historical_tarot` | `false` | Геометрия числовых мастей, визуальные линии взгляда |
| `thoth` | Thoth (Crowley / Harris) | `esoteric_order` | `false` | Adjustment VIII, Lust XI; перестановка Tzaddi (Император) ↔ Heh (Звезда) |
| `etteilla` | Система Эттейлы | `historical_tarot` | `true` | Историческая гадательная традиция XVIII века (отделена от Леви/Папюса) |
| `french_occult` | Французская оккультная школа | `esoteric_order` | `false` | Линия Леви и Папюса (в т.ч. Шут/Шин в схеме Папюса) |
| `jungian_lens` | Юнгианская оптика | `psychological_lens` | `false` | Рефлексивная архетипическая рамка (не клинический инструмент) |

Для традиций с `supportsReversed: false` (`golden_dawn`, `marseille`, `thoth`, `french_occult`, `jungian_lens`) в `src/data/knowledge/interpretationsV4.ts` **не создаются** записи с `orientation = 'reversed'`. При вызове адаптера `getInterpretation` для перевёрнутой карты в такой традиции возвращается `reversalUnsupported: true`, а интерфейс показывает явное предупреждение (`reversalUnsupportedBanner`).

## 2. Эзотерические, нумерологические и психологические слои

- **Старшие Арканы (`EXPANSION_MAJOR_ESOTERIC`)**: буква иврита, путь на Древе Жизни, юнгианский архетип, теневой аспект и тайминг (`src/data/knowledge/expansionModule.ts`).
- **Нумерология (`NUMEROLOGY_PROFILES`)**: числовые архетипы 1–10 для Младших Арканов и нумерологические редукции для Старших (`src/data/knowledge/correspondencesAndPsychology.ts`).
- **Матрица Придворных карт (`COURT_RANK_PROFILES`)**: Page, Knight, Queen, King в ролях `asPerson`, `asEvent`, `asAdvice`, а также стиль поведения, сильные стороны и теневые паттерны.
- **Психологический профиль (`PSYCHOLOGY_PROFILES`)**: структурирован исключительно как метафорическая модель саморефлексии с явной эпистемической пометкой (`epistemicNote`).

## 3. Соляр ARCANA (13 карт) и отличие от астрологического соляра

Отдельная сущность `SOLAR_MODEL_V4` (`id: 'solar-arcana-13'`) моделирует персональный год от дня рождения до следующего дня рождения:

- 1 центральная карта года + 12 персональных месяцев (`src/domain/solar.ts`, отсчёт от локальной календарной даты устройства с политикой `feb29Policy`).
- Не требует времени и места рождения (`requiresBirthTimeOrPlace: false`).
- Чётко отделена от 13-карточного расклада «Солярный год (12 астрологических домов)» (`spread-solar-year`) в каталоге раскладов.

## 4. Декларативный AST-синтез

Движок `src/engine/synthesis/astSynthesis.ts` вычисляет комбинации и системные правила (`SYNTHESIS_RULES_V4`) без `eval` и произвольного кода:

- Белый список операторов: `and`, `or`, `not`, `eq`, `neq`, `gte`, `lte`, `gt`, `lt`, `in`, `contains_card`, `has_pair`.
- Белый список полей фактов: `cardCount`, `majorCount`, `minorCount`, `reversedCount`, `uprightCount`, `fireCount`, `waterCount`, `airCount`, `earthCount`, `missingElementCount`, `courtCount`, `repeatedRankMax`, `hasSequentialNumbers`, `context`, `traditionId`, `cards`, `suitsPresentCount`.
- Строгие ограничения: `MAX_AST_DEPTH = 5`, `MAX_AST_NODES = 25`, запрет пустых `args` в `and`/`or`.
- Интегрируется в `synthesizeReading` (`src/domain/synthesis.ts`) вместе с правилами `elementalDignities` (включая слепые зоны отсутствующих стихий), `majorArcanaRatio` (`0`, `1-2`, `3+`) и локальным текстовым шаблоном `aiSynthesisPrompt` (без внешних AI-вызовов).
