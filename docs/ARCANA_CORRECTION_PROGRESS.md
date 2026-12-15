# ARCANA — Master Correction Task v2 Progress Ledger

- **Task Protocol:** `ARCANA — MASTER CORRECTION TASK v2`
- **Reference Baseline Commit (Owner-Stated):** `5386902a9e70088fab196d6b7c580cfd89290a28` (`zamarayev/arcana`, branch `main`)
- **Actual Workspace HEAD Check:** `HEAD: NOT_VERIFIABLE` (`.git` directory is absent in the Google AI Studio container `/app/applet`; `git rev-parse HEAD` cannot verify a local commit object).
- **Start Date:** `2026-12-11` (Updated to `v2` protocol: `2026-12-12`)
- **Current Phase:** `BATCH 11.2 — Additional Traditions Preparation Pool Gating` (`COMPLETED_LOCAL`)
- **Current Batch:** `BATCH 11.2` (`COMPLETED_LOCAL` — added `SHOW_ADDITIONAL_TRADITIONS = false` & `PUBLIC_TRADITION_IDS = ['arcana_editorial', 'rws']` + `sanitizeInterpretationConfig` across all read/UI paths without touching data/types/registry/validator/synthesis or wiping saved IDB/`localStorage` prefs, preserved `HistoryView` historical snapshots, added `docs/TRADITIONS_PREPARATION_POOL.md`, `DECISIONS.md` `D-006`, `README.md`, `VALIDATION_REPORT.md`, `6` new tests (`161/161`), verified across `lint`, `vitest` 3 TZs, `build`)
- **Allowed Statuses:** `NOT_STARTED` | `IN_PROGRESS` | `COMPLETED_LOCAL` | `NEEDS_REVIEW` | `NEEDS_OWNER_DECISION` | `BLOCKED` | `PUBLISHED`

> **Note on Prior Local Edits (`v1` -> `v2` Transition):** Before `MASTER CORRECTION TASK v2` was issued, prior local edits had already been applied to `card_combinations_bbc30f8f.json`, `synthesisRules.ts`, `v42Loaders.ts`, `astSynthesis.ts`, `ReadingSynthesisPanel.tsx`, `sources_registry_a386a6da.json`, `integrityValidator.ts`, `storage.ts`, `App.tsx`, `translations.ts`, and test files. Under `v2` protocol, every defect hypothesis has been re-verified against the **actual current workspace files**, preserving valid prior local fixes while scheduling every remaining `v2` requirement across `PHASE 1–9`.

---

## 1. Master Phase Tracker (`v2`)

| Phase | Name | Priority | Status | Notes |
|---|---|---|---|---|
| PHASE 0 | Инвентаризация, CI, Lockfile и Baseline | CRITICAL | `COMPLETED_LOCAL` | `.github/workflows/ci.yml` + `package-lock.json` created; baseline `RUN` verified. |
| PHASE 1 | Надёжность локального хранилища (`storage.ts` + `fake-indexeddb`) | CRITICAL | `COMPLETED_LOCAL` | `Batch 1.1–1.2` (`COMPLETED_LOCAL`): `(a)–(g)` resolved, IDB write fallback recovery, conflict-safe batch `importLocalData`, `fake-indexeddb` integration suite (`12` storage tests). |
| PHASE 2 | Единый реестр источников и строгая валидация | HIGH | `COMPLETED_LOCAL` | `Batch 2.1` (`COMPLETED_LOCAL`): stripped ungrounded `supports`/`usage`/date prose from the `7` added registry sources, enforced bidirectional URL parity & empty-title validation, verified `20/20` parity across all JSON modules; `4` follow-up registry items logged under `NEEDS_OWNER_DECISION`. |
| PHASE 3 | Изоляция традиций в `card_combinations` и синтезе | HIGH | `COMPLETED_LOCAL` | `Batch 3.1` (`COMPLETED_LOCAL`): verified `60/60` v4.2 combinations (0 self-pairs, 0 empty contexts, 0 duplicate pairs per tradition, 0 cross-tradition source/lexical leaks) + exhaustive AST/engine tests; `3` follow-up `card_combinations` items logged under `NEEDS_OWNER_DECISION`. |
| PHASE 4 | Исправление календарной границы Соляра (Local vs UTC + TZ CI) | HIGH | `COMPLETED_LOCAL` | `Batch 4.1` (`COMPLETED_LOCAL`): `solar.ts` reads local calendar date (`getFullYear/Month/Date`) for `referenceDate`, `SolarView.tsx` keys cycle by local day, `solar.test.ts` (`7` tests) + full suite (`123/123`) verified under default TZ, `Pacific/Kiritimati`, and `America/Los_Angeles`; TZ checks added to CI. |
| PHASE 5 | Прослеживаемость (`provenance`, `confidence`, `sourceRefs`) в UI + i18n | MEDIUM | `COMPLETED_LOCAL` | `Batch 5.1–5.2` (`COMPLETED_LOCAL`): `ProvenanceFooter.tsx` + localized `confidence` + expandable `sourceRefs`; per Mini-Batch 5.2, `src.license` and `<a href={src.url}>` links are hidden in `ProvenanceFooter.tsx` (`SOURCES` untouched) pending owner decisions #11–#12 (`124/124` tests). |
| PHASE 6A | Измерение бандла и план оптимизации (без переписывания) | HIGH | `COMPLETED_LOCAL` | `Batch 6A.1` (`COMPLETED_LOCAL`): measured exact `dist/` (`106.36 MB`), JS (`8.05 MB` / `1.73 MB` gzip), `public/assets/aistudio/` (`14.60 MB`), `src/assets/images/` (`87.75 MB`), Google Fonts CDN, SVG-only manifest, and 4-URL `sw.js`; documented `PHASE 6B` plan awaiting owner approval. |
| PHASE 6B | Code Splitting, WebP, Fonts, PWA Icons & Offline-First `sw.js` | HIGH | `COMPLETED_LOCAL` | `Batch 6B.1–6B.4` + `6B.3a` + `6B.4a` (`COMPLETED_LOCAL`): `83` WebP (`-89.8%`, originals intact); `7` lazy routes via `lazyWithRetry`; async knowledge loaders; local `@fontsource` fonts; `4` PNG PWA icons + install UI; Workbox `sw.js` (`50` precache shell/JS/CSS/woff2 + `40` `.webp` runtime cache) + stale `arcana-shell-v3` cache cleanup (`try/catch`), `devOptions` disabled, `vite-plugin-pwa` moved to `devDependencies`, `package-lock.json` synced (`bun.lock` retained `NEEDS_OWNER_DECISION`); pruned duplicate JSON/MD in `dist/assets/aistudio/` (`dist/` `106.36 -> 27.37 MB`). |
| PHASE 7 | Контрастность (360–390px) и честная демо-витрина (`example.org`) | MEDIUM | `COMPLETED_LOCAL` | `PHASE 7` + `Mini-Batch 7a` (`COMPLETED_LOCAL`): removed all `example.org` URLs & clickable anchor buttons from `shop.ts`/`ShopView.tsx` into an explicit RU/UK/EN non-clickable demo showcase with visible `"Демо"`/`"Demo"` badges and `"Пример продавца"`/`"Приклад продавця"`/`"Example seller"` labels (`shop.ts` untouched); eliminated all `12` low-contrast `placeholder-[#77718D]` and `#77718D` text occurrences (`-> #AAA5B8` / `#9D97B0`, >= 4.5:1 WCAG AA); fixed `360–390px` mobile hero flex layout (`HomeView.tsx`), outer gutters (`App.tsx`), header/bottom nav spacing (`Navigation.tsx`, `PWAInstallButton.tsx`), and `min-h-[44px]` touch targets (`13/13` test files, `150/150` tests). |
| PHASE 8 | Синхронизация документации и лицензий (`D-002`, `D-004`, specs) | LOW | `COMPLETED_LOCAL` | `PHASE 8` (`COMPLETED_LOCAL`): synced `README.md`, `CLAUDE.md`, `docs/README.md`, `docs/DECISIONS.md` (`D-001..D-005`), `docs/SOURCES_AND_LICENSES.md` (all `20/20` sources & `12/12` claims), `docs/ARCHITECTURE.md`, `docs/TECHNICAL_SPEC.md`, `docs/ROADMAP.md`, `docs/DESIGN_SYSTEM.md`, `docs/UX_DESIGN.md`, `docs/CONTENT_MODEL.md`, `docs/DATA_DICTIONARY.md`, `docs/METHODOLOGY.md`, `docs/MIGRATION_GUIDE.md`, `docs/VALIDATION_REPORT.md`, `docs/CHANGELOG.md`, and `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md` (Section 8) with codebase reality while keeping `D-004` open for owner decision. |
| PHASE 9 | Финальная проверка и полный Audit Report | FINAL | `COMPLETED_LOCAL` | Final end-to-end verification across `npm ci --dry-run`, `npm run lint` (`0` errors), `npm test` (`13/13` suites, `153/153` tests across default TZ, `Pacific/Kiritimati`, `America/Los_Angeles`), `npm run build` (`dist/` `27.37 MB`, entry `743.00 kB`, `50` precache entries), `LazyViewBoundary` prod hotfix, and `EncyclopediaView` `D-004` UI masking; `14` owner-decision items logged cleanly. |

---

## 2. Phase 0 — Factual Baseline & Environment Audit (`RUN` Results)

### 2.1 Environment & Filesystem Facts
- **HEAD:** `HEAD: NOT_VERIFIABLE` (no `.git` directory in container).
- **CI Workflow:** Created `.github/workflows/ci.yml` (`actions/checkout@v4`, Node.js `22`, `npm ci`, `npm run lint`, `npm test`, `npm run build`).
- **Lockfiles:** `bun.lock` (`47,678` bytes) existed; `package-lock.json` (`39,032` bytes) generated cleanly via `npm install --package-lock-only --no-audit --no-fund`. No `server.ts` exists (`package.json` `"dev"` runs `vite --host 0.0.0.0 --port 3000`).
- **Test Discovery (`vitest run`):** Found **9** test files in `src/` and executed all **9** (`100%` coverage of test files):
  1. `src/domain/backgrounds.test.ts` (`4` tests)
  2. `src/domain/historyDelete.test.ts` (`3` tests)
  3. `src/domain/interpretationSystem.test.ts` (`43` tests)
  4. `src/domain/pinchZoom.test.ts` (`2` tests)
  5. `src/domain/solar.test.ts` (`5` tests)
  6. `src/domain/swipe.test.ts` (`6` tests)
  7. `src/domain/synthesis.test.ts` (`6` tests)
  8. `src/infrastructure/storage.test.ts` (`6` tests)
  9. `src/validation/knowledgePackage.test.ts` (`35` tests)
- **v4.2 JSON Assets (`public/assets/aistudio/`):** `thematic_interpretations_7c12996e.json` (`4.0M`), `visual_symbolism_365cbf43.json` (`656K`), `psychology_profiles_01325e62.json` (`888K`), `tradition_correspondences_19e65d7c.json` (`331K`), `card_combinations_bbc30f8f.json` (`102K`), `sources_registry_a386a6da.json` (`13K`), `manifest_e8d6705c.json` (`packageVersion: "4.2.0"`). Runtime `MANIFEST_V4` (`src/data/knowledge/spreadsV4.ts`) matches `4.2.0` (`3424 / 334 / 134 / 262 / 60`).

