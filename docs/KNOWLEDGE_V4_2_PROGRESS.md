# ARCANA Knowledge Package v4.2 — Progress Ledger

- **Overall status**: `IN_PROGRESS`
- **Current phase**: `2 — Thematic Contexts (Additional Traditions)` (`IN_PROGRESS`)
- **Next phase**: `3 — Visual Symbolism (22 Major Arcana)`
- **Current subphase**: `Phase 2, Batch 2F-1 — Jungian Lens (Jung / Neher): reflective non-clinical thematic contexts for Major Arcana 00–21 (upright + reversed)`
- **Baseline reference commit (from v4.2 manifest)**: `58b5c8c817c9c9aac774104293978fa23d3ae93a`
- **VCS State**: Working in Google AI Studio workspace (`.git` directory is absent in container; no GitHub commit/push executed yet — user will perform one combined commit/push after completion of all phases)
- **Last completed**: `Phase 2, Batch 2E — French Occultism (Éliphas Lévi 1854 / Papus 1892) 22 Major Arcana (+88 records across 4 contexts × "not_applicable"; 56 Minor cards omitted intentionally; 2,800 verified records total)`
- **Next exact action**: Execute `Phase 2, Batch 2F-1` (`jungian_lens` Major Arcana `00–21` reflective non-clinical thematic contexts across `self_discovery`, `love`, `choices`, `advice` × `upright/reversed` grounded in `src-jung-archetypes` / `src-jung-1959` / `src-neher-1996`, with zero clinical diagnoses)

---

## 1. Phase Status Table

> Valid statuses per workflow rules: `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED_LOCAL`, `NEEDS_REVIEW`, `BLOCKED` (never `PUBLISHED` until user confirms GitHub push).

| Phase | Subphases / Scope | Status | Files Touched | Records Added / Verified | Validation |
|---|---|---|---|---|---|
| **0** | Full HEAD/code/schema/adapter/UI/coverage audit | `COMPLETED_LOCAL` | `docs/KNOWLEDGE_V4_2_PROGRESS.md` | 0 added; audited all 78 cards, 8 traditions, 700 interps, 82 symbols, 100 psych, 239 corr, 28 synthesis rules | `validateKnowledgePackageIntegrity`: `valid=true`, 0 errors, 0 warnings; `vitest`: 88/88 |
| **1** | Thematic Contexts: `arcana_editorial` & `rws` (split by batch) | `COMPLETED_LOCAL` (`1A-1..1F-2`) | `public/assets/aistudio/thematic_interpretations_7c12996e.json`, `docs/KNOWLEDGE_V4_2_PROGRESS.md` | `1,872` verified (`1,092` `arcana_editorial` 78/78 × 7 contexts × 2; `780` `rws` all 78/78 × 5 contexts × 2) | Schema (`thematic_interpretations.schema_2719b8f7.json`), unique IDs/tuples/1872×3 texts, zero overlap vs existing `KNOWLEDGE_PACKAGE_V4`, RU/UK/EN, canonical `sourceRefs`, Waite 1910 provenance separation (`156` `primary_source/approved`, `624` `editorial_interpretation/review`), non-medical `wellbeing`: 0 errors |
| **2** | Thematic Contexts: Additional Traditions (`golden_dawn`, `thoth`, `marseille`, `etteilla`, `french_occult`, `jungian_lens`) | `IN_PROGRESS` (`2A-1..2E COMPLETED_LOCAL`) | `public/assets/aistudio/thematic_interpretations_7c12996e.json`, `docs/KNOWLEDGE_V4_2_PROGRESS.md` | `928` verified (`312` `golden_dawn`; `312` `thoth`; `88` `marseille`; `128` `etteilla`; `88` `french_occult` 22/78 Majors × 4 contexts × `"not_applicable"`; `2,800` cumulative total) | Schema + strict `supportsReversed` enforcement (`french_occult` Aleph=I..Resh=XX, Shin=Fool, Tau=XXI, Justice=VIII/Cheth, Force=XI/Kaph), `410` `primary_source/approved` + `518` `editorial_interpretation/review`, 0 errors |
| **3** | Visual Symbolism: 22 Major Arcana (batches <= 11 cards) | `NOT_STARTED` | — | Batch 3A (Majors 0–10), Batch 3B (Majors 11–21) | — |
| **4** | Visual Symbolism: 56 Minor Arcana (strictly 1 suit per subphase) | `NOT_STARTED` | — | 4A Wands (14), 4B Cups (14), 4C Swords (14), 4D Pentacles (14) | — |
| **5** | Psychology Profiles (`arcana_editorial` enrichment + `jungian_lens` 56 Minors) | `NOT_STARTED` | — | Split into 5A–5E (Majors + 4 suits) | — |
| **6** | Tradition Correspondences (by school: `thoth`, `french_occult`, `golden_dawn`, historical notes) | `NOT_STARTED` | — | One school per subphase; zero school-mixing | — |
| **7** | Curated Card Combinations & Synthesis Rules | `NOT_STARTED` | — | Grounded high-value pairs & AST/dynamic rules (never mechanical 3003 pairs) | — |
| **8** | Additive Integration: TS types, schemas, `provenance` preservation, adapter & coverage API | `NOT_STARTED` | — | Upgrade `Interpretation`/entities to preserve individual `provenance` + v4.2 loader | — |
| **9** | UI: Contextual display, symbolism, correspondences, provenance, deck scoping, empty-state hygiene | `NOT_STARTED` | — | Update `CardInterpretationBlocks.tsx`, `EncyclopediaView.tsx`, translations | — |
| **10** | Final Full Audit, Tests, Lint, Build, Offline Verification & `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md` | `NOT_STARTED` | — | Full regression & final report ready for single GitHub commit/push | — |

