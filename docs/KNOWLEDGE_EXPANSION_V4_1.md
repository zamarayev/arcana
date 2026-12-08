# ARCANA — Knowledge Expansion v4.1

## 1. Назначение и аддитивная архитектура

Пакет расширения **Knowledge Expansion v4.1** аддитивно дополняет базу знаний `ARCANA Knowledge Package v4.0` за счёт 490 структурированных записей трактовок и 16 элементальных соответствий придворных карт Золотой Зари, не удаляя и не перезаписывая существующие сущности `v4.0`.

Основные файлы:

- `public/assets/aistudio/card_interpretation_supplement_3baf6760.json` — массив из 490 записей в формате `card-interpretation-supplement.schema_857d57de.json` (`"status": "populated_additive_v4_1"`).
- `public/assets/aistudio/card-interpretation-supplement.schema_857d57de.json` — строгая схема записи дополнения (`additionalProperties: false`, обязательные локали `ru`/`uk`/`en` для `meaning`, `provenance`, `editorialStatus`).
- `public/assets/aistudio/sources_registry_a386a6da.json` — реестр из 13 канонических источников (синхронизирован с `src/data/knowledge/sourcesAndClaims.ts`).
- `src/data/knowledge/supplementV41.ts` — типизированный адаптер загрузки и фильтрации (`buildSupplementInterpretations`).
- `src/data/knowledge/interpretationsV4.ts` — объединяет `BASE_INTERPRETATIONS_V4` (кураторский слой v4.0) и записи v4.1 строго без перезаписи ключей `${cardId}::${traditionId}::${orientation}`.
- `src/data/knowledge/correspondencesAndPsychology.ts` — добавлены 16 элементальных соответствий Book T для Придворных карт Золотой Зари (`corr-gd-court-elem-*`).
- `src/data/knowledge/traditionsAndDecks.ts` и `src/data/knowledge/spreadsV4.ts` — обновлены описания ограничений/источников традиций и `MANIFEST_V4` (`packageVersion: '4.1.0'`, модуль `supplement_v4_1`).

## 2. Покрытие традиций (до и после v4.1)

| Традиция | `supportsReversed` | До v4.1 (upright / rev) | Добавлено в v4.1 (up / rev) | Итого v4.1 (`getTraditionCoverage`) | Честные пробелы и ограничения |
|---|---|---|---|---|---|
| `arcana_editorial` | `true` | `78 full / 78 full` | `0 / 0` | `78 full / 78 full` | Базовая редакционная система ARCANA без изменений. |
| `rws` | `true` | `3 full / 0` | `75 / 78` | `78 full / 78 full` | Покрыты все 78 карт (прямые и перевёрнутые) по Waite (1910). |
| `golden_dawn` | `false` | `1 full, 61 partial / 0` | `77 / 0` | `78 full / 0` | 22 Старших, 4 Туза, 36 деканов (2–10) и 16 Придворных по Book T; перевороты отключены. |
| `thoth` | `false` | `2 full, 2 partial / 0` | `76 / 0` | `78 full / 0` | Все 78 карт по Crowley *The Book of Thoth* (Adjustment VIII, Lust XI, Disks, Tzaddi↔Heh); перевороты отключены. |
| `marseille` | `false` | `2 full / 0` | `20 / 0` | `22 full, 56 missing / 0` | Все 22 Старших Аркана; 56 Младших оставлены `missing` (история карточной игры XVII в. отделена от дивинации XVIII в.). |
| `etteilla` | `true` | `1 full / 0` | `15 / 16` | `16 full, 62 missing / 16 full` | Подтверждены #78 Шут (прям.+перев.) и 15 Старших Grand Etteilla с явными номерами и `editorialStatus: 'review'`; 6 карт Творения (`major_02`–`major_07`) и 56 Младших честно оставлены `missing`. |
| `french_occult` | `false` | `1 full / 0` | `21 / 0` | `22 full, 56 missing / 0` | Все 22 Старших с явным разделением схем Элифаса Леви (1854) и Папюса (1892); 56 Младших оставлены `missing`. |
| `jungian_lens` | `true` | `22 partial / 22 partial` | `56 / 56` | `78 partial / 78 partial` | Современная рефлексивная оптика для всех 78 карт (прям.+перев.), строго `partial` (`origin: 'editorial_interpretation'`, `confidence: 'medium'`), не приписывается К. Г. Юнгу и не является клинической диагностикой. |

## 3. Политика провенанса, изоляции и честных пробелов

1. **Никакого скрытого фолбэка**: исторические традиции и Юнгианская оптика не подставляют тексты `arcana_editorial` при отсутствии карты или неподдерживаемой перевёрнутой позиции (`status = 'missing'` или `'unsupported_reversal'`).
2. **Политика переворотов**: для `golden_dawn`, `marseille`, `thoth`, `french_occult` (`supportsReversed: false`) адаптер и сборка дополнения строго запрещают записи с `orientation: 'reversed'`.
3. **Разделение исторических пластов**:
   - **Marseille**: BNF 1639 (`src-marseille-bnf-1639`) и Dummett (1981) фиксируют историю карточной игры; гадательные аннотации фиксируются отдельно по Tourcaty 1734–1753 (`src-marseille-bnf-1734`) и Convers (`src-marseille-converse`).
   - **Etteilla**: в `notes` указаны оригинальный индекс Grand Etteilla (#1–#78) и французское название; неподтверждённые без сверки первоисточника 1783 года карты Творения не додумываются.
   - **French Occult**: различия между 21-й/0-й буквой у Леви и Папюса явно оговорены без ложного объединения в единый гадательный словарь.
   - **Jungian Lens**: использует только критически контекстуализированные источники (`src-jung-1959`, `src-neher-1996`), отражает современные метафоры саморефлексии и никогда не превышает статус `'partial'`.
4. **Book T Придворные соответствия**: в `correspondencesAndPsychology.ts` добавлены 16 элементальных соответствий (`Knight` = Огонь масти, `Queen` = Вода масти, `Prince` = Воздух масти, `Princess` = Земля масти), благодаря чему все 78 карт `golden_dawn` достигают статуса `'full'` в `evaluateInterpretationCompleteness`.
