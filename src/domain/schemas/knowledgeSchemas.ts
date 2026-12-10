export const JSON_SCHEMA_DRAFT_2020_12 = 'https://json-schema.org/draft/2020-12/schema';

export interface JsonSchemaNode {
  $schema?: string;
  $id?: string;
  title?: string;
  type?: string | string[];
  enum?: readonly unknown[];
  const?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
  required?: readonly string[];
  additionalProperties?: boolean | JsonSchemaNode;
  properties?: Record<string, JsonSchemaNode>;
  items?: JsonSchemaNode;
  oneOf?: readonly JsonSchemaNode[];
  if?: JsonSchemaNode;
  then?: JsonSchemaNode;
  else?: JsonSchemaNode;
  $defs?: Record<string, JsonSchemaNode>;
  $ref?: string;
}

const LOCALIZED_TEXT_V4_DEF: JsonSchemaNode = {
  type: 'object',
  required: ['originalLocale', 'originalText', 'translations'],
  additionalProperties: false,
  properties: {
    originalLocale: { enum: ['ru', 'uk', 'en'] },
    originalText: { type: 'string', minLength: 1 },
    translations: {
      type: 'object',
      additionalProperties: {
        type: 'object',
        required: ['text', 'status'],
        additionalProperties: false,
        properties: {
          text: { type: 'string', minLength: 1 },
          status: { enum: ['draft', 'review', 'approved'] },
        },
      },
    },
  },
};

export const SHARED_DEFS: Record<string, JsonSchemaNode> = {
  LocalizedTextV4: LOCALIZED_TEXT_V4_DEF,
  TraditionId: {
    enum: [
      'rws',
      'golden_dawn',
      'marseille',
      'thoth',
      'etteilla',
      'french_occult',
      'jungian_lens',
      'arcana_editorial',
    ],
  },
  EditorialStatusV42: {
    enum: ['draft', 'review', 'approved', 'rejected'],
  },
  RecordProvenanceV42: {
    type: 'object',
    required: ['sourceRefs', 'origin', 'confidence', 'editorialStatus'],
    additionalProperties: false,
    properties: {
      sourceRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
      origin: {
        enum: [
          'primary_source',
          'secondary_source',
          'academic_research',
          'traditional_attribution',
          'editorial_interpretation',
          'unverified_hypothesis',
        ],
      },
      confidence: { enum: ['high', 'medium', 'low', 'unverified'] },
      editorialStatus: { enum: ['draft', 'review', 'approved', 'rejected'] },
      pageOrSection: { type: 'string', minLength: 1 },
    },
  },
};

export const TAROT_CARD_V4_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/TarotCard.json',
  title: 'TarotCardV4',
  $defs: SHARED_DEFS,
  type: 'object',
  required: ['id', 'slug', 'arcanaType', 'number', 'sortOrder', 'name', 'element', 'defaultDeckId'],
  oneOf: [
    {
      properties: {
        arcanaType: { const: 'major' },
        number: { type: 'integer', minimum: 0, maximum: 21 },
      },
      if: { properties: { arcanaType: { const: 'major' } } },
      then: {
        required: ['romanNumeral'],
        additionalProperties: true,
      },
    },
    {
      properties: {
        arcanaType: { const: 'minor' },
        suit: { enum: ['wands', 'cups', 'swords', 'pentacles'] },
        rank: {
          enum: [
            'ace',
            'two',
            'three',
            'four',
            'five',
            'six',
            'seven',
            'eight',
            'nine',
            'ten',
            'page',
            'knight',
            'queen',
            'king',
          ],
        },
        number: { type: 'integer', minimum: 1, maximum: 14 },
      },
      required: ['suit', 'rank'],
    },
  ],
  properties: {
    id: { type: 'string', pattern: '^(major_\\d{2}_[a-z_]+|minor_(wands|cups|swords|pentacles)_[a-z0-9_]+)$' },
    slug: { type: 'string', minLength: 1 },
    arcanaType: { enum: ['major', 'minor'] },
    sortOrder: { type: 'integer', minimum: 0, maximum: 77 },
    name: { $ref: '#/$defs/LocalizedTextV4' },
    element: { enum: ['fire', 'water', 'air', 'earth'] },
    defaultDeckId: { type: 'string', minLength: 1 },
  },
};

