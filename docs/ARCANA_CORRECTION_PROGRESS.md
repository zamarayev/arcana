# ARCANA — Master Correction Task v2 Progress Ledger

- **Task Protocol:** `ARCANA — MASTER CORRECTION TASK v2`
- **Reference Baseline Commit (Owner-Stated):** `5386902a9e70088fab196d6b7c580cfd89290a28` (`zamarayev/arcana`, branch `main`)
- **Actual Workspace HEAD Check:** `HEAD: NOT_VERIFIABLE` (`.git` directory is absent in the Google AI Studio container `/app/applet`; `git rev-parse HEAD` cannot verify a local commit object).
- **Start Date:** `2026-12-11` (Updated to `v2` protocol: `2026-12-12`)
- **Current Phase:** `PHASE 2 — Единый реестр источников и строгая валидация` (`COMPLETED_LOCAL`)
- **Current Batch:** `Batch 2.1` (`COMPLETED_LOCAL`; awaiting `"Продолжить"` for `PHASE 3`)
- **Allowed Statuses:** `NOT_STARTED` | `IN_PROGRESS` | `COMPLETED_LOCAL` | `NEEDS_REVIEW` | `NEEDS_OWNER_DECISION` | `BLOCKED` | `PUBLISHED`

> **Note on Prior Local Edits (`v1` -> `v2` Transition):** Before `MASTER CORRECTION TASK v2` was issued, prior local edits had already been applied to `card_combinations_bbc30f8f.json`, `synthesisRules.ts`, `v42Loaders.ts`, `astSynthesis.ts`, `ReadingSynthesisPanel.tsx`, `sources_registry_a386a6da.json`, `integrityValidator.ts`, `storage.ts`, `App.tsx`, `translations.ts`, and test files. Under `v2` protocol, every defect hypothesis has been re-verified against the **actual current workspace files**, preserving valid prior local fixes while scheduling every remaining `v2` requirement across `PHASE 1–9`.

---

## 1. Master Phase Tracker (`v2`)

| Phase | Name | Priority | Status | Notes |
|---|---|---|---|---|
| PHASE 0 | Инвентаризация, CI, Lockfile и Baseline | CRITICAL | `COMPLETED_LOCAL` | `.github/workflows/ci.yml` + `package-lock.json` created; baseline `RUN` verified. |
| PHASE 1 | Надёжность локального хранилища (`storage.ts` + `fake-indexeddb`) | CRITICAL | `COMPLETED_LOCAL` | `Batch 1.1–1.2` (`COMPLETED_LOCAL`): `(a)–(g)` resolved, IDB write fallback recovery, conflict-safe batch `importLocalData`, `fake-indexeddb` integration suite (`12` storage tests). |
| PHASE 2 | Единый реестр источников и строгая валидация | HIGH | `COMPLETED_LOCAL` | `Batch 2.1` (`COMPLETED_LOCAL`): stripped ungrounded `supports`/`usage`/date prose from the `7` added registry sources, enforced bidirectional URL parity & empty-title validation, verified `20/20` parity across all JSON modules. |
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
| **P1-(d)** | Opens a fresh IDB connection per call and never closes (`db.close()`) | `COMPLETED_LOCAL` (`Batch 1.1`) | Managed singleton connection (`openDatabase` reuses active handle for current `indexedDB` factory, deduplicates concurrent opens, closes on `onversionchange` / `wipeAllLocalData` / `closeDatabaseConnection()`); `importLocalData` uses single batch transaction `upsertReadingsBatch`. |
| **P1-(e)** | Uncaught exception inside `req.onsuccess` leaves Promise unresolved | `COMPLETED_LOCAL` (`Batch 1.1`) | Wrapped `req.onsuccess` bodies (`loadSettings`, `loadReadings`, `loadSyncQueueCount`, `readIdbSnapshot`) in `try/catch` settling via `resolveFallback(err)` before setting `settled = true`. |
| **P1-(f)** | `importLocalData`: validates only `app`/`Array.isArray`, doesn't check `createdAt`, overwrites newer readings, returns imprecise count | `COMPLETED_LOCAL` (`Batch 1.2`) | Added `isValidImportReading` (`id`, non-empty `cards` with `cardId`, `createdAt` timestamp check), conflict-safe merge against existing readings & tombstones (`pickNewerReading`), and structured `{ readingsCount, importedCount, skippedCount, failedCount, settings }` surfaced in `ProfileView.tsx` (`RU/UK/EN`). |
| **P1-(g)** | Fallback `localStorage` data written while IDB failed is never synced back into IDB when IDB recovers | `COMPLETED_LOCAL` (`Batch 1.1`) | Added `reconcileFallbackToIdb` (merges readings by `id`, higher `revision`, newer `updatedAt`, preserving tombstones; merges `syncQueue` & `settings`; clears `localStorage` fallback only inside `tx.oncomplete`); failed IDB writes fall back to `localStorage` and throw `StorageError` only if fallback also fails. |
| **P1-UI** | Honest `syncEnabled` status across RU/UK/EN + `fake-indexeddb` tests | `COMPLETED_LOCAL` (`Batch 1.2`) | Verified `syncExplanation`/`syncQueueHint` across RU/UK/EN; installed `fake-indexeddb` (`devDependencies`) and added real `IDBFactory` integration tests. |
| **P2-1** | `sources_registry_a386a6da.json` (`13`) vs `SOURCES` (`20`) parity + metadata fabrication guard | `COMPLETED_LOCAL` (`Batch 2.1`) | Cleaned the `7` added entries in `sources_registry_a386a6da.json` to keep strictly runtime `SOURCES`/`CLAIMS`/`TRADITIONS`-grounded fields (`author`, `title`, `date`, `publisher`, `traditions`, `sourceType`, `license`), removing synthetic `supports`/`usage` prose and invented URLs; tightened `validateSourcesRegistryParity` for bidirectional URL matching. |
| **P2-2** | `integrityValidator.ts` gaps (`curated_combination`, AST refs, `applicableTraditions`, `contextProvenance`) | `NOT_REPRODUCED` | Already enforced locally (`v42Loaders.ts` loads 100% of v4.2 module records `3424/334/134/262/60`, and `integrityValidator.ts` validates all provenance, AST card refs, `applicableTraditions`, `applicableContexts`, and `contextProvenance`). |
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

