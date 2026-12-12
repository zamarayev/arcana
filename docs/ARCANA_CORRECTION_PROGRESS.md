# ARCANA — Master Correction Task v2 Progress Ledger

- **Task Protocol:** `ARCANA — MASTER CORRECTION TASK v2`
- **Reference Baseline Commit (Owner-Stated):** `5386902a9e70088fab196d6b7c580cfd89290a28` (`zamarayev/arcana`, branch `main`)
- **Actual Workspace HEAD Check:** `HEAD: NOT_VERIFIABLE` (`.git` directory is absent in the Google AI Studio container `/app/applet`; `git rev-parse HEAD` cannot verify a local commit object).
- **Start Date:** `2026-12-11` (Updated to `v2` protocol: `2026-12-12`)
- **Current Phase:** `PHASE 0 — Инвентаризация и baseline` (`COMPLETED_LOCAL`)
- **Current Batch:** `Batch 0.1` (`COMPLETED_LOCAL`; stopped cleanly awaiting user `"Продолжить"` for `PHASE 1`)
- **Allowed Statuses:** `NOT_STARTED` | `IN_PROGRESS` | `COMPLETED_LOCAL` | `NEEDS_REVIEW` | `NEEDS_OWNER_DECISION` | `BLOCKED` | `PUBLISHED`

> **Note on Prior Local Edits (`v1` -> `v2` Transition):** Before `MASTER CORRECTION TASK v2` was issued, prior local edits had already been applied to `card_combinations_bbc30f8f.json`, `synthesisRules.ts`, `v42Loaders.ts`, `astSynthesis.ts`, `ReadingSynthesisPanel.tsx`, `sources_registry_a386a6da.json`, `integrityValidator.ts`, `storage.ts`, `App.tsx`, `translations.ts`, and test files. Under `v2` protocol, every defect hypothesis has been re-verified against the **actual current workspace files**, preserving valid prior local fixes while scheduling every remaining `v2` requirement across `PHASE 1–9`.

---

## 1. Master Phase Tracker (`v2`)