export const TRADITION_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/Tradition.json',
  title: 'Tradition',
  $defs: SHARED_DEFS,
  type: 'object',
  required: [
    'id',
    'role',
    'name',
    'category',
    'historicalPeriod',
    'supportsReversed',
    'isPsychologicalLens',
    'description',
    'differenceFromBase',
    'distinguishingNotes',
    'availableDataKinds',
    'limitations',
    'sourceRefs',
  ],
  properties: {
    id: { $ref: '#/$defs/TraditionId' },
    role: { enum: ['base', 'additional'] },
    name: { $ref: '#/$defs/LocalizedTextV4' },
    category: {
      enum: ['historical_tarot', 'esoteric_order', 'psychological_lens', 'editorial_system'],
    },
    historicalPeriod: { type: 'string', minLength: 1 },
    supportsReversed: { type: 'boolean' },
    isPsychologicalLens: { type: 'boolean' },
    description: { $ref: '#/$defs/LocalizedTextV4' },
    differenceFromBase: { $ref: '#/$defs/LocalizedTextV4' },
    distinguishingNotes: { $ref: '#/$defs/LocalizedTextV4' },
    availableDataKinds: {
      type: 'array',
      minItems: 1,
      items: { enum: ['interpretation', 'correspondences', 'symbolism', 'psychology'] },
    },
    limitations: { $ref: '#/$defs/LocalizedTextV4' },
    sourceRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
  },
};

export const INTERPRETATION_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/Interpretation.json',
  title: 'Interpretation',
  $defs: SHARED_DEFS,
  type: 'object',
  required: [
    'id',
    'cardId',
    'traditionId',
    'orientation',
    'meaning',
    'light',
    'shadow',
    'motivation',
    'fears',
    'needs',
    'resources',
    'limitations',
    'behavior',
    'advice',
    'warning',
    'reflectionQuestions',
    'possibleActions',
    'contexts',
    'claimRefs',
  ],
  properties: {
    id: { type: 'string', minLength: 1 },
    cardId: { type: 'string', minLength: 1 },
    traditionId: { $ref: '#/$defs/TraditionId' },
    orientation: { enum: ['upright', 'reversed'] },
    meaning: { $ref: '#/$defs/LocalizedTextV4' },
    light: { $ref: '#/$defs/LocalizedTextV4' },
    shadow: { $ref: '#/$defs/LocalizedTextV4' },
    motivation: { $ref: '#/$defs/LocalizedTextV4' },
    fears: { $ref: '#/$defs/LocalizedTextV4' },
    needs: { $ref: '#/$defs/LocalizedTextV4' },
    resources: { $ref: '#/$defs/LocalizedTextV4' },
    limitations: { $ref: '#/$defs/LocalizedTextV4' },
    behavior: { $ref: '#/$defs/LocalizedTextV4' },
    advice: { $ref: '#/$defs/LocalizedTextV4' },
    warning: { $ref: '#/$defs/LocalizedTextV4' },
    reflectionQuestions: { type: 'array', minItems: 1, items: { $ref: '#/$defs/LocalizedTextV4' } },
    possibleActions: { type: 'array', minItems: 1, items: { $ref: '#/$defs/LocalizedTextV4' } },
    contexts: { type: 'object' },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
    provenance: { $ref: '#/$defs/RecordProvenanceV42' },
    editorialStatus: { $ref: '#/$defs/EditorialStatusV42' },
    contextProvenance: {
      type: 'object',
      additionalProperties: { $ref: '#/$defs/RecordProvenanceV42' },
    },
  },
};

export const SYMBOL_ELEMENT_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/SymbolElement.json',
  title: 'SymbolElement',
  $defs: SHARED_DEFS,
  type: 'object',
  required: ['id', 'cardId', 'category', 'scope', 'visualObservation', 'interpretation', 'claimRefs'],
  if: { properties: { scope: { const: 'deck_specific' } } },
  then: { required: ['deckId'] },
  properties: {
    id: { type: 'string', minLength: 1 },
    cardId: { type: 'string', minLength: 1 },
    category: {
      enum: [
        'character',
        'animal',
        'plant',
        'object',
        'color',
        'gesture',
        'pose',
        'gaze',
        'clothing',
        'architecture',
        'landscape',
        'background',
        'composition',
        'number',
        'geometric_symbol',
      ],
    },
    scope: { enum: ['deck_specific', 'tradition_general', 'editorial_general'] },
    deckId: { type: 'string', minLength: 1 },
    visualObservation: { $ref: '#/$defs/LocalizedTextV4' },
    interpretation: { $ref: '#/$defs/LocalizedTextV4' },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
    provenance: { $ref: '#/$defs/RecordProvenanceV42' },
    editorialStatus: { $ref: '#/$defs/EditorialStatusV42' },
  },
};