### 2.2 Baseline Commands (`RUN`)
| Command | Status | Exit Code | Factual Output |
|---|---|---:|---|
| `npm run lint` (`tsc --noEmit`) | `RUN` | `0` | `0` TypeScript errors. |
| `npm test` (`vitest run`) | `RUN` | `0` | **9 test files passed (9/9), 114 tests passed (114/114)** in `7.14s`. |
| `npm run build` (`vite build`) | `RUN` | `0` | Built `1729` modules in `5.45s`. Main JS chunk `dist/assets/index-4IyBBjov.js` = `8,039.89 kB` (`1,724.59 kB` gzip); CSS = `46.50 kB` (`8.83 kB` gzip); Vite large-chunk warning (>500 kB); `78+` card/shop/solar JPEGs (`748 kB–1,557 kB`). |
| TZ Vitest (`TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`) | `NOT_RUN` | — | Scheduled for `PHASE 4` after fixing `solar.ts` local timezone handling and adding TZ matrix to CI. |

---

## 3. Verification of `v2` Defect Hypotheses Against Actual Current Code

| ID / Phase | Defect Hypothesis from Task `v2` | Verdict on Current Workspace | Factual Evidence |
|---|---|---|---|
| **P0-1** | `.github/` and `package-lock.json` missing | `CONFIRMED` | Both absent at start of Phase 0; created `.github/workflows/ci.yml` and `package-lock.json`. |
| **P1-(a)** | `onabort` unhandled in `storage.ts` IDB writes | `NOT_REPRODUCED` | Already fixed locally prior to `v2` (`tx.onabort` rejects with `StorageError` in `saveSettings`, `upsertReading`, `wipeAllLocalData`). |
| **P1-(b)** | `tx.onerror` calls `resolve()` on writes | `NOT_REPRODUCED` | Already fixed locally prior to `v2` (`tx.onerror` rejects with `StorageError`). |
| **P1-(c)** | `loadReadings`/`loadSettings` fail without fallback recovery or `try/catch` around `db.transaction` | `NOT_REPRODUCED` | Already fixed locally prior to `v2`; `try/catch` calls `resolveFallback`. |
| **P1-(d)** | Opens a fresh IDB connection per call and never closes (`db.close()`) | `COMPLETED_LOCAL` (`Batch 1.1`) | Managed singleton connection (`openDatabase` reuses active handle for current `indexedDB` factory, deduplicates concurrent opens, closes on `onversionchange` / `wipeAllLocalData` / `closeDatabaseConnection()`); `importLocalData` uses single batch transaction `upsertReadingsBatch`. |
| **P1-(e)** | Uncaught exception inside `req.onsuccess` leaves Promise unresolved | `COMPLETED_LOCAL` (`Batch 1.1`) | Wrapped `req.onsuccess` bodies (`loadSettings`, `loadReadings`, `loadSyncQueueCount`, `readIdbSnapshot`) in `try/catch` settling via `resolveFallback(err)` before setting `settled = true`. |
| **P1-(f)** | `importLocalData`: validates only `app`/`Array.isArray`, doesn't check `createdAt`, overwrites newer readings, returns imprecise count | `COMPLETED_LOCAL` (`Batch 1.2`) | Added `isValidImportReading` (`id`, non-empty `cards` with `cardId`, `createdAt` timestamp check), conflict-safe merge against existing readings & tombstones (`pickNewerReading`), and structured `{ readingsCount, importedCount, skippedCount, failedCount, settings }` surfaced in `ProfileView.tsx` (`RU/UK/EN`). |
| **P1-(g)** | Fallback `localStorage` data written while IDB failed is never synced back into IDB when IDB recovers | `COMPLETED_LOCAL` (`Batch 1.1`) | Added `reconcileFallbackToIdb` (merges readings by `id`, higher `revision`, newer `updatedAt`, preserving tombstones; merges `syncQueue` & `settings`; clears `localStorage` fallback only inside `tx.oncomplete`); failed IDB writes fall back to `localStorage` and throw `StorageError` only if fallback also fails. |
| **P1-UI** | Honest `syncEnabled` status across RU/UK/EN + `fake-indexeddb` tests | `COMPLETED_LOCAL` (`Batch 1.2`) | Verified `syncExplanation`/`syncQueueHint` across RU/UK/EN; installed `fake-indexeddb` (`devDependencies`) and added real `IDBFactory` integration tests. |
| **P2-1** | `sources_registry_a386a6da.json` (`13`) vs `SOURCES` (`20`) parity + metadata fabrication guard | `COMPLETED_LOCAL` (`Batch 2.1`) | Cleaned the `7` added entries in `sources_registry_a386a6da.json` to keep strictly runtime `SOURCES`/`CLAIMS`/`TRADITIONS`-grounded fields (`author`, `title`, `date`, `publisher`, `traditions`, `sourceType`, `license`), removing synthetic `supports`/`usage` prose and invented URLs; tightened `validateSourcesRegistryParity` for bidirectional URL matching. |
| **P2-2** | `integrityValidator.ts` gaps (`curated_combination`, AST refs, `applicableTraditions`, `contextProvenance`) | `NOT_REPRODUCED` | Already enforced locally (`v42Loaders.ts` loads 100% of v4.2 module records `3424/334/134/262/60`, and `integrityValidator.ts` validates all provenance, AST card refs, `applicableTraditions`, `applicableContexts`, and `contextProvenance`). |
| **P3-1** | Cross-tradition leakage in 60 `card_combinations` + engine + `ReadingSynthesisPanel` | `COMPLETED_LOCAL` (`Batch 3.1`) | Verified all `60` v4.2 records (`0` self-pairs, `0` empty contexts, `0` duplicate pairs per tradition, `0` source/lexical cross-tradition leaks), added exhaustive `60`-combo AST reachability & isolation tests in `src/domain/synthesis.test.ts`, and formally logged additional-tradition synthesis support (`thoth`, `etteilla`, `golden_dawn`, `marseille`, `french_occult`, `jungian_lens`) under `NEEDS_OWNER_DECISION`. |
| **P4-1** | `computeSolarCycle` uses `getUTCFullYear/Month/Date` instead of local calendar date when defaulting to `new Date()` | `COMPLETED_LOCAL` (`Batch 4.1`) | Updated `src/domain/solar.ts` (`getFullYear/Month/Date` on `referenceDate`) and `src/views/SolarView.tsx` (`localDayKey`); added boundary & DST tests in `src/domain/solar.test.ts` and ran full `vitest` suite (`123/123`) under `TZ=Pacific/Kiritimati` and `TZ=America/Los_Angeles`; added TZ test steps to `.github/workflows/ci.yml`. |
| **P5-1** | `CardInterpretationBlocks.tsx` omits per-context `confidence` & expandable full `provenance.sourceRefs` | `COMPLETED_LOCAL` (`Batch 5.1`) | Added `ProvenanceFooter.tsx` (`<details>/<summary>`) and trilingual `confidenceLevels` (`RU/UK/EN`) across `CardInterpretationBlocks.tsx`, `ReadingSynthesisPanel.tsx`, and `EncyclopediaView.tsx`; verified per-context `confidence`, expandable `sourceRefs` with verified links, and strict RU/UK/EN hygiene (`124/124` tests). |
| **P6-1** | Heavy `~8.05 MB` JS chunk (`v42Loaders` static imports), `106.36 MB` `dist/`, external Google Fonts, SVG-only manifest, `sw.js` missing precache for split assets | `COMPLETED_LOCAL` (`Batch 6B.1–6B.4`) | `6B.1`: `83` WebP (`80.19 -> 8.14 MB`, originals untouched). `6B.2`: `7` lazy views (`index-*.js` `8,049.40 -> 1,041.94 kB`). `6B.3` + `6B.3a`: async cached knowledge loaders, `storage.ts` decoupled via `legacyCardIdMap.ts` + migration rejection fallback, `lazyWithRetry` (`2` auto-retries + manual lazy recreation + `Reload page`). `6B.4`: local `@fontsource` fonts (Google Fonts removed), `4` PNG icons (`192/512/maskable/apple-touch-icon`) + `PWAInstallButton`, offline Workbox `sw.js` (`50` precache shell/JS/CSS/woff2, bounded `40` `.webp` runtime cache), `dist/assets/aistudio/` duplicate JSON/MD pruned (`dist/` `106.36 -> 27.37 MB`). |
| **P7-1** | `shop.ts` uses 4 `https://example.org/...` links as active buttons + mobile `360–390px` contrast audit | `COMPLETED_LOCAL` (`PHASE 7`) | Converted `src/data/shop.ts` (`isDemoItem: true`, `externalUrl` removed), `src/domain/types.ts`, `src/i18n/translations.ts` (RU/UK/EN), and `src/views/ShopView.tsx` into a non-clickable demo showcase with zero `example.org` URLs; upgraded `#77718D` placeholders/text (`12` inputs + `SolarView.tsx`) to `#AAA5B8`/`#9D97B0` (WCAG AA >= 4.5:1), fixed `HomeView.tsx` hero flow at `360px`, and enforced `>= 44px` mobile touch targets across views/nav (`phase7Ui.test.ts` `4` tests). |
| **P8-1** | Stale/contradictory docs (`README.md` `v4.0` & `tsx server.ts`, `D-002` RU/UK-only, `SOURCES_AND_LICENSES.md` 10/20, `KNOWLEDGE_V4_2_FINAL_AUDIT.md`, `CC BY-SA 4.0` vs `D-004`) | `COMPLETED_LOCAL` (`PHASE 8`) | Synced `README.md`, `CLAUDE.md`, `docs/DECISIONS.md` (`D-001..D-005`), `docs/SOURCES_AND_LICENSES.md` (`20/20` sources & `12/12` claims), `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md`, and all spec/architecture/UI docs to v4.2/Workbox/async/WCAG-AA reality while keeping `D-004` licenses & `D-005` open (`NEEDS_OWNER_DECISION`). |

---

## 4. Open Questions Requiring Owner Decision (`NEEDS_OWNER_DECISION`)

