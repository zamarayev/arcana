import {
  CLAIM_SCHEMA,
  CORRESPONDENCE_SCHEMA,
  COURT_RANK_PROFILE_SCHEMA,
  DECK_SCHEMA,
  INTERPRETATION_SCHEMA,
  MANIFEST_SCHEMA,
  NUMEROLOGY_PROFILE_SCHEMA,
  PSYCHOLOGY_PROFILE_SCHEMA,
  SOLAR_MODEL_SCHEMA,
  SOURCE_SCHEMA,
  SPREAD_V4_SCHEMA,
  SYMBOL_ELEMENT_SCHEMA,
  SYNTHESIS_RULE_SCHEMA,
  TAROT_CARD_V4_SCHEMA,
  TRADITION_SCHEMA,
} from '../domain/schemas/knowledgeSchemas';
import type {
  Claim,
  Correspondence,
  CourtRankProfile,
  Deck,
  Interpretation,
  KnowledgePackageManifest,
  NumerologyProfile,
  PsychologyProfile,
  RecordProvenanceV42,
  SolarModel,
  Source,
  SpreadCategoryV4,
  SpreadV4,
  SymbolElement,
  SynthesisRule,
  TarotCardV4,
  Tradition,
} from '../domain/types/knowledge';
import { validateAstNode } from '../engine/synthesis/astSynthesis';
import { validateAgainstSchema } from './schemaValidator';

export interface KnowledgePackageDataset {
  manifest: KnowledgePackageManifest;
  cards: TarotCardV4[];
  traditions: Tradition[];
  decks: Deck[];
  interpretations: Interpretation[];
  symbols: SymbolElement[];
  psychologyProfiles: PsychologyProfile[];
  correspondences: Correspondence[];
  numerologyProfiles: NumerologyProfile[];
  courtRankProfiles: CourtRankProfile[];
  sources: Source[];
  claims: Claim[];
  spreads: SpreadV4[];
  solarModel: SolarModel;
  synthesisRules: SynthesisRule[];
}

export interface IntegrityReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
  summary: {
    cards: number;
    majorCards: number;
    minorNumberedCards: number;
    minorCourtCards: number;
    traditions: number;
    decks: number;
    interpretations: number;
    symbols: number;
    psychologyProfiles: number;
    correspondences: number;
    numerologyProfiles: number;
    courtRankProfiles: number;
    sources: number;
    claims: number;
    spreads: number;
    categoriesCovered: number;
    synthesisRules: number;
  };
}

const ALL_13_CATEGORIES: SpreadCategoryV4[] = [
  'universal',
  'love',
  'career',
  'finance',
  'family',
  'friendship',
  'creativity',
  'self_discovery',
  'psychology',
  'spirituality',
  'choices',
  'life_changes',
  'wellbeing',
];

function checkUniqueIds(
  items: Array<{ id: string }>,
  label: string,
  errors: string[]
): Set<string> {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) {
      errors.push(`Duplicate ${label} id: "${item.id}"`);
    }
    seen.add(item.id);
  }
  return seen;
}

function checkProvenanceSources(
  provenance: RecordProvenanceV42 | undefined,
  entityLabel: string,
  sourceIds: Set<string>,
  errors: string[]
): void {
  if (!provenance) return;
  for (const sRef of provenance.sourceRefs) {
    if (!sourceIds.has(sRef)) {
      errors.push(`${entityLabel} provenance references nonexistent source "${sRef}"`);
    }
  }
}