---

## 2. Phase 0 Audit — Verified Baseline Inventory

### 2.1 Existing Knowledge Base (`KNOWLEDGE_PACKAGE_V4` / v4.1.0)
Verified directly via `validateKnowledgePackageIntegrity(KNOWLEDGE_PACKAGE_V4)` (Vite SSR loader over live TS modules):

- **Integrity check**: `valid: true`, `errors: []`, `warnings: []`
- **Manifest (`src/data/knowledge/spreadsV4.ts`)**: `packageVersion: "4.1.0"`, `9` modules.
- **Cards (`src/data/knowledge/cardsV4.ts`)**: `78` (`22` Major `0..21`, `40` Minor numbered `1..10`, `16` Court `11..14`).
- **Traditions (`src/data/knowledge/traditionsAndDecks.ts`)**: `8` (`arcana_editorial`, `rws`, `golden_dawn`, `marseille`, `thoth`, `etteilla`, `french_occult`, `jungian_lens`).
- **Decks (`src/data/knowledge/traditionsAndDecks.ts`)**: `4` (`deck_arcana_rws`, `deck_rws_1909`, `deck_marseille_conver`, `deck_thoth_harris`).
- **Interpretations (`src/data/knowledge/interpretationsV4.ts` + `supplementV41.ts`)**: `700` total (`210` base v4.0 + `490` supplement v4.1).
  - Supplement v4.1 breakdown: `490` records (`primary_source: 358`, `secondary_source: 20`, `editorial_interpretation: 112`; `high: 306`, `medium: 184`; `approved: 459`, `review: 31`), `0` records with `contexts`.
- **Symbols (`src/data/knowledge/correspondencesAndPsychology.ts`)**: `82` (`78` `editorial_general`, `4` `deck_specific` on `deck_arcana_rws`).
- **Psychology Profiles (`correspondencesAndPsychology.ts`)**: `100` (`78` `arcana_editorial`, `22` `jungian_lens` Majors only).
- **Correspondences (`correspondencesAndPsychology.ts`)**: `239` total:
  - `arcana_editorial`: `78` `elemental`, `8` `planetary`, `14` `zodiac` (`100` total)
  - `golden_dawn`: `22` `hebrew_letter`, `22` `tree_of_life_path`, `40` `sephirah`, `36` `astrological_decan`, `16` `elemental` (`136` total)
  - `thoth`: `2` `hebrew_letter` (`major_04_emperor` Tzaddi, `major_17_star` Heh)
  - `french_occult`: `1` `hebrew_letter` (`major_00_fool` Shin)
  - `rws` / `marseille` / `etteilla` / `jungian_lens`: `0`