1. **License of ARCANA Editorial Texts (`CC BY-SA 4.0` vs Pending Confirmation — `D-004`):** Hardcoded in `src/data/tarotLibrary.ts`, `src/data/knowledge/sourcesAndClaims.ts`, `src/views/EncyclopediaView.tsx`, `docs/SOURCES_AND_LICENSES.md` while `README.md`/`D-004` mark it unconfirmed. Options: (A) confirm `CC BY-SA 4.0`, (B) replace with `"All rights reserved / Pending owner confirmation"`, (C) choose another license.
2. **External Media Rights (`public/audio/reiki.mp3`, disabled `app_music3.mp3`, generated card art — `D-004`):** Remains pending owner confirmation in documentation; never fabricated.
3. **Card Combinations — записи для дополнительных традиций (`RESOLVED_LOCAL` в `BATCH 10.3`, скорректировано в `BATCH 11.1`):** Открыт синтез раскладов и парные сочетания для всех 6 дополнительных традиций; после переноса 5 записей (`10, 12, 13, 44, 53`) в базовые `rws` + `arcana_editorial` число записей с одной дополнительной традицией составляет **16** (`thoth`: `9`, `jungian_lens`: `3`, `french_occult`: `2`, `golden_dawn`: `1`, `etteilla`: `1`; плюс `8` общих записей `jungian_lens`). (`card_combinations_bbc30f8f.json` сохранил исходные тексты и provenance).
4. **Shop Catalog Links (`src/data/shop.ts`):** All `4` `https://example.org/...` placeholder URLs removed in `PHASE 7`; items now render as an explicit non-clickable demo showcase (`isDemoItem: true`) across RU/UK/EN pending real owner catalog URLs.
5. **Sources Registry — Правовые формулировки `license` (`CC BY-SA 4.0`, `Public Domain`) в 5 добавленных записях (`NEEDS_OWNER_DECISION`):** В `public/assets/aistudio/sources_registry_a386a6da.json` и `src/data/knowledge/sourcesAndClaims.ts` в 5 записях указаны юридические статусы: `CC BY-SA 4.0 (ARCANA editorial texts)` (`src-arcana-library-v1`, `src-arcana-expansion-v1`, `src-arcana-editorial-v4`) и `Public Domain (...)` (`src-marseille-converse`, `src-french-occult-levi-papus`). Требуется подтверждение владельца правового статуса перед финальной фиксацией (не изменялось автоматически).
6. **Sources Registry — Дубликаты ключей Регарди / Юнга / Леви–Папюса (`RESOLVED_LOCAL` в `BATCH 10.2`):** Удалены `3` дубликата (`SOURCES` и `sources_registry_a386a6da.json`: `20 → 17`), а ссылки перенаправлены с дедупликацией массивов без копирования дат/названий из удалённых записей: `src-golden-dawn-regardie` → `src-regardie-gd-1940`; `src-jung-archetypes` → `src-jung-1959`; `src-french-occult-levi-papus` → `['src-levi-1854', 'src-papus-1892']`.
7. **Sources Registry — Запись `src-marseille-converse` (`NEEDS_OWNER_DECISION` — оставлена без изменений в `BATCH 10.2`):** Имеет смешанное указание авторства (`Historical Tarot de Marseille lineage (Conver / Camoin / Jodorowsky reference)`), тип `historical_book` (для гравюрной/карточной традиции), а также опечатку/неоднозначность в `id` (`"converse"` вместо `"conver"`). Намеренно не переименовывалась и не изменялась автоматически; требует отдельного решения владельца.
8. **Sources Registry — Расхождение `sourceType` между JSON и runtime + проверка в parity (`RESOLVED_LOCAL` в `BATCH 10.2`):** В `public/assets/aistudio/sources_registry_a386a6da.json` все `17` оставшихся записей выровнены с runtime `SOURCES` по `sourceType`, `title`, `author`, `date`/`year`, `publisher` и `url` (`license`, `secondaryUrl`, `supports`, `usage`, `traditions` сохранены; `src-marseille-converse` не менялась). В `validateSourcesRegistryParity` (`src/validation/integrityValidator.ts`) добавлена строгая проверка паритета `sourceType`, `title`, `author`, `year`/`date` и `url`.
9. **Card Combinations — Записи `10, 12, 13, 44, 53, 57` с универсальным текстом, но одной традицией (`RESOLVED_LOCAL` в `BATCH 11.1`):** Для `combo-v42-10-wheel-justice`, `combo-v42-12-judgement-world`, `combo-v42-13-magician-acewands`, `combo-v42-44-sevenwands-ninewands` и `combo-v42-53-fivewands-justice` в `traditionIds` добавлены `"rws"` и `"arcana_editorial"` (с сохранением прежней традиции; тексты, `provenance`, `confidence`, `editorialStatus` не менялись). Запись `combo-v42-57-sixwands-sun` оставлена только в `"golden_dawn"` (в `pageOrSection` указана атрибуция Тиферет Золотой Зари; при этом сам текст сочетания нейтральный — дальнейшее решение остаётся за владельцем).
10. **Card Combinations — `confidence: "high"` и `editorialStatus: "approved"` у всех 60 записей, включая `combo-59` и записи со ссылкой на `src-jung-1959` (`NEEDS_OWNER_DECISION`):** У всех `60` записей в `card_combinations_bbc30f8f.json` выставлены `confidence: "high"` и `editorialStatus: "approved"`, в том числе у `combo-v42-59-hangedman-sun-etteilla` (что расходится с предупреждением `usage` в `src-etteilla-1783` о необходимости прямой сверки с оригинальной колодой/книгой и общим статусом `review` для Etteilla) и у записей со ссылкой на `src-jung-1959` (тогда как в самом реестре `src-jung-1959` указан как психологическая оптика без прямых значений Таро). Требуется решение владельца о понижении `confidence`/`editorialStatus` до `medium`/`review` для этих записей (JSON не изменялся).
11. **UI источников (`ProvenanceFooter.tsx`, `EncyclopediaView.tsx`, `SpreadsView.tsx`) — Происхождение, статус, надёжность и `license` (`RESOLVED_LOCAL` в `BATCH 10.1`):** По решению владельца весь блок происхождения, редакционного статуса, уровня надёжности, утверждений, `sourceAttribution` и списка `Источники (N)` отключён в UI единым флагом `SHOW_PROVENANCE_UI = false` в `src/components/ProvenanceFooter.tsx` (данные, типы, реестр и валидатор не удалены).
12. **UI источников (`ProvenanceFooter.tsx` и `EncyclopediaView.tsx`) — Кликабельные ссылки `<a href={src.url}>` (`RESOLVED_LOCAL` в `BATCH 10.1`):** Скрыты вместе с блоком источников при `SHOW_PROVENANCE_UI = false` (и замаскированы внутри компонента при включении флага; данные `SOURCES` и JSON-реестр не изменялись).
13. **Неиспользуемые скриншоты и сырые JPG в `public/assets/aistudio/` (`15` файлов, `7,178,677` B / `6.85 MB` — `RESOLVED_LOCAL` / удалены в `BATCH 10.1`):** После поиска по `src/`, `vite.config.ts`, тестам, JSON-манифестам и `docs/` (`0` ссылок) удалены все 15 файлов: `1796725239590_5ea5eb19.jpg` (`173,097`), `1796725247481_f89e7637.jpg` (`193,393`), `1796757998266_f461c2cc.jpg` (`208,561`), `1796758003325_30477fb6.jpg` (`215,310`), `1796758011996_831e9e91.jpg` (`219,306`), `Screenshot_20261205_190111_Google_b174dc15.jpg` (`723,142`), `Screenshot_20261205_190828_Chrome_f1f8d69c.jpg` (`570,627`), `Screenshot_20261205_191521_Chrome_4d6e4965.jpg` (`867,973`), `Screenshot_20261205_192009_Chrome_940e0862.jpg` (`974,101`), `Screenshot_20261206_084924_Chrome_6d62fcdc.jpg` (`1,103,205`), `Screenshot_20261206_094312_Chrome_8395e3b8.jpg` (`48,472`), `Screenshot_20261206_211533_Chrome_4ce815c2.jpg` (`227,435`), `Screenshot_20261208_110818_Chrome_453a5075.jpg` (`658,081`), `Screenshot_20261209_102820_Chrome_7bd39642.jpg` (`480,506`), `Screenshot_20261209_102853_Chrome_ff147134.jpg` (`515,468`). Осталось `0` JPG в `public/assets/aistudio/`; все `89` оригинальных JPG в `src/assets/images/` не затронуты.
14. **Два lockfile в репозитории (`package-lock.json` и `bun.lock` — `NEEDS_OWNER_DECISION`):** `package-lock.json` синхронизирован с `package.json` (`npm install --package-lock-only`, `npm ci --dry-run` проходит со статусом `0`), а исходный `bun.lock` оставлен без удаления по указанию владельца. Требуется решение владельца, оставлять ли оба lockfile или перейти на один стандартный lockfile (для CI `npm ci` достаточно `package-lock.json`).

---

## 5. Modified Files in `v2` (`PHASE 0–4`)

- `.github/workflows/ci.yml` (**Batch 0.1 / Batch 4.1**) — Created CI workflow (`npm ci`, `npm run lint`, `npm test`, `npm run build`) and added `TZ=Pacific/Kiritimati` and `TZ=America/Los_Angeles` test runs.
- `package.json` (**Batch 1.2**) — Added `fake-indexeddb` in `devDependencies`.
- `package-lock.json` (**Batch 0.1 / Batch 1.2**) — Generated & updated lockfile matching `package.json`.
- `src/infrastructure/storage.ts` (**Batch 1.1–1.2**) — Managed singleton IDB connection (`openDatabase`, `closeDatabaseConnection`), `try/catch` in `req.onsuccess`, `localStorage` fallback on failed IDB writes, fallback-to-IDB reconciliation (`reconcileFallbackToIdb`), strict `isValidImportReading` (`createdAt` + `cards`), conflict-safe `importLocalData`, and `{ importedCount, skippedCount, failedCount }`.
- `src/views/ProfileView.tsx` & `src/i18n/translations.ts` (**Batch 1.2**) — Displayed imported/skipped/invalid record counts after JSON import in RU/UK/EN.
- `src/infrastructure/storage.test.ts` (**Batch 1.1–1.2**) — Expanded to `12` tests including real `fake-indexeddb` CRUD, fallback reconciliation, `importLocalData` validation & conflict protection, and settings normalization.
- `public/assets/aistudio/sources_registry_a386a6da.json` (**Batch 2.1**) — Removed ungrounded `supports`/`usage` prose and embellished `date`/`sourceType` notes from the `7` added entries so only runtime `SOURCES`/`CLAIMS`/`TRADITIONS`-verified fields remain.
- `src/validation/integrityValidator.ts` (**Batch 2.1**) — Enforced bidirectional URL parity and empty-title checks in `validateSourcesRegistryParity`.
- `src/validation/knowledgePackage.test.ts` (**Batch 2.1**) — Added strict metadata-parity tests for the `7` added registry sources (no invented URLs/prose) and bidirectional URL drift tests.
- `src/domain/synthesis.test.ts` (**Batch 3.1**) — Added exhaustive `60`-combination audit covering card ID validity, non-empty contexts, duplicate-pair absence per tradition, source/lexical cross-tradition isolation, AST engine reachability across all 8 traditions, and explicit `isSynthesisSupportedForTradition` gate assertions (`11` tests).
- `src/domain/solar.ts` (**Batch 4.1**) — Updated `computeSolarCycle` to extract local calendar year/month/day (`getFullYear`, `getMonth`, `getDate`) from `referenceDate` while keeping pure UTC arithmetic for birthday-to-birthday intervals.
- `src/views/SolarView.tsx` (**Batch 4.1**) — Keyed `solarCycle` memo on local calendar date (`localDayKey`) instead of unkeyed `new Date()`.
- `src/domain/solar.test.ts` (**Batch 4.1**) — Expanded to `7` tests covering early-morning (`00:15`), late-evening (`23:45`), and DST transition calendar boundaries.
- `docs/ARCANA_CORRECTION_PROGRESS.md` — Logged `3` `card_combinations` `NEEDS_OWNER_DECISION` items and updated through `PHASE 5` (`COMPLETED_LOCAL`).
- `src/i18n/translations.ts` (**Batch 5.1**) — Added localized `confidenceLevels` (`high`/`medium`/`low`/`unverified`) and `sourcesCountLabel` across `ru`, `uk`, and `en`.
- `src/components/ProvenanceFooter.tsx` (**Batch 5.1 / 5.2**) — Created shared `<details>` provenance component; in Batch 5.2 hid `src.license` and removed `<a href={src.url}>` links so `src.title` renders as plain text (`SOURCES` unchanged).
- `src/components/CardInterpretationBlocks.tsx` (**Batch 5.1**) — Switched provenance rendering to `ProvenanceFooter` with per-context `resolvedProvenance` (`confidence` + expandable `sourceRefs`).
- `src/components/ReadingSynthesisPanel.tsx` (**Batch 5.1**) — Switched combination attribution to `ProvenanceFooter` preserving preferred tradition source ordering, localized `confidence`, and expandable `sourceRefs`.
- `src/views/EncyclopediaView.tsx` (**Batch 5.1**) — Switched correspondences, atomic symbolism, psychology profile, and context cards to `ProvenanceFooter`, and localized `claim.confidence` in the bottom claims drawer.
- `src/domain/interpretationSystem.test.ts` (**Batch 5.1 / 5.2**) — Expanded to `44` tests verifying per-context `confidence` (`high` vs `medium`), plain-text `sourceRefs` disclosure lists containing zero `<a>` links and zero `src.license` strings, and strict RU/UK/EN locale hygiene.
- `src/assets/images-webp/*.webp` (**Batch 6B.1**) — Generated `83` optimized WebP copies (`600x900>` q80 for 78 cards + card back; `1080x1080>` q82 for hero, solar emblem, and 2 shop items; ImageMagick `libwebp 1.2.2`, `-strip -define webp:method=6`). All `89` original JPGs in `src/assets/images/` and `15` unused JPGs in `public/assets/aistudio/` remain untouched.
- `src/data/media.ts` (**Batch 6B.1**) — Switched `83` asset imports from `../assets/images/*.jpg` to `../assets/images-webp/*.webp` (`CARD_ART_MAP` and `MEDIA_ASSETS`).
- `src/components/LazyViewBoundary.tsx` & `src/i18n/translations.ts` (**Batch 6B.2**) — Added `LazyViewBoundary` (`<Suspense>` fallback + localized chunk load error recovery with retry) and `RU/UK/EN` `loadingScreen` / `chunkLoadErrorTitle` / `chunkLoadErrorBody` / `retry` strings.
- `src/App.tsx` (**Batch 6B.2**) — Kept `HomeView` eager while converting `SpreadsView`, `DailyView`, `SolarView`, `EncyclopediaView`, `ShopView`, `HistoryView`, and `ProfileView` to `React.lazy()` wrapped in `LazyViewBoundary`.
- `src/domain/lazyViews.test.ts` (**Batch 6B.2**) — Added `3` tests verifying `HomeView` eager vs `7` lazy secondary views and localized `LazyViewBoundary` fallback rendering (`RU/UK/EN`).

