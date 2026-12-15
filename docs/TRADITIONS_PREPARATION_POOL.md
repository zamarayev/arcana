# ARCANA — Пул подготовки дополнительных традиций (`BATCH 11.2`)

Статус документа: действующий регламент временного скрытия **6 дополнительных традиций** до завершения редакционной и юридической верификации (`SHOW_ADDITIONAL_TRADITIONS = false` в `src/domain/interpretationVisibility.ts`, решение [`D-006`](DECISIONS.md#d-006--пул-подготовки-дополнительных-традиций-batch-112)).

В публичном пользовательском интерфейсе активны только базовые системы из `PUBLIC_TRADITION_IDS = ['arcana_editorial', 'rws']`:
- **ARCANA** (`arcana_editorial`) — базовая психологически ориентированная редакционная система;
- **Classic RWS** (`rws`) — классическая система Райдера — Уэйта — Смит.

Все данные, типы, реестр источников (`SOURCES` / `CLAIMS`), валидатор целостности (`validateKnowledgePackageIntegrity`), движок AST-синтеза и уже сохранённые пользовательские настройки/исторические расклады сохранены в репозитории без удаления.

---

## 1. Статус традиций в пуле подготовки

Количества парных сочетаний приведены **после `BATCH 11.1`** (`public/assets/aistudio/card_combinations_bbc30f8f.json`, всего `60` записей):

| ID традиции | Название | Текущий статус | Тематические слои (v4.1 / v4.2) | Сочетания карт (после `BATCH 11.1`) | Состояние переворотов |
|---|---|---|---|---|---|
| `thoth` | Таро Тота (`Thoth`) | **скрыта, в подготовке** | `78` прямых (`156` перевёрнутых не поддерживаются) | `9` сольных (общих с базой: `0`) | `supportsReversed: false` |
| `golden_dawn` | Золотая Заря (`Golden Dawn`) | **скрыта, в подготовке** | `78` прямых (`156` перевёрнутых не поддерживаются) | `1` сольное (`combo-57`) + `3` общих с базой = `4` | `supportsReversed: false` |
| `french_occult` | Французская оккультная школа | **скрыта, в подготовке** | `22` Старших Аркана (`56` Младших отсутствуют) | `2` сольных + `1` общее с базой = `3` | `supportsReversed: false` |
| `jungian_lens` | Юнгианская оптика (`Archetypal Lens`) | **скрыта, в подготовке** | `78` карт (`partial` психологическая линза) | `3` сольных + `8` общих с `arcana_editorial` = `11` (`8` общих остаются доступными в базовой `ARCANA`) | `supportsReversed: true` |
| `marseille` | Марсельское Таро (`Marseille`) | **скрыта, в подготовке** | `22` Старших Аркана (`56` Младших отсутствуют) | `0` сольных + `1` общее с базой = `1` | `supportsReversed: false` |
| `etteilla` | Таро Эттейлы (`Etteilla`) | **скрыта, в подготовке** | `16` карт (`62` отсутствуют, статус `review`) | `1` сольное (общих с базой: `0`) | `supportsReversed: true` |

> Итого записей с одной дополнительной традицией после `BATCH 11.1`: **16** (`thoth`: `9`, `jungian_lens`: `3`, `french_occult`: `2`, `golden_dawn`: `1`, `etteilla`: `1`, `marseille`: `0`).

---

## 2. Известные проблемы и замечания по каждой традиции

### 2.1. `thoth` (Таро Тота)
- **Сочетания с прямыми ссылками/цитатами Кроули без первичной сверки:** `9` сольных сочетаний (`card_combinations_bbc30f8f.json`) содержат отсылки к цитатам и атрибуциям Алистера Кроули через `src-crowley-thoth-1944` без постраничной сверки с изданием *The Book of Thoth* (1944).
- Соответствия (`160` записей в `tradition_correspondences_19e65d7c.json`) и символика колоды Харрис (`deck_thoth_harris`) также требуют постраничной перепроверки перед публикацией.

### 2.2. `golden_dawn` (Золотая Заря)
- **Слияние дубля Регарди:** в `BATCH 10.2` дубликат `src-golden-dawn-regardie` объединён с `src-regardie-gd-1940` (`The Golden Dawn`, 1940), однако часть ссылок остаётся привязанной через *Book T* (`src-book-t-1912`, `342` ссылки). Необходимо сверить соответствие каждой группы записей конкретному первоисточнику (*Book T* vs том IV *The Golden Dawn*).
- Сольное сочетание `combo-v42-57-sixwands-sun` оставлено в `golden_dawn` из-за ссылки `pageOrSection` на атрибуцию Тиферет Золотой Зари, хотя основной текст сочетания нейтральный (требуется финальное редакторское решение).

### 2.3. `french_occult` (Французская оккультная школа)
- **Разделение объединённого источника Леви–Папюса:** в `BATCH 10.2` общая запись `src-french-occult-levi-papus` заменена на пару `['src-levi-1854', 'src-papus-1892']` в `44` записях. Требуется авторская атрибуция по главам: какие тезисы относятся к *Dogme et Rituel de la Haute Magie* Элифаса Леви (1854), а какие — к *Le Tarot des Bohémiens* Папюса (1892).
- Младшие Арканы (`56` карт) не заполнены.

### 2.4. `jungian_lens` (Юнгианская оптика)
- **Опосредованный первоисточник `src-jung-1959`:** *The Archetypes and the Collective Unconscious* К. Г. Юнга (CW 9.1) не содержит тарологических значений карт Таро; на этот источник (и вторичный `src-neher-1996`) приходится около `680` ссылок в тематических толкованиях и психопрофилях, а также все `11` юнгианских сочетаний (`8` общих с `arcana_editorial` + `3` сольных).
- Психопрофили Младших Арканов в `jungian_lens` имеют `editorialStatus: "review"`. Общие `8` сочетаний `["jungian_lens", "arcana_editorial"]` продолжают работать в базовой системе `ARCANA`, а `3` сольных скрыты вместе с традицией.

### 2.5. `marseille` (Марсельское Таро)
- **Проблема записи `src-marseille-converse` (`NEEDS_OWNER_DECISION` #7):**
  - неоднозначный идентификатор `"converse"` вместо общепринятого `"conver"` (Nicolas Conver);
  - смешанное указание авторства (`Historical Tarot de Marseille lineage (Conver / Camoin / Jodorowsky reference)`);
  - тип источника `historical_book` при наличии гравюрной/карточной колоды XVIII века (`167` ссылок в `thematic_interpretations`, `visual_symbolism` и `card_combinations`).
- Младшие Арканы (`56` карт) отсутствуют.

### 2.6. `etteilla` (Таро Эттейлы)
- **Высокие метки достоверности при незавершённой проверке:** запись `combo-v42-59-hangedman-sun-etteilla` указывает конкретные номера и карточные значения Эттейлы с `confidence: "high"` и `editorialStatus: "approved"`, хотя сама традиция находится в статусе `review`, а примечание `usage` у `src-etteilla-1783` прямо требует прямой сверки с оригинальной колодой/книгой (*Manière de se récréer avec le jeu de cartes nommées Tarots*).
- **Общий URL реестра:** ссылка источника `src-etteilla-1783` ведёт на главную страницу `https://gallica.bnf.fr/`, а не на конкретный манускрипт/том.
- Покрытие составляет `16` из `78` карт (`62` отсутствуют).

---

## 3. Общие замечания по всему пулу

1. **Неоткалиброванные `confidence` и `editorialStatus`:** у всех `60` записей `card_combinations_bbc30f8f.json` выставлены `confidence: "high"` и `editorialStatus: "approved"`, включая записи с опосредованными ссылками (`src-jung-1959`) и незавершённой исторической сверкой (`combo-v42-59-hangedman-sun-etteilla`).
2. **Неподтверждённые лицензии и правовой статус (`D-004`):** в данных сохраняются неподтверждённые строки `Public Domain (...)` и `CC BY-SA 4.0 (...)`, которые временно скрыты из пользовательского интерфейса флагом `SHOW_PROVENANCE_UI = false` до окончательного юридического решения владельца.
3. **Универсальные структурные формулировки в резюме синтеза:** для дополнительных традиций шаблонное резюме расклада (`synthesizeReading` → `summary`) по-прежнему использует общие структурные фразы ARCANA, а не аутентичную риторику конкретной школы (кроме текстов парных сочетаний и `closingGuidance`).

---

## 4. Архитектура скрытия (`SHOW_ADDITIONAL_TRADITIONS = false`)

- **Единый флаг и белый список:** `SHOW_ADDITIONAL_TRADITIONS = false` и `PUBLIC_TRADITION_IDS = ['arcana_editorial', 'rws'] as const` заданы в `src/domain/interpretationVisibility.ts` (реэкспорт в `src/components/InterpretationSettingsPanel.tsx`).
- **Очистка на всех входах (`sanitizeInterpretationConfig`):**
  - при выключенном флаге `baseInterpretationSystem` ограничивается `PUBLIC_TRADITION_IDS` (fallback `arcana_editorial`), `interpretationDisplayMode` принудительно становится `'primary'`, `enabledAdditionalTraditions` очищается в `[]`, а `standaloneTraditionId` сбрасывается в `undefined`;
  - применяется на всех точках загрузки и отображения (`storage.ts`, `encyclopediaReview.ts`, `App.tsx`, `InterpretationSettingsPanel.tsx`, `CardInterpretationBlocks.tsx`, `ReadingSynthesisPanel.tsx`, `EncyclopediaView.tsx`, `ProfileView.tsx`, `DailyView.tsx`, `SpreadsView.tsx`, `SolarView.tsx`).
- **Неразрушающее хранение:** ранее сохранённые пользовательские настройки дополнительных традиций в `IndexedDB` и `localStorage` **не удаляются и не перезаписываются** при чтении, экспорте или переключении доступных базовых систем (`ARCANA` ↔ `Classic RWS`).
- **Сохранность истории (`HistoryView`):** старые расклады с `interpretationSnapshots` и `synthesisSnapshot`, содержащими дополнительные традиции, продолжают отображаться в архиве без потери и обрезки данных.

---

## 5. Чеклист перед возвратом традиций (`SHOW_ADDITIONAL_TRADITIONS = true`)

Переключение `SHOW_ADDITIONAL_TRADITIONS` в `true` (по одной традиции или целиком) допускается только после выполнения всех пунктов:

- [ ] Завершена постраничная сверка первоисточников для открываемой традиции (включая конкретные ссылки Gallica/Archive.org для `src-etteilla-1783` и разделение тезисов `src-levi-1854` / `src-papus-1892`).
- [ ] Закрыта проблема `src-marseille-converse` (`id` `conver`/`converse`, авторство, `sourceType`, `NEEDS_OWNER_DECISION` #7).
- [ ] Проведена честная калибровка `confidence` (`high`/`medium`/`low`) и `editorialStatus` (`approved`/`review`) в `card_combinations_bbc30f8f.json` (особенно для `combo-59` и ссылок на `src-jung-1959`) и утверждено решение по `combo-57`.
- [ ] Адаптированы формулировки резюме синтеза (`summary`) для дополнительных традиций, чтобы не использовать структурные обороты ARCANA там, где заявлена отдельная школа.
- [ ] Закрыто юридическое решение `D-004` по лицензиям текстов (`CC BY-SA 4.0`, `Public Domain`), медиа-ассетов и аудиофайлов.
- [ ] Пройдены `npm run lint`, `npm test` (включая TZ-матрицу и тесты с `showAdditionalTraditions: true`), `npm run build` и `validateKnowledgePackageIntegrity` (`0` ошибок).