- **Numerology Profiles**: `32` (`10` pip `1..10` + `22` Major reductions).
- **Court Rank Profiles**: `4` (`Page`, `Knight`, `Queen`, `King`).
- **Sources & Claims (`sourcesAndClaims.ts`)**: `20` sources (`13` in `sources_registry_a386a6da.json`), `12` claims.
- **Spreads & Solar**: `39` spreads covering all `13` categories; `SOLAR_MODEL_V4` (`13` positions).
- **Synthesis Rules (`synthesisRules.ts`)**: `28` (`16` `curated_combination`, `12` `dynamic_rule`).

### 2.2 Starter v4.2 Package Containers (`public/assets/aistudio/`)
All 5 JSON containers currently present in `public/assets/aistudio/` are empty v4.2 scaffolds (`records: []`, `coverage: []`):
- `manifest_e8d6705c.json` (package v4.2.0, `baselineCommit: 58b5c8c817c9c9aac774104293978fa23d3ae93a`)
- `thematic_interpretations_7c12996e.json` + `thematic_interpretations.schema_2719b8f7.json`
- `visual_symbolism_365cbf43.json` + `visual_symbolism.schema_34e8c564.json`
- `psychology_profiles_01325e62.json` + `psychology_profiles.schema_837e6bf9.json`
- `tradition_correspondences_19e65d7c.json` + `tradition_correspondences.schema_12efc397.json`
- `card_combinations_bbc30f8f.json` + `card_combinations.schema_4b32a700.json`

---

## 3. Empirical Coverage & Gap Matrix (Phase 0 Recalculation)

### 3.1 Interpretations & Thematic Contexts by Tradition
| Tradition | `supportsReversed` | Upright (`full/partial/missing`) | Reversed (`full/partial/missing`) | Raw `contexts` populated (`up / rev`) | True Independent Contexts | EN coverage (`meaning` / `contexts`) | Honest Gap Assessment |
|---|---|---|---|---|---|---|---|
| `arcana_editorial` | `true` | `78 / 0 / 0` | `78 / 0 / 0` | `78 / 78` across all 12 keys | **Only 5 (`general, love, career, finance, advice`)**; 7 others (`family, friendship, creativity, choices, spirituality, self_discovery, wellbeing`) are copies/templates | `0 / 78` EN on `interpretationsV4` (runtime falls back to `buildEditorialEnglishFallback`) | Must replace 7 aliased/templated contexts with genuine non-copied texts & add EN |
| `rws` | `true` | `78 / 0 / 0` | `78 / 0 / 0` | `0 / 0` | `0` | `78 / 78` meaning EN; `0` contexts | Missing thematic contexts (`general/love/career/finance/self_discovery`) where source-supported |
| `golden_dawn` | `false` | `78 / 0 / 0` | `not_applicable` | `0 / 0` | `0` | `78` meaning EN; `0` contexts | Missing authentic Book T / Regardie situational & dignitary context framing (`general/self_discovery/choices/advice` where supported; domestic spheres mostly `not_applicable` or editorial-annotated) |
| `thoth` | `false` | `78 / 0 / 0` | `not_applicable` | `0 / 0` | `0` | `78` meaning EN; `0` contexts | Missing Book of Thoth thematic synthesis contexts where supported |
| `marseille` | `false` | `22 / 0 / 56` | `not_applicable` | `0 / 0` | `0` | `22` meaning EN; `0` contexts | 56 Minor pips intentionally `missing` for full essays; 22 Majors lack optical/visual/general contextual lenses |
| `etteilla` | `true` | `16 / 0 / 62` | `16 / 0 / 62` | `0 / 0` | `0` | `16 / 16` meaning EN; `0` contexts | Confirmed 16 Majors lack 1783-grounded divinatory domain keys (`general`, `love`, `finance`, `advice`) |
| `french_occult` | `false` | `22 / 0 / 56` | `not_applicable` | `0 / 0` | `0` | `22` meaning EN; `0` contexts | 22 Majors lack Lévi/Papus thematic distinctions (`spirituality`, `self_discovery`, `general`) |
| `jungian_lens` | `true` | `0 / 78 / 0` | `0 / 78 / 0` | `0 / 0` | `0` | `78 / 78` meaning EN; `0` contexts | Missing reflective `self_discovery`, `love`, `career`, `choices`, `advice` (kept strictly non-clinical & `partial`) |