### Batch 5.2 & Phase 6A Verification Outputs (`2026-12-12`)
- `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
- `npm test` (`vitest run`): `RUN`, exit code `0` — **9/9 test files passed, 124/124 tests passed** (`interpretationSystem.test.ts`: `44` tests) in `7.38s`.
- `npm run build` (`vite build`): `RUN`, exit code `0` (`1730` modules, `5.49s`; `dist/assets/index-BewhSJk3.js`: `8,049.32 kB` / `1,727.02 kB` gzip; `dist/assets/index-DtZTq2N3.css`: `46.59 kB` / `8.86 kB` gzip).

### Phase 6A Measured Baseline (`dist/`, `public/`, `src/` — Read-Only Audit)
1. **Total `dist/` Output (`138` files, `111,525,786` bytes = `106.36 MB`):**
   - `.jpg` (`103` files): `92,273,057` bytes (`88.00 MB`) — `83` bundled JPGs via `src/data/media.ts` (`748.79 kB`–`1,556.83 kB` each), `5` `public/backgrounds/*.jpg` (`1,009,667` bytes = `0.96 MB`), and `15` unreferenced raw JPGs in `public/assets/aistudio/` (`7,178,677` bytes = `6.85 MB`, mostly `Screenshot_*_Chrome_*.jpg`). Plus `6` unreferenced `src/assets/images/tarot_art_*.jpg` files (`7,932,557` bytes) exist on disk (tree-shaken from `dist/`).
   - `.js` (`2` files): `8,052,387` bytes (`7.68 MiB` / `8,049.32 kB` Vite main chunk `index-BewhSJk3.js`, `1,727.02 kB` gzip + `public/sw.js` `3,067` bytes).
   - `.json` (`17` files): `8,054,110` bytes (`7.68 MiB`) copied raw from `public/assets/aistudio/` + `manifest.webmanifest` (`552` bytes). Zero runtime `fetch('/assets/aistudio/...')` calls exist — all needed JSONs are statically bundled inside `index-*.js`, causing double-shipping into `dist/`.
   - `.mp3` (`2` files): `3,022,350` bytes (`2.88 MB`: `reiki.mp3` `943,795` bytes active + `app_music3.mp3` `2,078,555` bytes disabled).
   - `.md` (`10` files): `74,329` bytes (`ARCANA_Module_Data_8415bd0e.md` `48,131` bytes + `9` AI Studio prompt/doc markdown files copied raw to `dist/assets/aistudio/`).
   - `.css` (`1` file): `46,591` bytes (`46.59 kB`, `8.86 kB` gzip); `.html`: `1,805` bytes; `.svg`: `605` bytes; `.webmanifest`: `552` bytes.
2. **Root Causes of Single `8.05 MB` Main JS Chunk (`1,727.02 kB` gzip):**
   - `src/App.tsx` statically imports all `8` views (`HomeView`, `SpreadsView`, `DailyView`, `SolarView`, `EncyclopediaView`, `ShopView`, `HistoryView`, `ProfileView`) — zero `React.lazy()`.
   - `src/data/knowledge/v42Loaders.ts`, `supplementV41.ts`, `interpretationsV4.ts`, `correspondencesAndPsychology.ts`, `cardsV4.ts`, `synthesisRules.ts`, `tarotLibrary.ts`, and `expansionModule.ts` statically import `thematic_interpretations_7c12996e.json` (`4,108,889` B), `card_interpretation_supplement_3baf6760.json` (`1,475,059` B), `psychology_profiles_01325e62.json` (`909,211` B), `visual_symbolism_365cbf43.json` (`671,371` B), `tarot-library-arcana_dfde446d.json` (`398,426` B), `tradition_correspondences_19e65d7c.json` (`338,882` B), `card_combinations_bbc30f8f.json` (`104,175` B), and `ARCANA_Module_Data_8415bd0e.md?raw` (`48,131` B) directly on startup, and `src/data/knowledge/index.ts` re-exports everything into the main bundle.
3. **External Fonts (`index.html:20-25`):** Loads `Cormorant Garamond` and `Manrope` from `https://fonts.googleapis.com` / `fonts.gstatic.com`; breaks offline on uncached devices.
4. **PWA Manifest & `public/sw.js`:**
   - `public/manifest.webmanifest` lacks `id`, `scope`, `192x192` PNG, `512x512` PNG, and separate `maskable` icon (uses single SVG with `"purpose": "any maskable"`); `index.html` lacks `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`.
   - `public/sw.js` precaches only `4` shell URLs (`'/', '/index.html', '/manifest.webmanifest', '/arcana-icon.svg'`) + `5` background JPGs; hashed Vite JS/CSS chunks (`dist/assets/*.js`, `dist/assets/*.css`) and local fonts are NOT precached, so first-launch offline use or split-chunk navigation fails without prior visits.

### Proposed `PHASE 6B` Optimization Plan (Awaiting Owner Approval)
1. **Route & Knowledge Chunk Splitting:**
   - Convert secondary views (`SpreadsView`, `DailyView`, `SolarView`, `EncyclopediaView`, `ShopView`, `HistoryView`, `ProfileView`) in `src/App.tsx` to `React.lazy()` + `<Suspense>` (keeping `HomeView` eager).
   - Configure `vite.config.ts` `build.rollupOptions.output.manualChunks` (vendor `react`/`lucide-react`, `knowledge-thematic` `~4.11 MB` raw, `knowledge-psych-symbolism-corr` `~1.92 MB` raw, `knowledge-base` `~1.92 MB` raw) and lazy/async-load heavy v4.2 modules where views allow while preserving all synchronous Vitest test imports (`KNOWLEDGE_PACKAGE_V4`) cleanly.
2. **Self-Hosted Fonts (`index.html` + local `.woff2` / `@fontsource`):**
   - Bundle `Cormorant Garamond` and `Manrope` locally via `@fontsource/cormorant-garamond` & `@fontsource/manrope` (with Cyrillic + Latin subsets) and remove external Google Fonts `<link>` tags from `index.html` for full offline typography.
3. **PWA Icons & Manifest Compliance (`pwa-integration` standard):**
   - Generate `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png` (15% `#171923` safe-zone padding), and `public/apple-touch-icon.png` (`180x180`) from `public/arcana-icon.svg`.
   - Update `public/manifest.webmanifest` (`id: "/"`, `scope: "/"`, separate `any` and `maskable` PNG entries) and add `apple-touch-icon` meta tags in `index.html`.
4. **Offline-First Service Worker (`vite-plugin-pwa` / Workbox precaching):**
   - Replace/upgrade hand-written 4-URL `public/sw.js` with Workbox precache covering ALL split `.js`, `.css`, `.html`, `.svg`, `.png`, `.woff2` files + core backgrounds, with `CacheFirst` runtime caching (bounded entries) for on-demand `.jpg` card artwork so the app does NOT attempt to precache `88 MB` of card JPEGs up front while still working cleanly offline for installed/visited routes.
   - *(Owner decision note for 6B)*: Ask whether to also strip the `~14.6 MB` unused duplicates/screenshots/markdowns (`Screenshot_*_Chrome_*.jpg`, etc.) out of `public/assets/aistudio/` or leave `public/assets/aistudio/` intact for external path compatibility (`spreadsV4.ts` / `knowledgePackage.test.ts`).

### Batch 6B.1 Verification & Size Comparison vs Phase 6A Baseline (`2026-12-12`)
- `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
- `npm test` (`vitest run`): `RUN`, exit code `0` — **9/9 test files passed, 124/124 tests passed** in `6.59s`.
- `npm run build` (`vite build`): `RUN`, exit code `0` (`1730` modules, `4.74s`; `dist/assets/index-CITN63-e.js`: `8,049.40 kB` / `1,727.02 kB` gzip; `dist/assets/index-DtZTq2N3.css`: `46.59 kB` / `8.86 kB` gzip).
- **Size Comparison (`Batch 6B.1` vs `PHASE 6A` Baseline):**
  - `dist/` total: `111,525,786 B` (`106.36 MB`, `138` files) → **`35,979,330 B` (`34.31 MB`, `138` files)** — **`-75,546,456 B` (`-72.05 MB` / `-67.7%`)**.
  - Bundled `src/data/media.ts` artwork (`83` files): `84,084,713 B` (`80.19 MB` `.jpg`) → **`8,538,174 B` (`8.14 MB` `.webp`)** (`-89.8%`, `42.17 kB–191.26 kB` per file).
  - Originals preserved: `89/89` `.jpg` files in `src/assets/images/` untouched (`0` deleted/modified); `15` unreferenced JPGs in `public/assets/aistudio/` (`7,178,677 B` / `6.85 MB`) + `5` `public/backgrounds/*.jpg` (`1,009,667 B`) = `20` `.jpg` files (`8,188,344 B`) remaining in `dist/`.
  - `dist/` breakdown after `6B.1`: `.webp` (`83`, `8,538,174 B`), `.jpg` (`20`, `8,188,344 B`), `.json` (`17`, `8,054,110 B`), `.js` (`2`, `8,052,470 B`), `.mp3` (`2`, `3,022,350 B`), `.md` (`10`, `74,329 B`), `.css` (`1`, `46,591 B`), `.html` (`1`, `1,805 B`), `.svg` (`1`, `605 B`), `.webmanifest` (`1`, `552 B`).

### Batch 6B.2 Verification & Size Comparison vs Baseline (`2026-12-12`)
- `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
- `npm test` (`vitest run`): `RUN`, exit code `0` — **10/10 test files passed, 127/127 tests passed** in `7.28s`.
- `npm run build` (`vite build`): `RUN`, exit code `0` (`1730` modules, `5.19s`).
- **Chunk & Size Comparison (`Batch 6B.2` vs `Batch 6B.1` & `PHASE 6A` Baseline):**
  - Entry JS chunk `dist/assets/index-*.js`: `8,049.32 kB` (`1,727.02 kB` gzip, `6A`) / `8,049.40 kB` (`1,727.02 kB` gzip, `6B.1`) → **`1,041.94 kB` (`270.47 kB` gzip, `6B.2`)** — **`-7,007.46 kB` (`-87.1%` raw, `-84.3%` gzip)** on initial entry load.
  - Emitted lazy view & shared secondary JS chunks (`18` JS files total, `8,061,719 B` combined): `knowledgeAdapter` (`6,733.31 kB` / `1,406.13 kB` gzip), `ReadingSynthesisPanel` (`52.30 kB`), `EncyclopediaView` (`51.77 kB`), `SpreadsView` (`34.85 kB`), `useSwipeBack` (`30.00 kB`), `SolarView` (`21.98 kB`), `HistoryView` (`21.49 kB`), `InterpretationSettingsPanel` (`16.52 kB`), `ProfileView` (`15.82 kB`), `ShopView` (`13.27 kB`), `DailyView` (`13.25 kB`), `spreads` (`8.94 kB`), `Modal` (`2.75 kB`), plus small icon chunks & `sw.js` (`3,067 B`).
  - `dist/` total: `111,525,786 B` (`106.36 MB`, `6A`) → `35,979,330 B` (`34.31 MB`, `6B.1`) → **`35,989,033 B` (`34.32 MB`, `154` files, `6B.2`)** (`+9.7 kB` wrapper/lazy split overhead vs `6B.1`, `-75,536,753 B` / `-67.7%` vs `6A` baseline).
  - Remaining entry bottleneck (`index-Cgy3ngjm.js` `1,041.94 kB` + `knowledgeAdapter` `6,733.31 kB`): addressed in `Batch 6B.3` via dynamic asynchronous knowledge modules (separating `storage.ts` legacy migration & synchronous JSON imports).

### Batch 6B.3 Verification & Size Comparison vs Baseline (`2026-12-13`)
- **Implementation Summary (Async-Only Cached Knowledge Modules — Zero Parallel Sync APIs):**
  - Added in-memory deduplicating/bounded caches (`src/data/knowledge/asyncCache.ts`: `createAsyncCache`, `createKeyedAsyncCache`, `resetAllKnowledgeCaches`) and converted all heavy card/knowledge modules (`tarotLibrary.ts`, `cards.ts`, `expansionModule.ts`, `cardsV4.ts`, `supplementV41.ts`, `v42Loaders.ts`, `correspondencesAndPsychology.ts`, `interpretationsV4.ts`, `synthesisRules.ts`, `spreadsV4.ts`, `spreads.ts` catalog, `knowledge/index.ts`, `adapters/knowledgeAdapter.ts`, `domain/deck.ts`, `domain/synthesis.ts`, `infrastructure/storage.ts` `migrateLegacyReadings`) to pure `async` dynamic `import(...)` loaders with zero parallel sync APIs.
  - Added localized loading & error+retry states (`src/hooks/useAsyncCachedResource.ts`, `src/components/KnowledgeStateNotice.tsx`, `src/i18n/translations.ts`) across `HomeView`, `DailyView`, `HistoryView`, `SpreadsView`, `SolarView`, `EncyclopediaView`, `CardInterpretationBlocks`, `ReadingSynthesisPanel`, and `InterpretationSettingsPanel`.
  - Converted async test callers across `synthesis.test.ts`, `knowledgePackage.test.ts`, and `interpretationSystem.test.ts` and added `src/data/knowledge/asyncCache.test.ts` (`5` tests covering concurrent deduplication, error/retry recovery, bounded keyed cache eviction, cold SSR loading/error notices in RU/UK/EN, and async-only bundle hygiene).
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (`vitest run`): `RUN`, exit code `0` — **11/11 test files passed, 132/132 tests passed** in `7.67s`.
  - `npm run build` (`vite build`): `RUN`, exit code `0` (`1735` modules, `4.68s`).
- **Chunk & Size Comparison (`Batch 6B.3` vs `Batch 6B.2` & `PHASE 6A` Baseline):**
  - Entry JS chunk `dist/assets/index-*.js` (verified zero `<link rel="modulepreload">` and zero card/knowledge JSON in entry):
    - `PHASE 6A` baseline: `8,049.32 kB` (`1,722.34 kB` gzip)
    - `Batch 6B.2`: `1,041.94 kB` (`270.47 kB` gzip)
    - `Batch 6B.3`: **`733.09 kB` (`192.24 kB` gzip)** — **`-7,316.23 kB` (`-90.9%` raw, `-88.8%` gzip)** vs `PHASE 6A`, and **`-308.85 kB` (`-29.6%` raw, `-28.9%` gzip)** vs `Batch 6B.2`.
  - `knowledgeAdapter-*.js` chunk: `6,733.31 kB` (`1,406.13 kB` gzip, `6B.2`) → **`209.88 kB` (`61.92 kB` gzip, `6B.3`)** — **`-96.9%` raw / `-95.6%` gzip**.
  - On-demand async knowledge chunks split out of app shell & adapter (`25` JS chunks, `8,094,494 B` combined):
    - `thematic_interpretations_7c12996e-*.js`: `3,445.97 kB` (`708.40 kB` gzip)
    - `card_interpretation_supplement_3baf6760-*.js`: `1,283.68 kB` (`196.33 kB` gzip)
    - `psychology_profiles_01325e62-*.js`: `804.54 kB` (`206.84 kB` gzip)
    - `visual_symbolism_365cbf43-*.js`: `591.08 kB` (`158.14 kB` gzip)
    - `tarot-library-arcana_dfde446d-*.js`: `317.47 kB` (`79.04 kB` gzip)
    - `tradition_correspondences_19e65d7c-*.js`: `277.19 kB` (`44.68 kB` gzip)
    - `card_combinations_bbc30f8f-*.js`: `88.55 kB` (`24.97 kB` gzip)
    - `ARCANA_Module_Data_8415bd0e-*.js`: `48.16 kB` (`13.76 kB` gzip)
  - `dist/` total: `111,531,583 B` / `111,525,786 B` (`106.36 MB`, `6A`) → `35,989,033 B` (`34.32 MB`, `6B.2`) → **`36,028,395 B` (`34.36 MB`, `162` files, `6B.3`)** (`+39.4 kB` async chunk wrappers vs `6B.2`, `-67.7%` vs `6A` baseline).
- **Status Note:** `HEAD: NOT_VERIFIABLE` (`.git` absent in container). Unbuilt `public/assets/aistudio/` duplicate JSON network check & removal, `15` unreferenced screenshots (`NEEDS_OWNER_DECISION`), local fonts, PNG icons, and offline-first `sw.js` remain scoped to `Batch 6B.4`.

### Mini-Batch 6B.3a Verification & Resilience Updates (`2026-12-13`)
- **Implementation Summary:**
  - `src/data/knowledge/legacyCardIdMap.ts` & `src/data/knowledge/cardsV4.ts`: Extracted small synchronous canonical/legacy card ID table (`78` cards) so `storage.ts` no longer loads `tarot-library-arcana` JSON chunk at startup; `migrateLegacyReadings` resolves legacy IDs synchronously via `resolveLegacyCardIdSync`.
  - `src/infrastructure/storage.ts`: Added `needsLegacyReadingMigration` fast-path and `safeMigrateReadings` fallback (`console.warn` + return original unmigrated readings on rejection in `loadReadings`, `loadReadingsFromFallback`, and `exportAllLocalData`); in `importLocalData`, migration failures on individual entries increment `failedCount` instead of aborting import.
  - `src/components/LazyViewBoundary.tsx`, `src/App.tsx`, `src/i18n/translations.ts`: Implemented `lazyWithRetry` (`2` auto-retries + fresh `React.lazy` wrapper recreation via `LazyRetryContext` on manual retry), `appendRetryQueryParam` helper, and trilingual **Reload page** (`Перезагрузить страницу` / `Перезавантажити сторінку` / `Reload page`) recovery button alongside **Retry**.
- **Checks (`RUN`):**
  - `npm run lint`: `0` errors; `npm test`: **11/11 test files, 138/138 tests passed** (`storage.test.ts` `15` tests covering `(a)`/`(b)`/`(c)`; `lazyViews.test.ts` `6` tests covering auto-retries, manual wrapper recreation, `?retry=` query helper, and `Reload page` UI in RU/UK/EN).
  - `npm run build`: entry `index-*.js` **`732.75 kB` (`192.07 kB` gzip)**, `dist/` `36,029,553 B` (`34.36 MB`, `163` files).

### Batch 6B.4 Verification & Final `PHASE 6B` Size Comparison (`2026-12-13`)
- **Implementation Summary (Local Fonts, PNG Icons, Offline-First SW, Duplicate JSON Check):**
  - **Codebase/Network Check (`RUN`):** `grep -rnE 'fetch\(|assets/aistudio' src/ index.html` confirmed **zero** runtime network `fetch('/assets/aistudio/...')` requests; all `.json`/`.md` assets in `public/assets/aistudio/` are imported strictly at bundle time.
  - **Local Fonts (`@fontsource/cormorant-garamond`, `@fontsource/manrope` in `src/main.tsx` + `index.html`):** Imported Cyrillic & Latin font subsets locally (`16` `.woff2` files, `233,012 B`) and removed external `https://fonts.googleapis.com` / `fonts.gstatic.com` `<link>` tags from `index.html`.
  - **PNG Icons, Manifest & Install UI (`public/`, `index.html`, `src/hooks/usePWAInstall.ts`, `src/components/PWAInstallButton.tsx`):** Generated `public/pwa-192x192.png` (`7,329 B`), `public/pwa-512x512.png` (`33,803 B`), `public/pwa-maskable-512x512.png` (`21,618 B` with full-bleed `#171923` + safe-zone margin), and `public/apple-touch-icon.png` (`5,840 B`, `180x180`); updated `public/manifest.webmanifest` (`id: "/"`, `scope: "/"`, separate `any`/`maskable` icons) and `index.html` iOS meta tags; mounted localized `PWAInstallButton` (`Navigation.tsx`, `ProfileView.tsx`).
  - **Offline-First Service Worker (`vite.config.ts`, `vite-plugin-pwa`, removed legacy `public/sw.js`):** Workbox precaches **50** unique shell/JS/CSS/font entries (`index.html`, `manifest.webmanifest`, `5` icons, `26` `.js`, `1` `.css`, `16` `.woff2`) — strictly **0** `.webp` card images, **0** `assets/aistudio/**`, and **0** `.mp3` audio in precache. Card `.webp` artwork is runtime-cached on demand as viewed (`CacheFirst`, `arcana-card-art-v1`, bounded `maxEntries: 40`); backgrounds use `arcana-backgrounds-v1` (`maxEntries: 10`).
  - **Duplicate JSON/MD Pruning (`dist/assets/aistudio/`):** Added `arcanaPruneDistAistudioDuplicatesPlugin` (`closeBundle` in `vite.config.ts`) removing redundant bundled `.json`/`.md` copies from `dist/assets/aistudio/` while leaving `public/assets/aistudio/` source JSONs and the `15` unreferenced screenshots untouched (`NEEDS_OWNER_DECISION` #13).
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (`vitest run`): `RUN`, exit code `0` — **12/12 test files passed, 143/143 tests passed** (`pwaAssets.test.ts` `5` tests).
  - `npm run build` (`vite build`): `RUN`, exit code `0` — `50` unique precache entries (`8,196.25 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`.
- **Size Comparison vs `PHASE 6A` Baseline & `Batch 6B.3`:**
  - `dist/` total: `111,525,786 B` (`106.36 MB`, `138` files, `6A`) → `36,028,395 B` (`34.36 MB`, `162` files, `6B.3`) → **`28,696,390 B` (`27.37 MB`, `173` files, `6B.4`)** — **`-82,829,396 B` (`-78.99 MB` / `-74.3%`)** vs `PHASE 6A` (`-20.4%` vs `6B.3` due to pruning `~8.13 MB` duplicate `.json`/`.md` while adding `536 kB` local fonts + `68.6 kB` PNG icons + Workbox runtime).
  - Entry JS chunk (`dist/assets/index-*.js`): `8,049.32 kB` (`1,722.34 kB` gzip, `6A`) → `733.09 kB` (`192.24 kB` gzip, `6B.3`) → **`742.08 kB` (`194.08 kB` gzip, `6B.4`)** (**`-90.8%` raw / `-88.7%` gzip** vs `6A`).
  - `dist/assets/aistudio/` remaining files: `15` `.jpg` screenshots (`7,178,677 B` / `6.85 MB`, untouched `NEEDS_OWNER_DECISION`), `0` `.json`, `0` `.md`.
### Mini-Batch 6B.4a Verification (`2026-12-13`)
- **Implementation Summary:**
  - `package.json` & `package-lock.json`: Moved `vite-plugin-pwa` (`^2.0.0`) from `dependencies` to `devDependencies`; synchronized `package-lock.json` via `npm install --package-lock-only --no-audit --no-fund` and verified `npm ci --dry-run` passes (`0`). Kept `bun.lock` untouched (`NEEDS_OWNER_DECISION` #14).
  - `src/main.tsx`: Exported `clearLegacyServiceWorkerCaches()` (calls `await caches.delete('arcana-shell-v3')` inside `try/catch` before `registerSW` and in `onRegisteredSW`) with SSR-safe guards for direct unit testing.
  - `vite.config.ts`: Removed `devOptions: { enabled: true, type: 'module' }` from `VitePWA`.
  - `src/domain/pwaAssets.test.ts`: Expanded to `7` tests verifying `vite-plugin-pwa` placement in `devDependencies`, disabled `devOptions` in `vite.config.ts`, and `caches.delete('arcana-shell-v3')` + error-safe swallowing.

### PHASE 7 Verification (`2026-12-13`)
- **Implementation Summary (Honest Demo Showcase, WCAG Contrast & 360–390px Mobile Ergonomics):**
  - **Demo Showcase (`src/domain/types.ts`, `src/data/shop.ts`, `src/i18n/translations.ts`, `src/views/ShopView.tsx`):** Removed all `4` `https://example.org/...` URLs and active outbound anchor buttons; marked items `isDemoItem: true` and rendered explicit localized non-clickable showcase notices (`RU/UK/EN` strict locale hygiene).
  - **WCAG AA Contrast (>= 4.5:1):** Replaced all `12` low-contrast `placeholder-[#77718D]` inputs (`3.78:1`) with `placeholder-[#AAA5B8]` (`7.32:1` on `#171923`) across `ShopView`, `EncyclopediaView`, `HistoryView`, `SpreadsView`, `ProfileView`, `SolarView`, and `DailyView`; replaced `text-[#77718D]` (`2.78–3.78:1`) and `text-[#171923]/80` in `SolarView.tsx` with `text-[#9D97B0]` (`6.24:1` on `#171923`) and `text-[#171923]`.
  - **360–390px Layout & >= 44px Touch Targets:** Switched `HomeView.tsx` hero card from fixed `h-56` + `absolute` overlay to responsive flow `min-h-[340px] flex-col justify-end` so headlines/CTAs never clip at `360px`; narrowed outer mobile gutters in `App.tsx` (`px-4 pt-5 sm:px-8 sm:pt-9`); tightened mobile header & bottom nav spacing (`Navigation.tsx`, `PWAInstallButton.tsx`, `text-[11px]` labels) and upgraded mobile control hitboxes to `min-h-[44px]` across views/panels (`ShopView`, `DailyView`, `HistoryView`, `SpreadsView`, `EncyclopediaView`, `KnowledgeStateNotice`, `ReadingSynthesisPanel`, `InterpretationSettingsPanel`, `ProvenanceFooter`).
  - `src/domain/phase7Ui.test.ts`: Added `4` tests verifying zero `example.org` URLs, non-clickable `ShopView` SSR across RU/UK/EN with strict locale hygiene, absence of `#77718D`/`#8E89A2` across all UI `.tsx` files, and `HomeView.tsx` non-clipping hero layout.
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (`vitest run`): `RUN`, exit code `0` — **13/13 test files passed, 149/149 tests passed**.
  - `npm run build` (`vite build`): `RUN`, exit code `0` — `50` unique precache entries (`8,197.50 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`; entry `dist/assets/index-iO_LGYpS.js` = `742.77 kB` (`194.25 kB` gzip); `dist/` total = `28,697,670 B` (`27.37 MB`, `173` files).
  - `npm ci --dry-run`: `RUN`, exit code `0`.
- **Status Note:** `HEAD: NOT_VERIFIABLE` (`.git` absent in container).

### Mini-Batch 7a & PHASE 8 Verification (`2026-12-13`)
- **Mini-Batch 7a Summary (`ShopView.tsx`, `translations.ts`, `phase7Ui.test.ts`; `shop.ts` untouched):**
  - Added visible localized demo badge (`"Демо"` / `"Демо"` / `"Demo"`, `data-testid="shop-demo-badge"`) over each demo product card image and explicit seller prefix (`"Пример продавца"` / `"Приклад продавця"` / `"Example seller"`) before `product.sellerName` for all `isDemoItem` items (`4/4` cards) across `ru`/`uk`/`en`, leaving `src/data/shop.ts` data completely unchanged.
  - Added automated test in `src/domain/phase7Ui.test.ts` (`5` tests total) verifying every `<article>` demo card renders both the badge and localized seller prefix across RU/UK/EN without cross-locale leaks.
- **PHASE 8 Summary (Documentation, `D-001..D-005`, `SOURCES_AND_LICENSES.md`, Specs & Audits):**
  - Synced `README.md` and `CLAUDE.md` with actual `v4.2.0` dataset (`39` spreads, `83` WebP, `3 424 / 416 / 156 / 501 / 94`), `vite --host 0.0.0.0 --port 3000` dev script, `@fontsource` fonts, `React.lazy`, async cached knowledge loaders, `vite-plugin-pwa`/Workbox, `RU/UK/EN` localization, and `D-004` pointers.
  - Updated `docs/DECISIONS.md` (`D-001` Workbox migration, `D-002` RU/UK baseline + implemented EN, `D-003` fallback reconciliation & conflict-safe import, `D-004` exact file pointers + `ProvenanceFooter` UI hiding status `NEEDS_OWNER_DECISION`, `D-005` open `ShopView`/lockfiles/`feb29Policy`/additional synthesis traditions).
  - Expanded `docs/SOURCES_AND_LICENSES.md` from `10/20` to all `20/20` `SOURCES` and `12/12` `CLAIMS`, flagged unconfirmed licenses/URLs and mapped actual media directories (`src/assets/images/`, `src/assets/images-webp/`, `public/assets/aistudio/`, `public/audio/`).
  - Synced `docs/ARCHITECTURE.md`, `docs/TECHNICAL_SPEC.md`, `docs/ROADMAP.md`, `docs/DESIGN_SYSTEM.md`, `docs/UX_DESIGN.md`, `docs/CONTENT_MODEL.md`, `docs/DATA_DICTIONARY.md`, `docs/METHODOLOGY.md`, `docs/MIGRATION_GUIDE.md`, `docs/VALIDATION_REPORT.md`, `docs/CHANGELOG.md`, `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md` (Section 8 Post-Audit Hardening Addendum), and `docs/README.md` with zero fabricated `D-004` legal claims.
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (`vitest run`): `RUN`, exit code `0` — **13/13 test files passed, 150/150 tests passed** in `9.62s` (`phase7Ui.test.ts`: `5` tests).
  - `npm run build` (`vite build`): `RUN`, exit code `0` — `50` unique precache entries (`8,198.57 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`; entry `dist/assets/index-BN_ImYo3.js` = `742.96 kB` (`194.30 kB` gzip); `dist/` total = `28,698,770 B` (`27.37 MB`, `173` files).
  - Stale docs check (`grep` for `public/sw.js`, `public/assets/tarot`, `example.org`, `server.ts`, `majorArcana.ts`, `minorArcana.ts` across `README.md`, `CLAUDE.md`, `docs/`): `RUN`, exit code `0` (only intentional historical references in `DECISIONS.md` / `KNOWLEDGE_V4_2_FINAL_AUDIT.md` / `ROADMAP.md` / `TECHNICAL_SPEC.md` / `CHANGELOG.md`).
- **Status Note:** `HEAD: NOT_VERIFIABLE` (`.git` absent in container).

### Prod Hotfix (`LazyViewBoundary.tsx`), Mini-Batch 8a & PHASE 9 Final Verification (`2026-12-13`)
- **`LazyViewBoundary.tsx` Prod Hotfix (`lazyViews.test.ts` `8` tests):**
  - Moved `React.lazy` wrapper creation out of `useMemo` in `RetryableLazyComponent` into a closure `lazyByGeneration` `Map<number, ReturnType<typeof lazy>>` keyed by retry `generation` inside `lazyWithRetry`, eliminating the infinite Suspense remount loop when initial mount suspends.
  - Added regression test verifying `lazyImpl` executes once per `generation` across repeated renders and recreates only on `generation` increment, plus SSR `renderToReadableStream` smoke test with real `React.lazy` and dynamic `import('../views/ShopView')` resolving cleanly without hanging.
- **Mini-Batch 8a Summary (`EncyclopediaView.tsx`, `interpretationSystem.test.ts`, `DECISIONS.md`, `KNOWLEDGE_V4_2_FINAL_AUDIT.md`, `VALIDATION_REPORT.md`):**
  - Removed unconfirmed `selectedCard.license` footer line (`selectedCard.sourceAttribution` preserved), `{src.license}`, and `<a href={src.url}>` links (`src.title` rendered as plain text) from `src/views/EncyclopediaView.tsx` without mutating underlying `tarotLibrary.ts` or `SOURCES` data.
  - Added test #6 in `src/domain/interpretationSystem.test.ts` (`45` tests total) verifying across all `src/views/*.tsx` and `src/components/*.tsx` sources and `EncyclopediaView` RU/UK/EN SSR output that `.license` and `<a href={...url}>` source links never render.
  - Updated `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md` header (`zero warnings` scoped strictly to `validateKnowledgePackageIntegrity`, baseline commit `5386902a9e70088fab196d6b7c580cfd89290a28`, verified / local tests / unverified breakdown, `Открытые вопросы владельца` block), `docs/DECISIONS.md` (`D-004` listing both `ProvenanceFooter.tsx` & `EncyclopediaView.tsx`; `D-005` adding `card_combinations` items #5–#6), and `docs/VALIDATION_REPORT.md` (`153/153`).
- **PHASE 9 End-to-End Verification (`RUN`):**
  - `npm ci --dry-run`: `RUN`, exit code `0`.
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (default container TZ, `TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`): `RUN`, exit code `0` in all 3 timezones — **13/13 test files passed, 153/153 tests passed** in `9.60s`.
  - `npm run build` (`vite build`): `RUN`, exit code `0` (`4.69s`) — `dist/` = **`28,697,956 B` (`27.37 MB`, `173` files)** vs `PHASE 6A` baseline `111,525,786 B` (`106.36 MB`, **`-74.3%`**); entry JS `dist/assets/index-13at8-vW.js` = **`743.00 kB` (`194.33 kB` gzip)** vs `8,049.32 kB` (`1,727.02 kB` gzip, **`-90.8%` raw / `-88.7%` gzip**); `50` Workbox precache entries (`8,197.78 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`.
- **Status Note:** `HEAD: NOT_VERIFIABLE` (`.git` absent in container). All local phases `PHASE 0–9` are `COMPLETED_LOCAL`.

### BATCH 10.1 Verification & Decisions Applied (`2026-12-14`)
- **Provenance UI Flag (`src/components/ProvenanceFooter.tsx`):**
  - Exported single feature flag `SHOW_PROVENANCE_UI = false`, `ProvenanceUiContext`, and `useShowProvenanceUi()`. When `false` (default), `ProvenanceFooter` returns `null`, hiding provenance origin, editorial status, confidence level, page/section attribution, and expandable `Источники (N)` across `CardInterpretationBlocks.tsx` (`DailyView`, `SpreadsView`, `SolarView`, `HistoryView`, `EncyclopediaView`), `ReadingSynthesisPanel.tsx` (`SpreadsView`, `SolarView`, `HistoryView`), and `EncyclopediaView.tsx` sections.
  - `src/components/ReadingSynthesisPanel.tsx`: Preserved non-provenance tarot structural `interactionLabel` (e.g. contradiction / sequence) when `ProvenanceFooter` is hidden.
  - `src/views/EncyclopediaView.tsx`: Gated the entire bottom `{/* Sources & Provenance */}` drawer (`sourceTitle`, `selectedCard.sourceAttribution`, `sourcesAndClaimsBtn`, `provenance.claims`, `provenance.sources`) with `useShowProvenanceUi()`.
  - `src/views/SpreadsView.tsx`: Gated `{activeSpread.sourceAttribution}` header line with `useShowProvenanceUi()`.
  - **Intentionally Visible Non-Provenance Notices:** Structural `interactionLabel` in `ReadingSynthesisPanel`, wellbeing/method disclaimers (`DailyView`, `EncyclopediaView`, `SolarView`), non-clinical psychology framing (`epistemicNote`), completeness `statusBadges`, and `jungianLensBadge`.
  - **Data Integrity Preserved:** All `SOURCES`, `CLAIMS`, JSON registries, types, and `validateKnowledgePackageIntegrity` remain untouched.
- **Tests (`src/domain/interpretationSystem.test.ts` — `46` tests):**
  - Updated Phase 5 provenance/UI tests (`Test 1`, `Test 4`, `Test 5`, `Test 6`) to execute under `ProvenanceUiContext.Provider value={true}` and added `Test 7` verifying that with default `SHOW_PROVENANCE_UI = false`, SSR HTML across `CardInterpretationBlocks`, `ReadingSynthesisPanel`, `EncyclopediaView`, and `DailyView` (`RU/UK/EN`) plus `SpreadsView.tsx` contains zero provenance/status/confidence/sources/claims/sourceAttribution UI text.
- **15 Unused JPGs Deleted (`public/assets/aistudio/`):**
  - Verified `0` references across `src/`, `vite.config.ts`, tests, JSON manifests, and `docs/` (`ARCANA_CORRECTION_PROGRESS.md` excluded), then deleted all `15` JPG files (`7,178,677` B / `6.85 MB`). All `89` original JPGs in `src/assets/images/` remain untouched.
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (default container TZ, `TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`): `RUN`, exit code `0` in all 3 timezones — **13/13 test files passed, 154/154 tests passed**.
  - `npm run build` (`vite build`): `RUN`, exit code `0` (`7.00s`) — `dist/` = **`21,519,678 B` (`20.52 MB`, `158` files)** (`-6.85 MB` vs `PHASE 9` `27.37 MB`); entry JS `dist/assets/index-encqrHIX.js` = **`743.00 kB` (`194.32 kB` gzip)**; `50` Workbox precache entries (`8,198.17 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`.

### BATCH 10.2 Verification & Registry Deduplication (`2026-12-14`)
- **(a) Pre-Cleanup Source ID Usage Audit (20 IDs):**
  - Across all 5 JSON modules (`thematic_interpretations_7c12996e.json`, `visual_symbolism_365cbf43.json`, `psychology_profiles_01325e62.json`, `tradition_correspondences_19e65d7c.json`, `card_combinations_bbc30f8f.json`), `provenance.claimRefs` (`0`) and raw JSON `contextProvenance` (`0`) had zero occurrences; `record.provenance.sourceRefs` counts (plus `SOURCES`, `CLAIMS`, `TRADITIONS`, `SPREADS`, `interpretationsV4.ts`, `v42Loaders.ts`) prior to cleanup:

| Source ID | `SOURCES` | `CLAIMS` | `TRADITIONS` | `SPREADS` | `interpretationsV4` | `v42Loaders` | JSON `sourceRefs` total (breakdown) | Action in `BATCH 10.2` |
|---|---:|---:|---:|---:|---:|---:|---|---|
| `src-waite-1910` | 1 | 1 | 1 | 0 | 0 | 0 | `967` (`780` thematic, `156` symbolism, `31` combos) | Kept |
| `src-book-t-1912` | 1 | 2 | 1 | 0 | 0 | 0 | `342` (`312` thematic, `26` corr, `4` combos) | Kept |
| `src-regardie-gd-1940` | 1 | 1 | 1 | 0 | 0 | 0 | `0` (received `182` JSON + `CLAIMS`/`TRADITIONS`/`SPREADS` links) | Canonical Regardie target |
| `src-crowley-thoth-1944` | 1 | 1 | 1 | 0 | 0 | 0 | `559` (`312` thematic, `78` symbolism, `160` corr, `9` combos) | Kept |
| `src-marseille-bnf-1639` | 1 | 1 | 1 | 0 | 0 | 0 | `0` | Kept |
| `src-marseille-bnf-1734` | 1 | 1 | 1 | 0 | 0 | 0 | `22` (`22` thematic) | Kept |
| `src-dummett-1981` | 1 | 1 | 1 | 0 | 0 | 0 | `122` (`22` thematic, `100` symbolism) | Kept |
| `src-etteilla-1783` | 1 | 1 | 1 | 0 | 0 | 0 | `149` (`128` thematic, `20` corr, `1` combo) | Kept |
| `src-pooley-2023` | 1 | 1 | 1 | 0 | 0 | 0 | `117` (`96` thematic, `20` corr, `1` combo) | Kept |
| `src-papus-1892` | 1 | 1 | 1 | 0 | 0 | 0 | `147` (`88` thematic, `56` corr, `3` combos; +`44` split) | Canonical Papus target |
| `src-levi-1854` | 1 | 1 | 1 | 0 | 0 | 0 | `124` (`66` thematic, `56` corr, `2` combos; +`44` split) | Canonical Lévi target |
| `src-jung-1959` | 1 | 1 | 1 | 0 | 1 | 0 | `11` (`11` combos; +`680` JSON + `SPREADS` links) | Canonical Jung target |
| `src-neher-1996` | 1 | 1 | 1 | 0 | 1 | 0 | `680` (`624` thematic, `56` psych) | Kept |
| `src-golden-dawn-regardie` | 1 | 1 | 1 | 1 | 0 | 0 | `182` (`156` thematic, `26` corr) | **Removed** → `src-regardie-gd-1940` |
| `src-marseille-converse` | 1 | 1 | 1 | 0 | 0 | 0 | `167` (`88` thematic, `78` symbolism, `1` combo) | **Kept unedited** (`#7`) |
| `src-french-occult-levi-papus` | 1 | 1 | 1 | 0 | 0 | 0 | `44` (`44` thematic) | **Removed** → `['src-levi-1854', 'src-papus-1892']` |
| `src-jung-archetypes` | 1 | 1 | 1 | 2 | 1 | 0 | `680` (`624` thematic, `56` psych) | **Removed** → `src-jung-1959` |
| `src-arcana-library-v1` | 1 | 1 | 1 | 0 | 2 | 1 | `1092` (`1092` thematic) | Kept |
| `src-arcana-expansion-v1` | 1 | 4 | 2 | 1 | 3 | 6 | `0` | Kept |
| `src-arcana-editorial-v4` | 1 | 2 | 1 | 32 | 2 | 7 | `3152` (`2858` thematic, `100` symbolism, `134` psych, `60` combos) | Kept |