export const PSYCHOLOGY_PROFILE_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/PsychologyProfile.json',
  title: 'PsychologyProfile',
  $defs: SHARED_DEFS,
  type: 'object',
  required: [
    'id',
    'cardId',
    'traditionId',
    'archetypes',
    'innerConflicts',
    'motivation',
    'fears',
    'needs',
    'defenseStrategies',
    'shadow',
    'resources',
    'development',
    'reflectionQuestions',
    'epistemicNote',
    'claimRefs',
  ],
  properties: {
    id: { type: 'string', minLength: 1 },
    cardId: { type: 'string', minLength: 1 },
    traditionId: { $ref: '#/$defs/TraditionId' },
    archetypes: { type: 'array', minItems: 1, items: { $ref: '#/$defs/LocalizedTextV4' } },
    reflectionQuestions: { type: 'array', minItems: 1, items: { $ref: '#/$defs/LocalizedTextV4' } },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
    provenance: { $ref: '#/$defs/RecordProvenanceV42' },
    editorialStatus: { $ref: '#/$defs/EditorialStatusV42' },
  },
};

export const CORRESPONDENCE_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/Correspondence.json',
  title: 'Correspondence',
  $defs: SHARED_DEFS,
  type: 'object',
  required: ['id', 'cardId', 'traditionId', 'kind', 'claimRefs'],
  oneOf: [
    {
      properties: { kind: { const: 'hebrew_letter' }, letterName: { type: 'string', minLength: 1 }, hebrewChar: { type: 'string', minLength: 1 } },
      required: ['letterName', 'hebrewChar'],
    },
    {
      properties: {
        kind: { const: 'tree_of_life_path' },
        pathNumber: { type: 'integer', minimum: 11, maximum: 32 },
        fromSephirah: { type: 'string', minLength: 1 },
        toSephirah: { type: 'string', minLength: 1 },
        label: { type: 'string', minLength: 1 },
      },
      required: ['pathNumber', 'fromSephirah', 'toSephirah', 'label'],
    },
    {
      properties: {
        kind: { const: 'sephirah' },
        sephirahNumber: { type: 'integer', minimum: 1, maximum: 10 },
        sephirahName: { type: 'string', minLength: 1 },
      },
      required: ['sephirahNumber', 'sephirahName'],
    },
    {
      properties: {
        kind: { const: 'astrological_decan' },
        sign: { type: 'string', minLength: 1 },
        decanIndex: { enum: [1, 2, 3] },
        rulerPlanet: { type: 'string', minLength: 1 },
        degreeRange: { type: 'string', minLength: 1 },
      },
      required: ['sign', 'decanIndex', 'rulerPlanet', 'degreeRange'],
    },
    { properties: { kind: { const: 'planetary' }, planet: { type: 'string', minLength: 1 } }, required: ['planet'] },
    { properties: { kind: { const: 'zodiac' }, sign: { type: 'string', minLength: 1 } }, required: ['sign'] },
    { properties: { kind: { const: 'elemental' }, element: { enum: ['fire', 'water', 'air', 'earth'] } }, required: ['element'] },
    {
      properties: {
        kind: { const: 'numerological' },
        numberValue: { type: 'integer', minimum: 0, maximum: 78 },
        reductionValue: { type: 'integer', minimum: 0, maximum: 22 },
      },
      required: ['numberValue', 'reductionValue'],
    },
  ],
  properties: {
    id: { type: 'string', minLength: 1 },
    cardId: { type: 'string', minLength: 1 },
    traditionId: { $ref: '#/$defs/TraditionId' },
    kind: {
      enum: [
        'hebrew_letter',
        'tree_of_life_path',
        'sephirah',
        'astrological_decan',
        'planetary',
        'zodiac',
        'elemental',
        'numerological',
      ],
    },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
    provenance: { $ref: '#/$defs/RecordProvenanceV42' },
    editorialStatus: { $ref: '#/$defs/EditorialStatusV42' },
  },
};