### 3.2 Visual Symbolism (`SymbolElement`)
- `editorial_general`: `78 / 78` cards (`1` record per card derived from `rawLibrary.symbolism` + `upright.general`; `0 / 78` English).
- `deck_specific` (`deck_arcana_rws` / RWS scenic detail): **`4 / 78`** cards (`major_00_fool`, `major_01_magician`, `minor_swords_03_three`, `minor_cups_13_queen`). **`74 / 78` cards are `missing`**!
- `tradition_general` / Marseille / Thoth iconography breakdowns: `0 / 78`.

### 3.3 Psychology Profiles (`PsychologyProfile`)
- `arcana_editorial`: `78 / 78` cards exist, **however** `motivation`, `needs`, `resources`, `defenseStrategies`, `shadow` directly reuse `raw.upright.general`, `raw.upright.advice`, and `raw.reversed.general` with `0 / 78` full EN translation.
- `jungian_lens`: **`22 / 78`** cards (Majors `0..21` only). **`56 / 56` Minor Arcana are `missing`** in `PSYCHOLOGY_PROFILES`.

### 3.4 Tradition Correspondences (`Correspondence`)
- `golden_dawn`: `136` entries (22 Majors Hebrew+Path, 40 Minor 1–10 Sephiroth, 36 Minor 2–10 Decans, 16 Court sub-elements) — high completeness.
- `arcana_editorial`: `100` entries (78 `elemental`, 22 Major `planetary`/`zodiac`).
- `thoth`: **`2`** entries only (Emperor=Tzaddi, Star=Heh) — missing decan rulers/names, 10 Sephiroth attributions, Court Thoth ranks (`Knight/Queen/Prince/Princess`), and Major attributions (`Adjustment VIII`, `Lust XI`, `Art XIV`, `Aeon XX`, `Universe XXI`).
- `french_occult`: **`1`** entry only (Fool=Shin) — missing remaining `21` Majors Hebrew letter & planetary/Zodiac schemes of Lévi (1854) and Papus (1892).
- `marseille` / `etteilla`: `0` (intentionally do NOT fabricate Kabbalistic/Golden Dawn attributes onto Marseille; only source-attested Etteilla #1–#78 ordering/elements if verified).

### 3.5 Combinations & Synthesis (`SynthesisRule`)
- `curated_combination`: `16` pairs (from legacy `rawLibrary.keyCombinations`), lacking EN translations on `theme` and `explanation`, no `provenance` granularity, no `interactionType` differentiation beyond alternating `reinforcement`/`complement`, and no `contexts` scoping.
- `dynamic_rule`: `12` AST rules covering Major ratios, element dominance, missing-element blind spot, sequential numbers, repeated ranks, high reversals. Missing curated multi-tradition/contextual high-value combinations.

---

## 4. Technical & Architectural Audit Findings (To Fix in Phases 8–9)

1. **Confirmed Provenance Loss in `supplementV41.ts` (`line 181`)**:
   - `card_interpretation_supplement_3baf6760.json` stores per-record `provenance: { sourceRefs, origin, confidence, pageOrSection }` and `editorialStatus`.
   - `buildSupplementInterpretations()` discards individual `origin`, `confidence`, `editorialStatus`, and record `sourceRefs`, replacing them with tradition-wide `CLAIM_REFS_BY_TRADITION[record.traditionId]`.
   - Fix plan (Phase 8): Add optional `provenance?: RecordProvenanceV42` and `editorialStatus?` on `Interpretation`, `SymbolElement`, `PsychologyProfile`, `Correspondence`, and `SynthesisRule` while retaining backward-compatible `claimRefs`. Propagate exact record-level provenance in `supplementV41.ts` and v4.2 loaders.

2. **Schema & Type Alignment Between `public/assets/aistudio/*.schema_*.json` and `src/domain/`**:
   - The 5 new v4.2 JSON schemas (`visual_symbolism.schema_34e8c564.json`, etc.) use `{ ru, uk, en }` plain strings and `{ sourceRefs, origin, confidence, editorialStatus, pageOrSection? }` provenance objects, plus `orientation: "not_applicable"` for contexts and `value: { ... }` for correspondences.
   - `src/domain/types/knowledge.ts` & `src/domain/schemas/knowledgeSchemas.ts` use `LocalizedTextV4`, `claimRefs`, discriminated `Correspondence` union, and AST `SynthesisRule`.
   - Fix plan (Phase 8): Keep validated JSON data files conforming strictly to the v4.2 JSON Schemas AND convert/load them cleanly into TypeScript runtime modules without breaking any v4.0/v4.1 invariants or existing tests.

3. **Adapter & UI Empty-State / Deck Scoping (`knowledgeAdapter.ts`, `EncyclopediaView.tsx`, `CardInterpretationBlocks.tsx`)**:
   - `EncyclopediaView.tsx` currently resolves `activeDeckId` only for `rws` and `arcana_editorial` (`deck_arcana_rws`). Adding Marseille/Thoth symbolism in Phases 3–4 requires deck mapping (`deck_rws_1909`, `deck_marseille_conver`, `deck_thoth_harris`) in Phase 9.
   - `EncyclopediaView.tsx` (`hasExplicitSpheres`, lines 484–496) only checks `love | career | finance` contexts and hides `self_discovery`, `family`, `friendship`, `creativity`, `wellbeing`, `spirituality`, `choices`. Phase 9 will render any genuinely populated contexts without ever showing empty cards or placeholder labels for `not_applicable` / missing contexts.
   - `CardInterpretationBlocks.tsx` does not surface per-record `editorialStatus` (`draft` / `review` / `approved`) or provenance confidence/sources inline when present.

4. **Test Baseline**:
   - `npm test` (`vitest run`): `8` files, `88/88` tests passed (`knowledgePackage.test.ts` 25 tests, `interpretationSystem.test.ts` 39 tests, `backgrounds.test.ts` 4 tests, `historyDelete.test.ts` 3 tests, `swipe.test.ts` 6 tests, `solar.test.ts` 5 tests, `synthesis.test.ts` 4 tests, `pinchZoom.test.ts` 2 tests).
   - `tsc --noEmit` (`npm run lint`) and `vite build` (`npm run build`): verified clean.

---

## 5. Detailed Execution Roadmap & Subphase Split

- **Phase 1 — Thematic Contexts (ARCANA Editorial & RWS)**:
  - `1A-1` (`COMPLETED_LOCAL`): `arcana_editorial` Majors `00–10` (`major_00_fool` – `major_10_wheel_of_fortune`, 11 cards × 7 contexts × 2 orientations = `154` verified records).
  - `1A-2` (`COMPLETED_LOCAL`): `arcana_editorial` Majors `11–21` (`major_11_justice` – `major_21_world`, 11 cards × 7 contexts × 2 orientations = `154` verified records; `308` total for `arcana_editorial` Majors `00–21`).
  - `1B-1` (`COMPLETED_LOCAL`): `arcana_editorial` Wands (`14` cards × 7 contexts × 2 = `196` verified records; `504` cumulative across 36/78 cards).
  - `1B-2` (`COMPLETED_LOCAL`): `arcana_editorial` Cups (`14` cards × 7 contexts × 2 = `196` verified records; `700` cumulative across 50/78 cards).
  - `1C-1` (`COMPLETED_LOCAL`): `arcana_editorial` Swords (`14` cards × 7 contexts × 2 = `196` verified records; `896` cumulative across 64/78 cards).
  - `1C-2` (`COMPLETED_LOCAL`): `arcana_editorial` Pentacles (`14` cards × 7 contexts × 2 = `196` verified records; `1,092` cumulative completing all `78/78` cards for the 7 non-copied contexts; `general/love/career/finance/advice` EN backfill queued cleanly alongside Phase 8 adapter check).
  - `1D-1` (`COMPLETED_LOCAL`): `rws` Majors `00–10` (`major_00_fool` – `major_10_wheel_of_fortune`, 11 cards × 5 contexts [`general`, `love`, `career`, `finance`, `self_discovery`] × 2 orientations = `110` verified records; `general` marked `primary_source`/`approved` [`src-waite-1910`], situational spheres marked `editorial_interpretation`/`review` [`src-waite-1910`, `src-arcana-editorial-v4`]; `1,202` cumulative verified records).
  - `1D-2` (`COMPLETED_LOCAL`): `rws` Majors `11–21` (`major_11_justice` – `major_21_world`, 11 cards × 5 contexts [`general`, `love`, `career`, `finance`, `self_discovery`] × 2 orientations = `110` verified records; `220` total for all 22/22 `rws` Majors; `1,312` cumulative verified records).
  - `1E-1` (`COMPLETED_LOCAL`): `rws` Wands (`14` cards × 5 contexts × 2 orientations = `140` verified records; `360` total `rws` across 36/78 cards; `1,452` cumulative verified records).
  - `1E-2` (`COMPLETED_LOCAL`): `rws` Cups (`14` cards × 5 contexts × 2 orientations = `140` verified records; `500` total `rws` across 50/78 cards; `1,592` cumulative verified records).
  - `1F-1` (`COMPLETED_LOCAL`): `rws` Swords (`14` cards × 5 contexts × 2 orientations = `140` verified records; `640` total `rws` across 64/78 cards; `1,732` cumulative verified records).
  - `1F-2` (`COMPLETED_LOCAL`): `rws` Pentacles (`14` cards × 5 contexts × 2 orientations = `140` verified records; `780` total `rws` across all `78/78` cards; `1,872` cumulative verified records completing Phase 1; `arcana_editorial` base 5-context EN backfill remains queued cleanly for Phase 8).
- **Phase 2 — Thematic Contexts (Additional Traditions, 1 tradition per subphase)**:
  - `2A-1` (`COMPLETED_LOCAL`): `golden_dawn` Majors `00–21` (`22` cards × `4` contexts [`general`, `spirituality`, `choices`, `advice`] × `"not_applicable"` = `88` verified records; `1,960` cumulative total).
  - `2A-2` (`COMPLETED_LOCAL`): `golden_dawn` Wands & Cups (`28` cards × `4` contexts × `"not_applicable"` = `112` verified records; `200` total `golden_dawn` across 50/78 cards; `2,072` cumulative total).
  - `2A-3` (`COMPLETED_LOCAL`): `golden_dawn` Swords & Pentacles (`28` cards × `4` contexts [`general`, `spirituality`, `choices`, `advice`] × `"not_applicable"` = `112` verified records; `312` total `golden_dawn` completing all `78/78` cards; `2,184` cumulative total).
  - `2B-1` (`COMPLETED_LOCAL`): `thoth` Majors `00–21` (`22` cards × `4` contexts [`general`, `spirituality`, `self_discovery`, `advice`] × `"not_applicable"` = `88` verified records grounded in `src-crowley-thoth-1944`; `2,272` cumulative total).
  - `2B-2` (`COMPLETED_LOCAL`): `thoth` Wands & Cups (`28` cards × `4` contexts × `"not_applicable"` = `112` verified records; `200` total `thoth` across 50/78 cards; `2,384` cumulative total).
  - `2B-3` (`COMPLETED_LOCAL`): `thoth` Swords & Disks/Pentacles (`28` cards × `4` contexts [`general`, `spirituality`, `self_discovery`, `advice`] × `"not_applicable"` = `112` verified records; `312` total `thoth` completing all `78/78` cards; `2,496` cumulative total).
  - `2C` (`COMPLETED_LOCAL`): `marseille` (`22` Major Arcana × `4` optical/woodcut contexts [`general`, `spirituality`, `choices`, `advice`] × `"not_applicable"` = `88` verified records grounded in `src-marseille-converse` / `src-marseille-bnf-1734` / `src-dummett-1981`; `56` unillustrated pips intentionally omitted; `2,584` cumulative total).
  - `2D` (`COMPLETED_LOCAL`): `etteilla` (`16` confirmed Majors × `4` divinatory contexts [`general`, `love`, `finance`, `advice`] × `upright/reversed` = `128` verified records grounded in `src-etteilla-1783` / `src-pooley-2023`; `62` unconfirmed cards omitted cleanly; `2,712` cumulative total).
  - `2E` (`COMPLETED_LOCAL`): `french_occult` (`22` Major Arcana × `4` contexts [`general`, `spirituality`, `self_discovery`, `advice`] × `"not_applicable"` = `88` verified records grounded in `src-levi-1854` / `src-papus-1892`; `56` Minor cards omitted intentionally; `2,800` cumulative total).
  - `2F-1` (`NEXT`): `jungian_lens` Majors `00–21` (reflective non-clinical `upright/reversed`), `2F-2`: `jungian_lens` Wands & Cups, `2F-3`: `jungian_lens` Swords & Pentacles.
- **Phase 3 — Visual Symbolism (22 Major Arcana)**:
  - `3A`: Majors `0–10`, `3B`: Majors `11–21`.
- **Phase 4 — Visual Symbolism (56 Minor Arcana, 1 suit per subphase)**:
  - `4A`: Wands (`14`), `4B`: Cups (`14`), `4C`: Swords (`14`), `4D`: Pentacles (`14`).
- **Phase 5 — Psychology Profiles**:
  - `5A`: `jungian_lens` Wands & Cups (`28` Minors), `5B`: `jungian_lens` Swords & Pentacles (`28` Minors), `5C`: `arcana_editorial` Majors `0–21` deep non-duplicated enrichment + `en`, `5D`: `arcana_editorial` Wands & Cups, `5E`: `arcana_editorial` Swords & Pentacles.
- **Phase 6 — Tradition Correspondences**:
  - `6A`: `french_occult` (21 remaining Majors Lévi vs Papus Hebrew letters/paths), `6B`: `thoth` (Major & Minor attributions + Tzaddi/Heh/Lust/Adjustment), `6C`: `golden_dawn` & historical verification pass.
- **Phase 7 — Curated Card Combinations & Synthesis Rules**:
  - `7A`: High-value curated Major/Minor combinations with full `provenance`, `interactionType`, `contexts`, and RU/UK/EN; `7B`: Additional AST dynamic rules & source verification.
- **Phase 8 — Additive Code Integration**:
  - Types, schemas, `supplementV41.ts` provenance fix, v4.2 module loaders, adapter & coverage APIs, integrity validator updates.
- **Phase 9 — UI Integration**:
  - Update `CardInterpretationBlocks.tsx`, `EncyclopediaView.tsx`, `ReadingSynthesisPanel.tsx`, and `translations.ts` with empty-state & provenance hygiene.
- **Phase 10 — Final Audit & Verification**:
  - Full test/lint/build/offline audit & `docs/KNOWLEDGE_V4_2_FINAL_AUDIT.md`.

---

## 6. Continuity Checkpoint

- **Point to resume from**: `Phase 2, Batch 2F-1` (`jungian_lens` Major Arcana `00–21`: reflective non-clinical thematic contexts [`self_discovery`, `love`, `choices`, `advice`] × `upright/reversed` grounded in `src-jung-archetypes` / `src-jung-1959` / `src-neher-1996` — strictly zero clinical/medical terminology).
- **Blocker / Risks**: None.
- **Confirmed Constraints**: Do not mutate v4.0/v4.1 historical snapshots, IndexedDB, or existing user data; never invent reversals for `supportsReversed=false` systems; never request intermediate GitHub push between phases; remember to also verify/backfill `arcana_editorial` EN coverage on `general/love/career/finance/advice` during Phase 1/8.