- **(b) Deduplication & Redirects (`src/` + JSON Modules):**
  - Removed the 3 duplicate keys from `SOURCES` (`src/data/knowledge/sourcesAndClaims.ts`: `20 → 17`) and `public/assets/aistudio/sources_registry_a386a6da.json` (`20 → 17`) without copying dates, titles, or metadata from deleted entries.
  - Redirected & deduplicated `sourceRefs` across `CLAIMS` (`sourcesAndClaims.ts`), `TRADITIONS` (`traditionsAndDecks.ts`), `SPREADS` (`spreadsV4.ts`), `interpretationsV4.ts`, `thematic_interpretations_7c12996e.json` (`824` records updated), `psychology_profiles_01325e62.json` (`56` records updated), and `tradition_correspondences_19e65d7c.json` (`26` records updated).
  - Verified `0` remaining occurrences of `src-golden-dawn-regardie`, `src-jung-archetypes`, and `src-french-occult-levi-papus` across `src/` (outside intentional negative test assertions) and `public/assets/aistudio/`.
- **(c) Registry Alignment, Strict Parity & `src-marseille-converse`:**
  - Aligned `sourceType`, `title`, `author`, `date` (`String(year)`), `publisher`, and `url` in `public/assets/aistudio/sources_registry_a386a6da.json` with runtime `SOURCES` (truth), preserving `license`, `secondaryUrl`, `supports`, `usage`, and `traditions`.
  - Intentionally left `src-marseille-converse` completely unedited in `SOURCES` and JSON (`#7`: `"converse"` vs `"conver"` typo in `id`, mixed `Conver / Camoin / Jodorowsky` authorship, and `historical_book` type).
  - Extended `validateSourcesRegistryParity` (`src/validation/integrityValidator.ts`) to strictly enforce `sourceType`, trimmed `title`, `author`, `year`/`date`, and `url` parity, and added negative mismatch tests in `src/validation/knowledgePackage.test.ts`.
  - Synced `docs/SOURCES_AND_LICENSES.md` (`17/17`), `docs/DECISIONS.md` (`D-004`/`D-005`), `docs/CONTENT_MODEL.md`, `docs/DATA_DICTIONARY.md`, `docs/VALIDATION_REPORT.md`, `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md`, and `docs/README.md`.
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (default container TZ, `TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`): `RUN`, exit code `0` in all 3 timezones — **13/13 test files passed, 154/154 tests passed** (`13.12s`).
  - `npm run build` (`vite build`): `RUN`, exit code `0` (`7.53s`) — `dist/` = **`21,511,889 B` (`20.52 MB`, `158` files)**; entry JS `dist/assets/index-DWJgn6tL.js` = **`743.00 kB` (`194.32 kB` gzip)**; `50` Workbox precache entries (`8,190.56 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`.

### BATCH 10.3 Verification & Additional-Tradition Combinations (`2026-12-14`)
- **Domain & Types (`src/domain/types.ts`, `src/domain/synthesis.ts`):**
  - Added `traditionId?: TraditionId` and `traditionName?: LocalizedText` on `MatchedCardCombination`, plus `additionalCombinations?: MatchedCardCombination[]` on `ReadingSynthesis`.
  - Opened `isSynthesisSupportedForTradition` for all 8 traditions in `TRADITIONS_BY_ID`, exported `computeAdditionalTraditionCombinations` and `resolveReadingContextKey`, and added `additionalTraditions?: AdditionalTraditionId[]` to `synthesizeReading`.
  - Enforced `tradition.supportsReversed === false` across AST evaluation, `orientationInteractions: []`, `aiSynthesisPrompt`, and `closingGuidance` (`upright`), while sourcing non-editorial `closingGuidance` strictly from authentic `getInterpretation(...)` without ARCANA prose fallback. Primary `summary` excludes `additionalCombinations` so traditions never blend silently.
- **UI, Views & i18n (`src/components/ReadingSynthesisPanel.tsx`, `src/views/SpreadsView.tsx`, `src/views/SolarView.tsx`, `src/views/HistoryView.tsx`, `src/i18n/translations.ts`):**
  - Enabled additional-tradition combination output strictly in `comparison` (under dedicated `additional-combinations-section` using `enabledAdditionalTraditions`) and `additional_only` modes (active `standaloneTraditionId` synthesis with `active-tradition-synthesis-label`), while `primary` mode ignores `enabledAdditionalTraditions`.
  - Rendered explicit localized `combination-tradition-label` (`Традиция: ...` / `Традиція: ...` / `Tradition: ...`) on additional-tradition and standalone cards; propagated `contextKey` through `SpreadsView`, `SolarView`, and `HistoryView` and saved comparison/standalone snapshots in `finalizeReading` / `finalizeSolar`.
  - Preserved `SHOW_PROVENANCE_UI = false` (`ProvenanceFooter` hidden; zero `card_combinations_bbc30f8f.json` changes).
- **Tests & Docs (`src/domain/synthesis.test.ts`, `src/domain/interpretationSystem.test.ts`, `docs/DECISIONS.md`, `docs/VALIDATION_REPORT.md`):**
  - Updated `isSynthesisSupportedForTradition` assertions across all 8 traditions, added tests covering all `21` additional-only combinations across all `6` additional traditions (`thoth`, `golden_dawn`, `french_occult`, `jungian_lens`, `marseille`, `etteilla`), `supportsReversed=false` compliance, and non-fallback on missing Marseille Minors.
  - Added `Test 8` in `interpretationSystem.test.ts` verifying `ReadingSynthesisPanel` SSR across `RU/UK/EN` in `primary`, `comparison`, and `additional_only` modes with strict locale hygiene.
  - Synced `docs/DECISIONS.md` (`D-005` #4) and `docs/VALIDATION_REPORT.md` (`155/155`).
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (default container TZ, `TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`): `RUN`, exit code `0` in all 3 timezones — **13/13 test files passed, 155/155 tests passed** (`13.15s`).
  - `npm run build` (`vite build`): `RUN`, exit code `0` (`8.10s`) — `dist/` = **`21,518,213 B` (`20.52 MB`, `158` files)**; entry JS `dist/assets/index-t9Y5hY2W.js` = **`743.88 kB` (`194.50 kB` gzip)**; `50` Workbox precache entries (`8,196.74 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`.

### BATCH 11.1 Verification — Card Combinations & Russian Typo Audit (`2026-12-14`)
- **Minimal JSON Diff (`public/assets/aistudio/card_combinations_bbc30f8f.json` — zero reformatting):**
  - **(a) Promoted to base systems (`"rws"`, `"arcana_editorial"`, preserving prior tradition & zero edits to texts/provenance/confidence/editorialStatus):** `combo-v42-10-wheel-justice` (`marseille`), `combo-v42-12-judgement-world` (`french_occult`), `combo-v42-13-magician-acewands` (`golden_dawn`), `combo-v42-44-sevenwands-ninewands` (`golden_dawn`), `combo-v42-53-fivewands-justice` (`golden_dawn`).
  - **(a) Retained in `golden_dawn` only:** `combo-v42-57-sixwands-sun` kept as `["golden_dawn"]` (`pageOrSection` references Golden Dawn Tiphereth attribution; note logged that body text is neutral and any further change remains with owner).
  - **(b) Russian Typo Fixes & Full-JSON Search Audit (`/трет/i` across all `60` records `interpretation.ru`):**
    - Fixed `combo-v42-08-hermit-devil`: `"Третий светильник уединения"` → `"Светильник уединения"`.
    - Fixed `combo-v42-39-kingswords-ninecups`: `"Третий, ясный стратегический ум"` → `"Трезвый, ясный стратегический ум"`.
    - Full-file search result (`grep /[Тт]рет[иь]/` across all 60 `interpretation.ru` texts): only 3 total matches found prior to fix — #1 `combo-v42-08-hermit-devil` (fixed), #2 `combo-v42-39-kingswords-ninecups` (fixed), #3 `combo-v42-22-moon-twoswords` (substring `"смотреть"` — valid Russian verb, untouched). Zero other occurrences of `"Третий"`/`"третий"` exist in `card_combinations_bbc30f8f.json`.
- **Tests & Docs (`src/domain/synthesis.test.ts`, `docs/DECISIONS.md`):**
  - Added assertions verifying all 5 promoted combinations match in both `'arcana_editorial'` and `'rws'` (while retaining prior tradition), `combo-v42-57-sixwands-sun` stays excluded from base systems, single-additional-tradition combinations total **`16`** (`thoth`: `9`, `jungian_lens`: `3`, `french_occult`: `2`, `golden_dawn`: `1`, `etteilla`: `1`), fixed Russian strings on `combo-08`/`combo-39`, and `validateKnowledgePackageIntegrity` reports `0` errors.
  - Updated `docs/DECISIONS.md` (`D-005` #5 closed with per-record decisions).
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (default container TZ, `TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`): `RUN`, exit code `0` in all 3 timezones — **13/13 test files passed, 155/155 tests passed** (`14.45s`).
  - `npm run build` (`vite build`): `RUN`, exit code `0` (`8.46s`) — `dist/` = **`21,518,327 B` (`20.52 MB`, `158` files)**; entry JS `dist/assets/index-BnMMEcy0.js` = **`743.88 kB` (`194.50 kB` gzip)**; `50` Workbox precache entries (`8,196.85 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`.

---

### BATCH 11.2 Verification — Additional Traditions Preparation Pool (`2026-12-15`)
- **Single Flag, Public Whitelist & Sanitizer (`src/domain/interpretationVisibility.ts`):**
  - Exported `SHOW_ADDITIONAL_TRADITIONS = false`, `PUBLIC_TRADITION_IDS = ['arcana_editorial', 'rws'] as const`, `isPublicTraditionId`, `resolveShowAdditionalTraditions`, `sanitizeInterpretationConfig`, and `sanitizeUserSettings` (re-exported via `src/components/InterpretationSettingsPanel.tsx`).
  - When `SHOW_ADDITIONAL_TRADITIONS` is `false`, `sanitizeInterpretationConfig` restricts `baseInterpretationSystem` to `PUBLIC_TRADITION_IDS` (fallback `'arcana_editorial'`), forces `interpretationDisplayMode: 'primary'`, clears `enabledAdditionalTraditions: []`, and sets `standaloneTraditionId: undefined`.
- **Non-Destructive Input Gating Across Storage, App, Panels & Views (`0` edits to knowledge JSON, `types/knowledge.ts`, `SOURCES`/`CLAIMS`, `integrityValidator.ts`, `synthesizeReading`):**
  - `src/infrastructure/storage.ts` & `src/infrastructure/encyclopediaReview.ts`: Applied `sanitizeInterpretationConfig` / `sanitizeUserSettings` at `extractInterpretationConfig`, `loadSettings`, `loadSettingsFromFallback`, `exportAllLocalData`, `importLocalData`, `loadEncyclopediaReviewConfig`, and `saveEncyclopediaReviewConfig` while preserving previously saved hidden additional-tradition preferences in IndexedDB and `localStorage` across reads, imports, and `ARCANA` ↔ `RWS` switching.
  - `src/App.tsx`: Reads raw stored settings internally and derives memoized `settings` & `interpretationConfig` via `sanitizeUserSettings`, preserving raw hidden fields on unrelated settings saves (`handleUpdateSettings`, `handlePersistSoundEnabled`).
  - `src/components/InterpretationSettingsPanel.tsx`: Exports `AdditionalTraditionsUiContext` & `useShowAdditionalTraditions`, filters Block 1 strictly to `PUBLIC_TRADITION_IDS` (`ARCANA` and `Classic RWS`), and hides Block 2 ("Display Mode" + standalone `<select>`) and Block 3 ("6 Additional Traditions") when `false`.
  - `src/views/ProfileView.tsx`, `src/views/EncyclopediaView.tsx`, `src/views/DailyView.tsx`, `src/views/SpreadsView.tsx`, `src/views/SolarView.tsx`, `src/components/CardInterpretationBlocks.tsx`, `src/components/ReadingSynthesisPanel.tsx`: Enforced sanitized public configs on all live screens and panels (and cleared `additionalCombinations` on non-historical `ReadingSynthesisPanel` renders).
  - `src/views/HistoryView.tsx`: Passes `isHistoricalSnapshot` to both `CardInterpretationBlocks` and `ReadingSynthesisPanel` (plus synchronous `canRenderSavedDirectly` in `ReadingSynthesisPanel` for saved snapshots) so historical readings containing saved additional-tradition `interpretationSnapshots` / `synthesisSnapshot` render intact without truncation.
- **Tests (`src/domain/interpretationSystem.test.ts` — `53` tests):**
  - Opted existing `PHASE 2` / `Encyclopedia` / `BATCH 10.3` multi-tradition tests into `{ showAdditionalTraditions: true }` / `AdditionalTraditionsUiContext.Provider value={true}`.
  - Added `6` dedicated `BATCH 11.2` tests under default `SHOW_ADDITIONAL_TRADITIONS = false` verifying `PUBLIC_TRADITION_IDS`, hidden settings UI in `RU/UK/EN` (`InterpretationSettingsPanel`, `ProfileView`, `EncyclopediaView`), `sanitizeInterpretationConfig` edge cases (`comparison + thoth`, `thoth + additional_only + etteilla`), non-destructive preservation of raw IndexedDB/`localStorage` preferences, zero live additional-tradition leaks in `ReadingSynthesisPanel`/`CardInterpretationBlocks`/`DailyView`, and full preservation of historical additional-tradition snapshots in `HistoryView`.
- **Documentation (`docs/TRADITIONS_PREPARATION_POOL.md`, `docs/DECISIONS.md`, `docs/VALIDATION_REPORT.md`, `README.md`):**
  - Created `docs/TRADITIONS_PREPARATION_POOL.md` documenting exact post-`11.1` combination counts, known issues per tradition + general blockers, non-destructive architecture, and the unlock checklist.
  - Added `D-006` to `docs/DECISIONS.md` and synced `README.md` & `docs/VALIDATION_REPORT.md` (`161/161`).
- **Checks (`RUN`):**
  - `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
  - `npm test` (default container TZ, `TZ=Pacific/Kiritimati`, `TZ=America/Los_Angeles`): `RUN`, exit code `0` in all 3 timezones — **13/13 test files passed, 161/161 tests passed**.
  - `npm run build` (`vite build`): `RUN`, exit code `0` (`7.43s`) — `dist/` = **`21,521,060 B` (`20.52 MB`, `155` files)**; entry JS `dist/assets/index-CE3xY9HD.js` = **`977.00 kB` (`259.04 kB` gzip)**; `47` Workbox precache entries (`8,199.75 KiB`), `dist/sw.js` + `dist/workbox-afac4cd2.js`.

---

## 6. Next Task & Open Owner Items

- **Status Note:** All requested `BATCH 10.1`, `BATCH 10.2`, `BATCH 10.3`, `BATCH 11.1`, and `BATCH 11.2` changes are `COMPLETED_LOCAL` (not pushed).
- **Remaining Open Items:** Legal licenses (`CC BY-SA 4.0`, `Public Domain` in data, `D-004`), audio rights (`reiki.mp3`, `app_music3.mp3`), `src-marseille-converse` canonical `id`/author/type (`#7`), demo shop catalog URLs (`D-005` #1), dual lockfiles (`package-lock.json` + `bun.lock`, `D-005` #2), `feb29Policy` (`D-005` #3), `card_combinations` editorial/confidence calibration (`D-005` #6), `combo-v42-57-sixwands-sun` neutral-text vs Tiphereth attribution note, and unlocking checklist items in `docs/TRADITIONS_PREPARATION_POOL.md` (`D-006`).