## 5. Modified Files in `v2` (`PHASE 0–2`)

- `.github/workflows/ci.yml` (**Batch 0.1**) — Created CI workflow (`npm ci`, `npm run lint`, `npm test`, `npm run build`).
- `package.json` (**Batch 1.2**) — Added `fake-indexeddb` in `devDependencies`.
- `package-lock.json` (**Batch 0.1 / Batch 1.2**) — Generated & updated lockfile matching `package.json`.
- `src/infrastructure/storage.ts` (**Batch 1.1–1.2**) — Managed singleton IDB connection (`openDatabase`, `closeDatabaseConnection`), `try/catch` in `req.onsuccess`, `localStorage` fallback on failed IDB writes, fallback-to-IDB reconciliation (`reconcileFallbackToIdb`), strict `isValidImportReading` (`createdAt` + `cards`), conflict-safe `importLocalData`, and `{ importedCount, skippedCount, failedCount }`.
- `src/views/ProfileView.tsx` & `src/i18n/translations.ts` (**Batch 1.2**) — Displayed imported/skipped/invalid record counts after JSON import in RU/UK/EN.
- `src/infrastructure/storage.test.ts` (**Batch 1.1–1.2**) — Expanded to `12` tests including real `fake-indexeddb` CRUD, fallback reconciliation, `importLocalData` validation & conflict protection, and settings normalization.
- `public/assets/aistudio/sources_registry_a386a6da.json` (**Batch 2.1**) — Removed ungrounded `supports`/`usage` prose and embellished `date`/`sourceType` notes from the `7` added entries so only runtime `SOURCES`/`CLAIMS`/`TRADITIONS`-verified fields remain.
- `src/validation/integrityValidator.ts` (**Batch 2.1**) — Enforced bidirectional URL parity and empty-title checks in `validateSourcesRegistryParity`.
- `src/validation/knowledgePackage.test.ts` (**Batch 2.1**) — Added strict metadata-parity tests for the `7` added registry sources (no invented URLs/prose) and bidirectional URL drift tests.
- `docs/ARCANA_CORRECTION_PROGRESS.md` — Updated through `PHASE 2` (`COMPLETED_LOCAL`).

### Batch 2.1 Verification Outputs (`2026-12-12`)
- `npm run lint` (`tsc --noEmit`): `RUN`, exit code `0` (`0` errors).
- `npm test` (`vitest run`): `RUN`, exit code `0` — **9/9 test files passed, 120/120 tests passed** (`knowledgePackage.test.ts`: `35` tests) in `6.78s`.
- `npm run build` (`vite build`): `RUN`, exit code `0` (`1729` modules, `5.51s`; main JS `8,047.17 kB` / `1,726.49 kB` gzip).

---

## 6. Exact Next Task (`PHASE 3 — Изоляция традиций в card_combinations и синтезе`)

**Next Action (awaiting user `"Продолжить"`):** Execute **Batch 3.1 (`PHASE 3`)**:
- Perform a full automated audit of all `60` curated v4.2 card combinations (`card_combinations_bbc30f8f.json` -> `SYNTHESIS_RULES_V4` -> `synthesizeReading`) verifying zero cross-tradition leakage, valid `cardA`/`cardB`, non-empty `contexts`, no duplicate pairs within the same tradition, and strict tradition scoping in `ReadingSynthesisPanel.tsx`.
- Add dedicated 60-combination audit/engine isolation tests (`src/domain/synthesis.test.ts` / `knowledgePackage.test.ts`) and formalize the `NEEDS_OWNER_DECISION` note for synthesis support in additional traditions (`thoth`, `etteilla`, etc.) without silently enabling them in `isSynthesisSupportedForTradition`.