export const NUMEROLOGY_PROFILE_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/NumerologyProfile.json',
  title: 'NumerologyProfile',
  $defs: SHARED_DEFS,
  type: 'object',
  required: ['id', 'targetType', 'targetRef', 'system', 'archetype', 'meaning', 'claimRefs'],
  properties: {
    id: { type: 'string', minLength: 1 },
    targetType: { enum: ['card', 'number', 'suit', 'court_rank', 'sequence', 'pattern'] },
    targetRef: { type: 'string', minLength: 1 },
    system: { enum: ['historical_kabbalistic', 'general_numerology', 'arcana_editorial'] },
    archetype: { $ref: '#/$defs/LocalizedTextV4' },
    meaning: { $ref: '#/$defs/LocalizedTextV4' },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
  },
};

export const COURT_RANK_PROFILE_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/CourtRankProfile.json',
  title: 'CourtRankProfile',
  $defs: SHARED_DEFS,
  type: 'object',
  required: [
    'id',
    'rank',
    'archetype',
    'maturityLevel',
    'behaviorStyle',
    'strengths',
    'shadowPatterns',
    'elementalAssociations',
    'asPerson',
    'asEvent',
    'asAdvice',
    'claimRefs',
  ],
  properties: {
    id: { type: 'string', minLength: 1 },
    rank: { enum: ['Page', 'Knight', 'Queen', 'King'] },
    suit: { enum: ['wands', 'cups', 'swords', 'pentacles'] },
    maturityLevel: {
      enum: ['initiatory', 'active_expressive', 'receptive_mastery', 'executive_stewardship'],
    },
    archetype: { $ref: '#/$defs/LocalizedTextV4' },
    asPerson: { $ref: '#/$defs/LocalizedTextV4' },
    asEvent: { $ref: '#/$defs/LocalizedTextV4' },
    asAdvice: { $ref: '#/$defs/LocalizedTextV4' },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
  },
};

export const SOURCE_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/Source.json',
  title: 'Source',
  type: 'object',
  required: ['id', 'title', 'sourceType', 'license'],
  properties: {
    id: { type: 'string', minLength: 1 },
    title: { type: 'string', minLength: 1 },
    author: { type: 'string' },
    year: { type: 'integer', minimum: 1400, maximum: 2100 },
    sourceType: {
      enum: [
        'historical_book',
        'esoteric_treatise',
        'psychological_work',
        'editorial_document',
        'dataset_module',
      ],
    },
    license: { type: 'string', minLength: 1 },
  },
};

export const CLAIM_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/Claim.json',
  title: 'Claim',
  $defs: SHARED_DEFS,
  type: 'object',
  required: ['id', 'entityRef', 'claimType', 'origin', 'traditionId', 'statement', 'confidence', 'sourceRefs'],
  properties: {
    id: { type: 'string', minLength: 1 },
    entityRef: { type: 'string', minLength: 1 },
    claimType: {
      enum: [
        'correspondence',
        'symbolism',
        'interpretation',
        'psychology',
        'numerology',
        'methodology',
        'asset_provenance',
      ],
    },
    origin: {
      enum: [
        'primary_source',
        'secondary_source',
        'academic_research',
        'traditional_attribution',
        'editorial_interpretation',
        'unverified_hypothesis',
      ],
    },
    traditionId: { $ref: '#/$defs/TraditionId' },
    statement: { $ref: '#/$defs/LocalizedTextV4' },
    confidence: { enum: ['high', 'medium', 'low', 'unverified'] },
    sourceRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
  },
};

export const DECK_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/Deck.json',
  title: 'Deck',
  $defs: SHARED_DEFS,
  type: 'object',
  required: ['id', 'name', 'traditionId', 'creator', 'license', 'description'],
  properties: {
    id: { type: 'string', minLength: 1 },
    name: { $ref: '#/$defs/LocalizedTextV4' },
    traditionId: { $ref: '#/$defs/TraditionId' },
    creator: { type: 'string', minLength: 1 },
    license: { type: 'string', minLength: 1 },
    description: { $ref: '#/$defs/LocalizedTextV4' },
  },
};