| Phase | Name | Priority | Status | Notes |
|---|---|---|---|---|
| PHASE 0 | Инвентаризация, CI, Lockfile и Baseline | CRITICAL | `COMPLETED_LOCAL` | `.github/workflows/ci.yml` + `package-lock.json` created; baseline `RUN` verified. |
| PHASE 1 | Надёжность локального хранилища (`storage.ts` + `fake-indexeddb`) | CRITICAL | `NOT_STARTED` | `(a)–(c)` already fixed locally; `(d)–(g)` + `fake-indexeddb` scheduled in `Batch 1.1–1.2`. |
| PHASE 2 | Единый реестр источников и строгая валидация | HIGH | `NOT_STARTED` | `20/20` ID parity fixed earlier; strict `v2` metadata-no-invention check pending. |
| PHASE 3 | Изоляция традиций в `card_combinations` и синтезе | HIGH | `NOT_STARTED` | 60 records & engine/UI isolated earlier; formal `NEEDS_OWNER_DECISION` + 60-combo tests pending. |
| PHASE 4 | Исправление календарной границы Соляра (Local vs UTC + TZ CI) | HIGH | `NOT_STARTED` | Confirmed UTC bug in `solar.ts`; TZ CI matrix scheduled in Phase 4. |
| PHASE 5 | Прослеживаемость (`provenance`, `confidence`, `sourceRefs`) в UI + i18n | MEDIUM | `NOT_STARTED` | Confirmed missing per-context `confidence` & expandable `sourceRefs` in `CardInterpretationBlocks.tsx`. |
| PHASE 6A | Измерение бандла и план оптимизации (без переписывания) | HIGH | `NOT_STARTED` | Measurement-only step; stops for owner approval before 6B. |
| PHASE 6B | Code Splitting, Fonts, PWA Icons & Offline-First `sw.js` | HIGH | `NOT_STARTED` | Awaits Phase 6A metrics and approval. |
| PHASE 7 | Контрастность (360–390px) и честная демо-витрина (`example.org`) | MEDIUM | `NOT_STARTED` | Confirmed active `example.org` links in `ShopView.tsx` & low-contrast `#8E89A2` text. |
| PHASE 8 | Синхронизация документации и лицензий (`D-002`, `D-004`, specs) | LOW | `NOT_STARTED` | Confirmed stale `v4.0`, `tsx server.ts`, `D-002` EN deferral, partial source docs. |
| PHASE 9 | Финальная проверка и полный Audit Report | FINAL | `NOT_STARTED` | Final end-to-end verification across RU/UK/EN, TZ, storage, bundle, and docs. |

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
| **P1-(d)** | Opens a fresh IDB connection per call and never closes (`db.close()`) | `CONFIRMED` | `openDatabase()` (`storage.ts:303`) calls `window.indexedDB.open` per operation and never closes handles after transaction completion or reuses a singleton handle. |
| **P1-(e)** | Uncaught exception inside `req.onsuccess` leaves Promise unresolved | `PARTIAL` | `createdAt ?? ''` guarded, but `req.onsuccess` bodies in `loadSettings` (`397`), `loadReadings` (`465`), and `loadSyncQueueCount` (`578`) are not wrapped in `try/catch`. |
| **P1-(f)** | `importLocalData`: validates only `app`/`Array.isArray`, doesn't check `createdAt`, overwrites newer readings, returns imprecise count | `PARTIAL` | `id`/`cards` validated & `importedCount` tracked earlier, **but** `createdAt` string is NOT validated, older exports overwrite newer local records without `revision`/`updatedAt` check, and skipped/failed counts are omitted. |
| **P1-(g)** | Fallback `localStorage` data written while IDB failed is never synced back into IDB when IDB recovers | `CONFIRMED` | No fallback-to-IDB reconciliation/merge or post-sync cleanup exists in `storage.ts`. |
| **P1-UI** | Honest `syncEnabled` status across RU/UK/EN | `NOT_REPRODUCED` | `ProfileView.tsx` & `translations.ts` state local-only queue; still re-verify RU/UK/EN copy & `fake-indexeddb` integration in Phase 1. |
| **P2-1** | `sources_registry_a386a6da.json` (`13`) vs `SOURCES` (`20`) parity + metadata fabrication guard | `PARTIAL` | Parity expanded to `20/20` locally earlier; under `v2` rule #2, verify the 7 added JSON entries did not introduce fields absent in `SOURCES` (`supports`/`usage`) without justification; clean up in Phase 2. |
| **P2-2** | `integrityValidator.ts` gaps (`curated_combination`, AST refs, `applicableTraditions`, `contextProvenance`) | `NOT_REPRODUCED` | Already enforced locally prior to `v2`; re-verify cleanly in Phase 2. |
| **P3-1** | Cross-tradition leakage in 60 `card_combinations` + engine + `ReadingSynthesisPanel` | `PARTIAL` | 60 records, `synthesisRules.ts`, `v42Loaders.ts`, `astSynthesis.ts`, and `ReadingSynthesisPanel.tsx` isolated locally earlier; Phase 3 still needs full 60-record coverage/duplicate test assertions and formal `NEEDS_OWNER_DECISION` note for `thoth`/`etteilla` synthesis support (`synthesis.ts:28`). |
| **P4-1** | `computeSolarCycle` uses `getUTCFullYear/Month/Date` instead of local calendar date when defaulting to `new Date()` | `CONFIRMED` | `src/domain/solar.ts:77-79` uses UTC components; `SolarView.tsx:89` passes `new Date()`. |
| **P5-1** | `CardInterpretationBlocks.tsx` omits per-context `confidence` & expandable full `provenance.sourceRefs` | `CONFIRMED` | `CardInterpretationBlocks.tsx:208-223, 411-417` renders origin/status and only `pageOrSection` or first source title; `confidence` and expandable sources list are absent. |
| **P6-1** | Heavy `~8.04 MB` JS chunk (`v42Loaders` static imports), external Google Fonts, SVG-only manifest, `sw.js` missing precache for split assets | `CONFIRMED` | `dist/assets/index-4IyBBjov.js` = `8,039.89 kB` (`1,724.59 kB` gzip); `index.html:20-25` loads Google Fonts CDN; `public/manifest.webmanifest` lacks 192/512 PNG icons; `public/sw.js` caches only 4 shell URLs. |
| **P7-1** | `shop.ts` uses 4 `https://example.org/...` links as active buttons + mobile `360–390px` contrast audit | `CONFIRMED` | `src/data/shop.ts:31,53,75,97` + `ShopView.tsx:137-145`; `EncyclopediaView.tsx:1034` has low-contrast `#8E89A2` text on dark background. |
| **P8-1** | Stale/contradictory docs (`README.md` `v4.0` & `tsx server.ts`, `D-002` RU/UK-only, `SOURCES_AND_LICENSES.md` 10/20, `KNOWLEDGE_V4_2_FINAL_AUDIT.md`, `CC BY-SA 4.0` vs `D-004`) | `CONFIRMED` | Verified across `README.md`, `docs/DECISIONS.md`, `docs/SOURCES_AND_LICENSES.md`, `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md`, `src/views/EncyclopediaView.tsx`. |

