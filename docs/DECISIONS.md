# Архитектурные и продуктовые решения ARCANA

Реестр зафиксированных решений владельца и открытых вопросов проекта.

---

## D-001 — Базовая реализация локального хранения, локализации и PWA в MVP

- **Дата:** 2026-12-06 (обновлено 2026-12-13)
- **Статус:** принято (в части PWA обновлено в PHASE 6B)
- **Контекст:** В исходной документации ориентирами указывались `Dexie.js`, `i18next` и `vite-plugin-pwa`. Изначально в прототипе были реализованы самописная обёртка IndexedDB (`src/infrastructure/storage.ts`), словарь переводов (`src/i18n/translations.ts`, `UI_COPY`) и ручной `public/sw.js` (4 URL). После разбиения бандла на lazy-чанки ручной `public/sw.js` перестал покрывать хешированные `.js`/`.css`/`.woff2` ассеты для офлайн-режима.
- **Решение:**
  - Для хранения и локализации сохранены компактные собственные модули без `Dexie.js` и `i18next`: `src/infrastructure/storage.ts` (управляемое соединение IndexedDB, резервный `localStorage`, автоматическая сверка `reconcileFallbackToIdb` и валидный батч-импорт JSON) и `src/i18n/translations.ts` (`UI_COPY`).
  - Для PWA-офлайна проект переведён с ручного `public/sw.js` (удалён) на `vite-plugin-pwa` / Workbox (`vite.config.ts`): в precache включены оболочка, `.js`, `.css` и локальные `.woff2` шрифты (`@fontsource/*`), а `.webp`-изображения карт кешируются по мере просмотра (`CacheFirst`, до 40 записей); добавлены растровые PNG-иконки `192x192`, `512x512`, `maskable` и `apple-touch-icon.png`. При регистрации очищается устаревший кеш `arcana-shell-v3`.
- **Последствия:**
  - В runtime-зависимостях по-прежнему минимум библиотек (`react`, `react-dom`, `lucide-react`, локальные шрифты `@fontsource/*`); `vite-plugin-pwa` размещён в `devDependencies`.
  - При каждом изменении схемы IndexedDB (`DB_VERSION`) и словаря `UI_COPY` сопровождение остаётся явным и типобезопасным, а прекеш-манифест Workbox обновляется автоматически при `npm run build`.

---

## D-002 — Языки приложения (`RU`, `UK`, `EN`)

- **Дата:** 2026-12-06 (обновлено 2026-12-13)
- **Статус:** обновлено по фактическому состоянию кода
- **Контекст:** В исходной концепции обязательными языками MVP указаны русский (`ru`) и украинский (`uk`), при этом английский (`en`) изначально предполагалось отложить. На практике в ходе внедрения Knowledge Package v4.0–v4.2 и доработок v2 английская локаль (`en`) была полностью реализована в интерфейсе (`UI_COPY`, переключатель в `Navigation.tsx` / `ProfileView.tsx`, локализованные базы данных и синтез раскладов) и покрыта автотестами на отсутствие кириллических утечек.
- **Решение:** Обязательным базовым ядром остаются `ru` и `uk` (без русских заимствований в `uk`), а фактический объём кодовой базы и тестов поддерживает три локали (`ru`, `uk`, `en`). Удаление или скрытие `en` перед публичным запуском остаётся на усмотрение владельца, но документация синхронизирована с реальным состоянием кода.
- **Последствия:**
  - Все основные экраны, энциклопедия 78 карт, 8 традиций, Соляр, ошибки/загрузки и демо-витрина магазина поддерживают `ru`, `uk` и `en` с автотестами изоляции локалей.

---

## D-003 — Облачная синхронизация и Supabase

- **Дата:** 2026-12-06 (обновлено 2026-12-13)
- **Статус:** открыто
- **Контекст:** В клиентском коде подготовлена локальная очередь операций (`sync_queue`, `SyncOperation`, поля `revision` и `deletedAt` tombstone), но серверная часть, авторизация, база PostgreSQL и RLS не реализованы.
- **Решение:** Синхронизация и интеграция с Supabase не начаты; решение о включении серверной синхронизации в MVP остаётся открытым и будет принято на этапе F. На текущем этапе работает только локальный режим (`IndexedDB` с резервным `localStorage`, сверкой при восстановлении `reconcileFallbackToIdb`, таблицей legacy-ID без загрузки тяжёлых JSON-чанков) и ручной экспорт/импорт в формате JSON с отчётом импортированных/пропущенных/ошибочных записей.
- **Последствия:**
  - Персональные данные пользователя хранятся исключительно на устройстве; настройка `syncEnabled` в профиле честно поясняет, что изменения лишь фиксируются в локальной очереди без сетевой отправки.
  - Подключение Supabase Auth, PostgreSQL, RLS и воркера синхронизации потребует отдельного согласования на этапе F.