export const SPREAD_V4_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/Spread.json',
  title: 'SpreadV4',
  $defs: SHARED_DEFS,
  type: 'object',
  required: [
    'id',
    'slug',
    'version',
    'name',
    'description',
    'category',
    'purpose',
    'cardCount',
    'positions',
    'relationships',
    'drawingOrder',
    'reversalPolicy',
    'interpretationMethod',
    'recommendedQuestions',
    'timeHorizon',
    'limitations',
    'sourceRefs',
  ],
  properties: {
    id: { type: 'string', minLength: 1 },
    slug: { type: 'string', minLength: 1 },
    version: { type: 'string', minLength: 1 },
    name: { $ref: '#/$defs/LocalizedTextV4' },
    description: { $ref: '#/$defs/LocalizedTextV4' },
    category: {
      enum: [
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
      ],
    },
    cardCount: { type: 'integer', minimum: 1, maximum: 22 },
    positions: { type: 'array', minItems: 1 },
    drawingOrder: { type: 'array', minItems: 1, items: { type: 'integer', minimum: 1 } },
    reversalPolicy: { enum: ['allowed', 'upright_only', 'user_preference'] },
    sourceRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
  },
};

export const SOLAR_MODEL_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/SolarModel.json',
  title: 'SolarModel',
  $defs: SHARED_DEFS,
  type: 'object',
  required: [
    'id',
    'version',
    'name',
    'description',
    'disclaimer',
    'cycleDefinition',
    'requiresBirthTimeOrPlace',
    'cardCount',
    'positions',
    'relationships',
    'synthesisRulesSummary',
    'claimRefs',
  ],
  properties: {
    id: { type: 'string', minLength: 1 },
    version: { type: 'string', minLength: 1 },
    cycleDefinition: { const: 'birthday_to_birthday_personal_year' },
    requiresBirthTimeOrPlace: { const: false },
    cardCount: { const: 13 },
    positions: { type: 'array', minItems: 13, maxItems: 13 },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
  },
};

export const SYNTHESIS_RULE_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/SynthesisRule.json',
  title: 'SynthesisRule',
  $defs: SHARED_DEFS,
  type: 'object',
  required: [
    'id',
    'kind',
    'interactionType',
    'priority',
    'applicableTraditions',
    'applicableContexts',
    'condition',
    'theme',
    'explanation',
    'advice',
    'claimRefs',
  ],
  properties: {
    id: { type: 'string', minLength: 1 },
    kind: { enum: ['dynamic_rule', 'curated_combination'] },
    interactionType: {
      enum: [
        'reinforcement',
        'contradiction',
        'obstacle',
        'development',
        'cause_effect',
        'inner_conflict',
        'resource_limitation',
        'transition',
        'compensation',
        'complement',
      ],
    },
    priority: { type: 'integer', minimum: 1, maximum: 100 },
    condition: { type: 'object', required: ['op'] },
    theme: { $ref: '#/$defs/LocalizedTextV4' },
    explanation: { $ref: '#/$defs/LocalizedTextV4' },
    advice: { $ref: '#/$defs/LocalizedTextV4' },
    claimRefs: { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } },
    provenance: { $ref: '#/$defs/RecordProvenanceV42' },
    editorialStatus: { $ref: '#/$defs/EditorialStatusV42' },
  },
};

export const MANIFEST_SCHEMA: JsonSchemaNode = {
  $schema: JSON_SCHEMA_DRAFT_2020_12,
  $id: 'https://arcana.app/schemas/v4/KnowledgePackageManifest.json',
  title: 'KnowledgePackageManifest',
  type: 'object',
  required: [
    'packageId',
    'packageVersion',
    'schemaVersion',
    'name',
    'description',
    'supportedLocales',
    'createdAt',
    'updatedAt',
    'modules',
  ],
  properties: {
    packageId: { type: 'string', minLength: 1 },
    packageVersion: { type: 'string', minLength: 1 },
    schemaVersion: { type: 'string', minLength: 1 },
    supportedLocales: { type: 'array', minItems: 1, items: { enum: ['ru', 'uk', 'en'] } },
    modules: { type: 'array', minItems: 1 },
  },
};