---

## 4. Open Questions Requiring Owner Decision (`NEEDS_OWNER_DECISION`)

1. **License of ARCANA Editorial Texts (`CC BY-SA 4.0` vs Pending Confirmation — `D-004`):** Hardcoded in `src/data/tarotLibrary.ts`, `src/data/knowledge/sourcesAndClaims.ts`, `src/views/EncyclopediaView.tsx`, `docs/SOURCES_AND_LICENSES.md` while `README.md`/`D-004` mark it unconfirmed. Options: (A) confirm `CC BY-SA 4.0`, (B) replace with `"All rights reserved / Pending owner confirmation"`, (C) choose another license.
2. **External Media Rights (`public/audio/reiki.mp3`, disabled `app_music3.mp3`, generated card art — `D-004`):** Remains pending owner confirmation in documentation; never fabricated.
3. **Synthesis Support for `thoth`, `etteilla`, and other additional traditions (`src/domain/synthesis.ts`):** `isSynthesisSupportedForTradition` currently allows `'arcana_editorial' | 'rws'` only; Phase 3 will document options cleanly (`NEEDS_OWNER_DECISION`) rather than silently altering product behavior.
4. **Shop Catalog Links (`src/data/shop.ts`):** Demo items currently use `example.org`. Phase 7 will convert them into an explicit non-clickable demo showcase unless owner supplies real catalog URLs.

---

## 5. Modified Files in `v2` Phase 0

- `.github/workflows/ci.yml` — Created CI workflow (`npm ci`, `npm run lint`, `npm test`, `npm run build`).
- `package-lock.json` — Generated lockfile matching `package.json` (`39,032` bytes).
- `docs/ARCANA_CORRECTION_PROGRESS.md` — Reset to `v2` Master Correction Task structure with `HEAD: NOT_VERIFIABLE`, `RUN`/`NOT_RUN` metrics, factual confirmation matrix (`CONFIRMED` / `PARTIAL` / `NOT_REPRODUCED`), and Phase 1 batch plan.

---

## 6. Exact Next Task & Proposed Batch Order for `PHASE 1`

**Next Action (awaiting user `"Продолжить"`):** Begin **`PHASE 1 — Надёжность локального хранилища`** in 2 bounded batches:

1. **Batch 1.1 (`src/infrastructure/storage.ts` — Connection Lifecycle, Read Safety & Fallback-to-IDB Sync):**
   - Fix **(d)**: Reuse a managed singleton IDB connection (and close safely on `onversionchange`/failure/wipe instead of leaking open handles per call).
   - Fix **(e)**: Wrap `req.onsuccess` bodies (`loadSettings`, `loadReadings`, `loadSyncQueueCount`) in `try/catch` so runtime exceptions resolve via fallback cleanly and never hang Promises.
   - Fix **(g)**: Reconcile `localStorage` fallback records/settings/queue back into IndexedDB on recovery (merge by `id`, higher `revision`, then newer `updatedAt`, preserving `deletedAt` tombstones, clearing fallback only after IDB `oncomplete`).
   - Verify honest `syncEnabled` copy across RU/UK/EN.
2. **Batch 1.2 (`src/infrastructure/storage.ts`, `src/views/ProfileView.tsx`, `src/i18n/translations.ts`, `package.json`, `src/infrastructure/storage.test.ts` — Conflict-Safe Import & `fake-indexeddb` Tests):**
   - Fix **(f)**: Strict validation in `importLocalData` (`id`, `cards`, `createdAt`), conflict-safe merge (never overwrite newer local record with older import), and structured return counts (`importedCount`, `skippedCount`, `failedCount` + updated `ProfileView` feedback in RU/UK/EN).
   - Install `fake-indexeddb` (devDependency) and expand `src/infrastructure/storage.test.ts` to cover real IDB write/read/abort/error/quota, fallback->IDB merge reconciliation, `importLocalData` conflict/validation cases, and `settings` normalization.