---

## D-004 — Происхождение и лицензирование медиа-ассетов, текстов карт и источников

- **Дата:** 2026-12-06 (обновлено 2026-12-14 в `BATCH 10.1` и `BATCH 10.2`)
- **Статус:** открыто в части лицензий, аудио и `src-marseille-converse` (пункты UI-атрибуции, 15 скриншотов и дублей реестра источников закрыты)
- **Контекст:**
  - Активный фоновый аудиотрек — `public/audio/reiki.mp3`; прежний `public/audio/app_music3.mp3` отключён в `vite.config.ts` (`DISABLED_AMBIENT_TRACK_FILES`), но остаётся на диске.
  - Иллюстрации карт, обложки и символика хранятся в оригиналах `src/assets/images/` (`89` `.jpg`, включая `6` неиспользуемых файлов) и оптимизированных копиях `src/assets/images-webp/` (`83` `.webp`). `15` неиспользуемых `.jpg` скриншотов/исходников в `public/assets/aistudio/` (`7,178,677` B / `6.85 MB`) проверены на отсутствие ссылок по всему репозиторию (`0` совпадений) и удалены в `BATCH 10.1`.
  - В `src/data/tarotLibrary.ts`, `src/data/knowledge/sourcesAndClaims.ts` и `public/assets/aistudio/sources_registry_a386a6da.json` содержатся неподтверждённые строки `'Public Domain ...'` и `'CC BY-SA 4.0 ...'`, а часть URL в реестре источников требует верификации (поисковые URL `archive.org/search` и общая страница `gallica.bnf.fr`). Данные, типы, реестр и валидатор сохранены без изменений по лицензиям.
  - В `BATCH 10.2` из `SOURCES` и `sources_registry_a386a6da.json` (`20 → 17`) удалены три дубликата (`src-golden-dawn-regardie` → `src-regardie-gd-1940`, `src-jung-archetypes` → `src-jung-1959`, `src-french-occult-levi-papus` → `['src-levi-1854', 'src-papus-1892']`), поля `sourceType`/`title`/`author`/`date`/`publisher`/`url` в JSON-реестре выровнены по runtime `SOURCES` без изменения `license`, а `validateSourcesRegistryParity` расширен проверкой `sourceType`, `title`, `author`, `year`/`date` и `url`. Запись `src-marseille-converse` намеренно оставлена без изменений до решения владельца (`NEEDS_OWNER_DECISION` #7: опечатка `converse`/`conver` в `id`, смешанное авторство `Conver / Camoin / Jodorowsky` и тип `historical_book`).
- **Решение:** Правовые формулировки и внешние медиа-лицензии **не утверждены и не изменялись задним числом**. По решению владельца (`BATCH 10.1`) весь пользовательский UI-вывод происхождения, редакционного статуса, уровня надёжности, утверждений (`claims`), источников и атрибуции скрыт единым флагом `SHOW_PROVENANCE_UI = false` (`src/components/ProvenanceFooter.tsx`), а `15` неиспользуемых `.jpg` в `public/assets/aistudio/` удалены:
  - `src/components/ProvenanceFooter.tsx` — при `SHOW_PROVENANCE_UI = false` компонент возвращает `null` (скрыты происхождение, `editorialStatus`, `confidence`, раздел/страница и раскрываемый список `Источники (N)` в `CardInterpretationBlocks.tsx`, `ReadingSynthesisPanel.tsx` и секциях `EncyclopediaView.tsx`); ранее также замаскированы `src.license` и `<a href={src.url}>`.
  - `src/views/EncyclopediaView.tsx` — под тем же флагом `useShowProvenanceUi()` закрыт нижний блок «Источник и лицензия» (`selectedCard.sourceAttribution`, `selectedCard.license`), кнопка «Источники и проверяемость (N)», список `provenance.claims` и `provenance.sources`.
  - `src/views/SpreadsView.tsx` — под флагом `useShowProvenanceUi()` закрыт вывод `activeSpread.sourceAttribution` (идентификаторы источников в шапке расклада).
  - Непровенансные дисклеймеры и структурные подписи (`interactionLabel` в `ReadingSynthesisPanel.tsx`, `wellbeingDisclaimer`, дисклеймер Соляра, неклиническая заметка `psychology.epistemicNote` и бейджи полноты секций) оставлены видимыми.
- **Последствия:**
  - Пункты по `15` неиспользуемым `.jpg` в `public/assets/aistudio/` и дедупликации/выравниванию реестра источников (`#6`, `#8`, `20 → 17` записей) закрыты.
  - До окончательного закрытия `D-004` лицензии текстов в данных (`CC BY-SA 4.0` vs закрытая формулировка vs иной выбор), статус `reiki.mp3` / `app_music3.mp3`, права на сгенерированные изображения и канонизация `src-marseille-converse` (`#7`) требуют подтверждения владельца; публикация в прод блокируется до закрытия проверки прав.

---

## D-005 — Открытые продуктовые и инфраструктурные решения (`PHASE 3–8`)

- **Дата:** 2026-12-13 (обновлено 2026-12-14 в `BATCH 10.2`, `BATCH 10.3` и `BATCH 11.1`)
- **Статус:** открыто (частично закрыты пп. 4 и 5; зафиксировано в `docs/ARCANA_CORRECTION_PROGRESS.md`)
- **Открытые пункты для решения владельца:**
  1. **Витрина магазина (`src/data/shop.ts`, `src/views/ShopView.tsx`):** все ссылки `example.org` удалены; карточки оформлены как честная некликабельная демо-витрина с бейджем «Демо» и подписью «Пример продавца» до получения реальных URL мастерских.
  2. **Два lockfile (`package-lock.json` и `bun.lock`):** `package-lock.json` синхронизирован для воспроизводимого `npm ci` в CI; исходный `bun.lock` сохранён без удаления до решения владельца о едином менеджере пакетов.
  3. **Соляр 29 февраля (`feb29Policy`):** в `src/domain/solar.ts` и `SolarView.tsx` поддержан переключатель `'march-1'` (по умолчанию) / `'feb-28'`, требует финального утверждения продуктового правила владельцем.
  4. **Дополнительные традиции в синтезе раскладов (`RESOLVED_LOCAL` в `BATCH 10.3`):** открыт синтез и парные сочетания для всех 6 дополнительных традиций (`thoth`, `golden_dawn`, `french_occult`, `jungian_lens`, `marseille`, `etteilla`, включая `21` ранее недоступную запись из `card_combinations_bbc30f8f.json`). В режиме `comparison` сочетания подключённых дополнительных традиций выводятся отдельным блоком `additionalCombinations` с явной меткой традиции (`Традиция: ...`), не смешиваются с `primary`-резюме; в режиме `additional_only` синтез выполняется непосредственно в выбранной дополнительной традиции с явной меткой активной традиции в шапке и на карточках, соблюдением `supportsReversed=false` (прямые оценки и пустые `orientationInteractions`) и без автоподстановки прозы ARCANA на незаполненных слотах.
  5. **Записи `10, 12, 13, 44, 53, 57` в `card_combinations_bbc30f8f.json` (`ЗАКРЫТ` в `BATCH 11.1`):**
     - `combo-v42-10-wheel-justice` (`marseille`): добавлены `'rws'` и `'arcana_editorial'` в `traditionIds`, исходная `'marseille'` сохранена (тексты, `provenance`, `confidence`, `editorialStatus` не менялись).
     - `combo-v42-12-judgement-world` (`french_occult`): добавлены `'rws'` и `'arcana_editorial'` в `traditionIds`, исходная `'french_occult'` сохранена (тексты, `provenance`, `confidence`, `editorialStatus` не менялись).
     - `combo-v42-13-magician-acewands` (`golden_dawn`): добавлены `'rws'` и `'arcana_editorial'` в `traditionIds`, исходная `'golden_dawn'` сохранена (тексты, `provenance`, `confidence`, `editorialStatus` не менялись).
     - `combo-v42-44-sevenwands-ninewands` (`golden_dawn`): добавлены `'rws'` и `'arcana_editorial'` в `traditionIds`, исходная `'golden_dawn'` сохранена (тексты, `provenance`, `confidence`, `editorialStatus` не менялись).
     - `combo-v42-53-fivewands-justice` (`golden_dawn`): добавлены `'rws'` и `'arcana_editorial'` в `traditionIds`, исходная `'golden_dawn'` сохранена (тексты, `provenance`, `confidence`, `editorialStatus` не менялись).
     - `combo-v42-57-sixwands-sun` (`golden_dawn`): оставлена только в `'golden_dawn'` (раздел `pageOrSection` ссылается на атрибуцию Тиферет Золотой Зари; текст нейтральный — при необходимости смены атрибуции возможно отдельное решение владельца).
  6. **`confidence: "high"` и `editorialStatus: "approved"` у всех 60 записей `card_combinations_bbc30f8f.json`:** включая `combo-v42-59-hangedman-sun-etteilla` (при предупреждении о сверке с оригиналом в `src-etteilla-1783` и общем статусе `review` для традиции Etteilla) и записи со ссылкой на `src-jung-1959` (в реестре описан как психологическая оптика без прямых значений Таро); требуется решение владельца о понижении до `medium`/`review`.
  7. **Запись `src-marseille-converse` (`SOURCES` / `sources_registry_a386a6da.json`):** оставлена без изменений в `BATCH 10.2` (опечатка/неоднозначность `"converse"` vs `"conver"` в `id`, смешанное авторство `Conver / Camoin / Jodorowsky` и тип `historical_book`); требует отдельного решения владельца.

---

## D-006 — Пул подготовки дополнительных традиций (`BATCH 11.2`)

- **Дата:** 2026-12-15
- **Статус:** принято (`COMPLETED_LOCAL` в `BATCH 11.2`; возврат традиций — по отдельному чеклисту)
- **Контекст:** В ходе аудитов `PHASE 2–5` и `BATCH 10.2–11.1` подтверждено, что 6 дополнительных традиций (`thoth`, `golden_dawn`, `french_occult`, `jungian_lens`, `marseille`, `etteilla`) имеют незакрытые редакционные и источниковедческие замечания (включая `src-marseille-converse`, `combo-59` / `src-etteilla-1783`, `src-jung-1959`, незавершённую сверку цитат Кроули, разделение Леви/Папюса, неполное покрытие Младших Арканов и неоткалиброванные метки `confidence`/`editorialStatus`). При этом от владельца требуется не удалять уже созданные базы знаний, валидатор и логику синтеза, а скрыть дополнительные традиции из активного интерфейса как «пул подготовки».
- **Решение:**
  - В `src/domain/interpretationVisibility.ts` введены единый флаг `SHOW_ADDITIONAL_TRADITIONS = false`, белый список публичных систем `PUBLIC_TRADITION_IDS = ['arcana_editorial', 'rws'] as const` и функция `sanitizeInterpretationConfig(config, options?)`, принудительно возвращающая при выключенном флаге `interpretationDisplayMode: 'primary'`, пустой `enabledAdditionalTraditions: []`, `standaloneTraditionId: undefined` и `baseInterpretationSystem` строго из `PUBLIC_TRADITION_IDS` (fallback `'arcana_editorial'`).
  - Санитизация применена на всех точках чтения настроек, обзора энциклопедии, экранов и панелей (`storage.ts`, `encyclopediaReview.ts`, `App.tsx`, `InterpretationSettingsPanel.tsx`, `CardInterpretationBlocks.tsx`, `ReadingSynthesisPanel.tsx`, `EncyclopediaView.tsx`, `ProfileView.tsx`, `DailyView.tsx`, `SpreadsView.tsx`, `SolarView.tsx`).
  - В настройках отображается только блок выбора базовой системы (`ARCANA` / `Classic RWS`); блоки режима отображения и выбора 6 дополнительных традиций скрыты.
  - Ранее сохранённые настройки дополнительных традиций в `IndexedDB` и `localStorage` **не удаляются и не перезаписываются**; сохранённые исторические расклады в `HistoryView.tsx` продолжают отображать свои сохранённые снимки (`interpretationSnapshots` и `synthesisSnapshot` с `isHistoricalSnapshot`) без обрезки.
  - Все JSON-модули, типы (`knowledge.ts`), `SOURCES`/`CLAIMS`, валидатор `integrityValidator.ts` и движок `synthesizeReading` сохранены без изменений.
- **Условия возврата (переход к `SHOW_ADDITIONAL_TRADITIONS = true`):** детальный реестр состояния, известных замечаний и чеклист разблокировки зафиксированы в [`docs/TRADITIONS_PREPARATION_POOL.md`](TRADITIONS_PREPARATION_POOL.md).