export function validateKnowledgePackageIntegrity(
  dataset: KnowledgePackageDataset
): IntegrityReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Schema validation
  const manifestRes = validateAgainstSchema(dataset.manifest, MANIFEST_SCHEMA, 'manifest');
  manifestRes.errors.forEach((e) => errors.push(`[Schema manifest] ${e.path}: ${e.message}`));

  const checkCollectionSchema = <T>(
    items: T[],
    schema: Parameters<typeof validateAgainstSchema>[1],
    label: string
  ) => {
    items.forEach((item, idx) => {
      const res = validateAgainstSchema(item, schema, `${label}[${idx}]`);
      res.errors.forEach((e) => errors.push(`[Schema ${label}] ${e.path}: ${e.message}`));
    });
  };

  checkCollectionSchema(dataset.cards, TAROT_CARD_V4_SCHEMA, 'cards');
  checkCollectionSchema(dataset.traditions, TRADITION_SCHEMA, 'traditions');
  checkCollectionSchema(dataset.decks, DECK_SCHEMA, 'decks');
  checkCollectionSchema(dataset.interpretations, INTERPRETATION_SCHEMA, 'interpretations');
  checkCollectionSchema(dataset.symbols, SYMBOL_ELEMENT_SCHEMA, 'symbols');
  checkCollectionSchema(dataset.psychologyProfiles, PSYCHOLOGY_PROFILE_SCHEMA, 'psychologyProfiles');
  checkCollectionSchema(dataset.correspondences, CORRESPONDENCE_SCHEMA, 'correspondences');
  checkCollectionSchema(dataset.numerologyProfiles, NUMEROLOGY_PROFILE_SCHEMA, 'numerologyProfiles');
  checkCollectionSchema(dataset.courtRankProfiles, COURT_RANK_PROFILE_SCHEMA, 'courtRankProfiles');
  checkCollectionSchema(dataset.sources, SOURCE_SCHEMA, 'sources');
  checkCollectionSchema(dataset.claims, CLAIM_SCHEMA, 'claims');
  checkCollectionSchema(dataset.spreads, SPREAD_V4_SCHEMA, 'spreads');
  checkCollectionSchema(dataset.synthesisRules, SYNTHESIS_RULE_SCHEMA, 'synthesisRules');

  const solarRes = validateAgainstSchema(dataset.solarModel, SOLAR_MODEL_SCHEMA, 'solarModel');
  solarRes.errors.forEach((e) => errors.push(`[Schema solarModel] ${e.path}: ${e.message}`));

  // 2. Unique ID sets
  const cardIds = checkUniqueIds(dataset.cards, 'card', errors);
  const traditionIds = checkUniqueIds(dataset.traditions, 'tradition', errors);
  const deckIds = checkUniqueIds(dataset.decks, 'deck', errors);
  const sourceIds = checkUniqueIds(dataset.sources, 'source', errors);
  const claimIds = checkUniqueIds(dataset.claims, 'claim', errors);
  checkUniqueIds(dataset.interpretations, 'interpretation', errors);
  checkUniqueIds(dataset.symbols, 'symbol', errors);
  checkUniqueIds(dataset.psychologyProfiles, 'psychologyProfile', errors);
  checkUniqueIds(dataset.correspondences, 'correspondence', errors);
  checkUniqueIds(dataset.numerologyProfiles, 'numerologyProfile', errors);
  checkUniqueIds(dataset.courtRankProfiles, 'courtRankProfile', errors);
  checkUniqueIds(dataset.spreads, 'spread', errors);
  checkUniqueIds(dataset.synthesisRules, 'synthesisRule', errors);

  // 3. Card taxonomy invariants
  let majorCards = 0;
  let minorNumberedCards = 0;
  let minorCourtCards = 0;

  for (const card of dataset.cards) {
    if (!deckIds.has(card.defaultDeckId)) {
      errors.push(`Card "${card.id}" references nonexistent defaultDeckId "${card.defaultDeckId}"`);
    }
    if (card.arcanaType === 'major') {
      majorCards += 1;
      if ((card as unknown as { suit?: unknown }).suit !== undefined) {
        errors.push(`Major card "${card.id}" must not define suit`);
      }
      if ((card as unknown as { rank?: unknown }).rank !== undefined) {
        errors.push(`Major card "${card.id}" must not define rank`);
      }
      if (card.number < 0 || card.number > 21) {
        errors.push(`Major card "${card.id}" has invalid number ${card.number}`);
      }
    } else {
      const raw = card as unknown as { suit?: string; rank?: string };
      if (!raw.suit || !raw.rank) {
        errors.push(`Minor card "${card.id}" must define both suit and rank`);
      }
      if (card.number < 1 || card.number > 14) {
        errors.push(`Minor card "${card.id}" has invalid number ${card.number}`);
      } else if (card.number <= 10) {
        minorNumberedCards += 1;
      } else {
        minorCourtCards += 1;
      }
    }
  }

  if (dataset.cards.length !== 78) {
    errors.push(`Expected exactly 78 cards, found ${dataset.cards.length}`);
  }
  if (majorCards !== 22 || minorNumberedCards !== 40 || minorCourtCards !== 16) {
    errors.push(
      `Invalid deck breakdown: major=${majorCards} (expected 22), minorNumbered=${minorNumberedCards} (expected 40), court=${minorCourtCards} (expected 16)`
    );
  }

  // 4. Traditions & Sources & Claims cross-references
  const traditionById = new Map(dataset.traditions.map((t) => [t.id, t]));
  for (const tr of dataset.traditions) {
    for (const sRef of tr.sourceRefs) {
      if (!sourceIds.has(sRef)) {
        errors.push(`Tradition "${tr.id}" references nonexistent source "${sRef}"`);
      }
    }
  }

  for (const claim of dataset.claims) {
    if (!traditionIds.has(claim.traditionId)) {
      errors.push(`Claim "${claim.id}" references nonexistent tradition "${claim.traditionId}"`);
    }
    if (claim.sourceRefs.length === 0) {
      errors.push(`Claim "${claim.id}" must have at least one sourceRef`);
    }
    for (const sRef of claim.sourceRefs) {
      if (!sourceIds.has(sRef)) {
        errors.push(`Claim "${claim.id}" references nonexistent source "${sRef}"`);
      }
    }
  }

  // 5. Interpretations: valid cardId/traditionId/claimRefs + no reversed where supportsReversed=false
  for (const interp of dataset.interpretations) {
    if (!cardIds.has(interp.cardId)) {
      errors.push(`Interpretation "${interp.id}" references nonexistent card "${interp.cardId}"`);
    }
    const tradition = traditionById.get(interp.traditionId);
    if (!tradition) {
      errors.push(`Interpretation "${interp.id}" references nonexistent tradition "${interp.traditionId}"`);
    } else if (interp.orientation === 'reversed' && !tradition.supportsReversed) {
      errors.push(
        `Interpretation "${interp.id}" defines reversed orientation for tradition "${tradition.id}" where supportsReversed=false`
      );
    }
    for (const cRef of interp.claimRefs) {
      if (!claimIds.has(cRef)) {
        errors.push(`Interpretation "${interp.id}" references nonexistent claim "${cRef}"`);
      }
    }
    checkProvenanceSources(interp.provenance, `Interpretation "${interp.id}"`, sourceIds, errors);
    if (interp.contextProvenance) {
      for (const [ctxKey, ctxProv] of Object.entries(interp.contextProvenance)) {
        checkProvenanceSources(
          ctxProv,
          `Interpretation "${interp.id}" context "${ctxKey}"`,
          sourceIds,
          errors
        );
      }
    }
  }

  // 6. SymbolElements: deck_specific requires valid deckId
  for (const sym of dataset.symbols) {
    if (!cardIds.has(sym.cardId)) {
      errors.push(`SymbolElement "${sym.id}" references nonexistent card "${sym.cardId}"`);
    }
    if (sym.scope === 'deck_specific') {
      if (!sym.deckId || !deckIds.has(sym.deckId)) {
        errors.push(
          `SymbolElement "${sym.id}" has scope "deck_specific" without a valid deckId ("${String(sym.deckId)}")`
        );
      }
    }
    for (const cRef of sym.claimRefs) {
      if (!claimIds.has(cRef)) {
        errors.push(`SymbolElement "${sym.id}" references nonexistent claim "${cRef}"`);
      }
    }
    checkProvenanceSources(sym.provenance, `SymbolElement "${sym.id}"`, sourceIds, errors);
  }

  // 7. PsychologyProfiles & Correspondences & Numerology compatibility
  const cardsById = new Map(dataset.cards.map((c) => [c.id, c]));

  for (const psych of dataset.psychologyProfiles) {
    if (!cardIds.has(psych.cardId)) {
      errors.push(`PsychologyProfile "${psych.id}" references nonexistent card "${psych.cardId}"`);
    }
    if (!traditionIds.has(psych.traditionId)) {
      errors.push(`PsychologyProfile "${psych.id}" references nonexistent tradition "${psych.traditionId}"`);
    }
    for (const cRef of psych.claimRefs) {
      if (!claimIds.has(cRef)) {
        errors.push(`PsychologyProfile "${psych.id}" references nonexistent claim "${cRef}"`);
      }
    }
    checkProvenanceSources(psych.provenance, `PsychologyProfile "${psych.id}"`, sourceIds, errors);
  }

  for (const corr of dataset.correspondences) {
    const card = cardsById.get(corr.cardId);
    if (!card) {
      errors.push(`Correspondence "${corr.id}" references nonexistent card "${corr.cardId}"`);
    }
    if (!traditionIds.has(corr.traditionId)) {
      errors.push(`Correspondence "${corr.id}" references nonexistent tradition "${corr.traditionId}"`);
    }
    for (const cRef of corr.claimRefs) {
      if (!claimIds.has(cRef)) {
        errors.push(`Correspondence "${corr.id}" references nonexistent claim "${cRef}"`);
      }
    }
    checkProvenanceSources(corr.provenance, `Correspondence "${corr.id}"`, sourceIds, errors);
    if (
      card &&
      (corr.kind === 'hebrew_letter' || corr.kind === 'tree_of_life_path') &&
      card.arcanaType !== 'major'
    ) {
      errors.push(
        `Correspondence "${corr.id}" of kind "${corr.kind}" cannot attach to minor card "${card.id}"`
      );
    }
    if (
      card &&
      (corr.kind === 'sephirah' || corr.kind === 'astrological_decan') &&
      card.arcanaType !== 'minor'
    ) {
      errors.push(
        `Correspondence "${corr.id}" of kind "${corr.kind}" cannot attach to major card "${card.id}"`
      );
    }
  }

  for (const numProf of dataset.numerologyProfiles) {
    if (numProf.targetType === 'card' && !cardIds.has(numProf.targetRef)) {
      errors.push(
        `NumerologyProfile "${numProf.id}" with targetType="card" references nonexistent card "${numProf.targetRef}"`
      );
    }
    if (numProf.targetType === 'number') {
      const parsed = Number(numProf.targetRef);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10) {
        errors.push(
          `NumerologyProfile "${numProf.id}" with targetType="number" has invalid targetRef "${numProf.targetRef}"`
        );
      }
      if (numProf.numberValue !== undefined && numProf.numberValue !== parsed) {
        errors.push(
          `NumerologyProfile "${numProf.id}" numberValue (${numProf.numberValue}) disagrees with targetRef (${numProf.targetRef})`
        );
      }
    }
    for (const cRef of numProf.claimRefs) {
      if (!claimIds.has(cRef)) {
        errors.push(`NumerologyProfile "${numProf.id}" references nonexistent claim "${cRef}"`);
      }
    }
  }

  // 8. Spreads & SolarModel checks
  if (dataset.spreads.length < 30) {
    errors.push(`Expected >= 30 unique spreads, found ${dataset.spreads.length}`);
  }

  const coveredCategories = new Set<SpreadCategoryV4>();
  for (const spread of dataset.spreads) {
    coveredCategories.add(spread.category);
    spread.secondaryCategories?.forEach((c) => coveredCategories.add(c));

    if (spread.cardCount !== spread.positions.length) {
      errors.push(
        `Spread "${spread.id}" cardCount (${spread.cardCount}) != positions.length (${spread.positions.length})`
      );
    }

    const posIds = new Set(spread.positions.map((p) => p.id));
    if (posIds.size !== spread.positions.length) {
      errors.push(`Spread "${spread.id}" contains duplicate position IDs`);
    }

    const seenOrders = new Set<number>();
    for (const order of spread.drawingOrder) {
      if (seenOrders.has(order)) {
        errors.push(`Spread "${spread.id}" has duplicate drawingOrder value ${order}`);
      }
      seenOrders.add(order);
    }
    if (spread.drawingOrder.length !== spread.positions.length) {
      errors.push(
        `Spread "${spread.id}" drawingOrder length (${spread.drawingOrder.length}) != positions.length (${spread.positions.length})`
      );
    }

    for (const rel of spread.relationships) {
      if (!posIds.has(rel.fromPositionId) || !posIds.has(rel.toPositionId)) {
        errors.push(
          `Spread "${spread.id}" relationship "${rel.id}" points to nonexistent position ID`
        );
      }
    }

    for (const sRef of spread.sourceRefs) {
      if (!sourceIds.has(sRef)) {
        errors.push(`Spread "${spread.id}" references nonexistent source "${sRef}"`);
      }
    }
  }

  for (const cat of ALL_13_CATEGORIES) {
    if (!coveredCategories.has(cat)) {
      errors.push(`Spread catalog is missing coverage for category "${cat}"`);
    }
  }

  if (dataset.solarModel.cardCount !== 13 || dataset.solarModel.positions.length !== 13) {
    errors.push(
      `SolarModel "${dataset.solarModel.id}" must have strictly 13 cards/positions (got cardCount=${dataset.solarModel.cardCount}, positions=${dataset.solarModel.positions.length})`
    );
  }
  const solarPosIds = new Set(dataset.solarModel.positions.map((p) => p.id));
  for (const rel of dataset.solarModel.relationships) {
    if (!solarPosIds.has(rel.fromPositionId) || !solarPosIds.has(rel.toPositionId)) {
      errors.push(`SolarModel relationship "${rel.id}" points to nonexistent position`);
    }
  }
  for (const cRef of dataset.solarModel.claimRefs) {
    if (!claimIds.has(cRef)) {
      errors.push(`SolarModel references nonexistent claim "${cRef}"`);
    }
  }

  // 9. SynthesisRule AST & Claim checks
  for (const rule of dataset.synthesisRules) {
    const astCheck = validateAstNode(rule.condition);
    if (!astCheck.valid) {
      errors.push(`SynthesisRule "${rule.id}" invalid AST: ${astCheck.errors.join('; ')}`);
    }
    for (const cRef of rule.claimRefs) {
      if (!claimIds.has(cRef)) {
        errors.push(`SynthesisRule "${rule.id}" references nonexistent claim "${cRef}"`);
      }
    }
    checkProvenanceSources(rule.provenance, `SynthesisRule "${rule.id}"`, sourceIds, errors);
  }

  // Optional localization audit warning if EN translation missing on core cards
  const missingEnCards = dataset.cards.filter((c) => !c.name.translations.en?.text).length;
  if (missingEnCards > 0) {
    warnings.push(`${missingEnCards} cards are missing EN name translation.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      cards: dataset.cards.length,
      majorCards,
      minorNumberedCards,
      minorCourtCards,
      traditions: dataset.traditions.length,
      decks: dataset.decks.length,
      interpretations: dataset.interpretations.length,
      symbols: dataset.symbols.length,
      psychologyProfiles: dataset.psychologyProfiles.length,
      correspondences: dataset.correspondences.length,
      numerologyProfiles: dataset.numerologyProfiles.length,
      courtRankProfiles: dataset.courtRankProfiles.length,
      sources: dataset.sources.length,
      claims: dataset.claims.length,
      spreads: dataset.spreads.length,
      categoriesCovered: coveredCategories.size,
      synthesisRules: dataset.synthesisRules.length,
    },
  };
}
