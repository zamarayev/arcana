import type { InterpretationConfigSnapshot } from '../domain/types';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationDisplayMode,
  InterpretationSystemMode,
} from '../domain/types/knowledge';
import {
  sanitizeInterpretationConfig,
  type AdditionalTraditionsVisibilityOptions,
} from '../domain/interpretationVisibility';

export const ENCYCLOPEDIA_REVIEW_STORAGE_KEY = 'arcana_encyclopedia_review_config_v1';

const BASE_SYSTEMS = new Set<BaseInterpretationSystem>(['arcana_editorial', 'rws']);
const ADDITIONAL_TRADITIONS = new Set<AdditionalTraditionId>([
  'golden_dawn',
  'marseille',
  'thoth',
  'etteilla',
  'french_occult',
  'jungian_lens',
]);
const SYSTEM_MODES = new Set<InterpretationSystemMode>(['arcana', 'rws', 'comparison']);
const DISPLAY_MODES = new Set<InterpretationDisplayMode>([
  'primary',
  'comparison',
  'additional_only',
]);

export const DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG: InterpretationConfigSnapshot = {
  baseInterpretationSystem: 'arcana_editorial',
  enabledAdditionalTraditions: [],
  interpretationDisplayMode: 'primary',
  standaloneTraditionId: undefined,
};

export function createDefaultEncyclopediaReviewConfig(): InterpretationConfigSnapshot {
  return {
    baseInterpretationSystem: DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG.baseInterpretationSystem,
    enabledAdditionalTraditions: [...DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG.enabledAdditionalTraditions],
    interpretationDisplayMode: DEFAULT_ENCYCLOPEDIA_REVIEW_CONFIG.interpretationDisplayMode,
    standaloneTraditionId: undefined,
  };
}

export function normalizeEncyclopediaReviewConfig(
  raw?: Partial<InterpretationConfigSnapshot> | null
): InterpretationConfigSnapshot {
  const requestedSystemMode = raw?.interpretationSystemMode && SYSTEM_MODES.has(raw.interpretationSystemMode)
    ? raw.interpretationSystemMode : undefined;
  const baseInterpretationSystem: BaseInterpretationSystem =
    requestedSystemMode === 'comparison' ? 'arcana_editorial' :
      raw?.baseInterpretationSystem && BASE_SYSTEMS.has(raw.baseInterpretationSystem)
        ? raw.baseInterpretationSystem : requestedSystemMode === 'rws' ? 'rws' : 'arcana_editorial';
  const interpretationSystemMode = requestedSystemMode === 'comparison' ? 'comparison' :
    raw?.baseInterpretationSystem && BASE_SYSTEMS.has(raw.baseInterpretationSystem)
      ? baseInterpretationSystem === 'rws' ? 'rws' : 'arcana'
      : requestedSystemMode;

  const rawAdditional = Array.isArray(raw?.enabledAdditionalTraditions)
    ? raw.enabledAdditionalTraditions.filter((id): id is AdditionalTraditionId =>
        ADDITIONAL_TRADITIONS.has(id as AdditionalTraditionId)
      )
    : [];
  const enabledAdditionalTraditions: AdditionalTraditionId[] = Array.from(new Set(rawAdditional));

  let standaloneTraditionId: AdditionalTraditionId | undefined =
    raw?.standaloneTraditionId &&
    ADDITIONAL_TRADITIONS.has(raw.standaloneTraditionId as AdditionalTraditionId)
      ? raw.standaloneTraditionId
      : undefined;

  let interpretationDisplayMode: InterpretationDisplayMode =
    raw?.interpretationDisplayMode && DISPLAY_MODES.has(raw.interpretationDisplayMode)
      ? raw.interpretationDisplayMode
      : 'primary';

  if (standaloneTraditionId && !enabledAdditionalTraditions.includes(standaloneTraditionId)) {
    standaloneTraditionId = enabledAdditionalTraditions[0];
    if (!standaloneTraditionId && interpretationDisplayMode === 'additional_only') {
      interpretationDisplayMode = 'primary';
    }
  }

  return {
    ...(interpretationSystemMode ? { interpretationSystemMode } : {}),
    baseInterpretationSystem,
    enabledAdditionalTraditions,
    interpretationDisplayMode,
    standaloneTraditionId,
  };
}

export function toggleEncyclopediaAdditionalTradition(
  config: InterpretationConfigSnapshot,
  tradId: AdditionalTraditionId
): InterpretationConfigSnapshot {
  const exists = config.enabledAdditionalTraditions.includes(tradId);
  const nextAdditional = exists
    ? config.enabledAdditionalTraditions.filter((id) => id !== tradId)
    : [...config.enabledAdditionalTraditions, tradId];

  let nextStandalone = config.standaloneTraditionId;
  if (exists) {
    if (nextStandalone === tradId || (nextStandalone && !nextAdditional.includes(nextStandalone))) {
      nextStandalone = nextAdditional[0];
    }
  } else if (!nextStandalone || !nextAdditional.includes(nextStandalone)) {
    nextStandalone = tradId;
  }

  const nextMode: InterpretationDisplayMode =
    config.interpretationDisplayMode === 'additional_only' && !nextStandalone
      ? 'primary'
      : config.interpretationDisplayMode;

  return {
    ...config,
    enabledAdditionalTraditions: nextAdditional,
    standaloneTraditionId: nextStandalone,
    interpretationDisplayMode: nextMode,
  };
}

export function selectEncyclopediaStandaloneTradition(
  config: InterpretationConfigSnapshot,
  tradId: AdditionalTraditionId | undefined
): InterpretationConfigSnapshot {
  if (!tradId) {
    return {
      ...config,
      standaloneTraditionId: undefined,
    };
  }
  const nextAdditional = config.enabledAdditionalTraditions.includes(tradId)
    ? config.enabledAdditionalTraditions
    : [...config.enabledAdditionalTraditions, tradId];
  return {
    ...config,
    enabledAdditionalTraditions: nextAdditional,
    standaloneTraditionId: tradId,
  };
}

export function loadEncyclopediaReviewConfig(
  options?: AdditionalTraditionsVisibilityOptions
): InterpretationConfigSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return sanitizeInterpretationConfig(createDefaultEncyclopediaReviewConfig(), options);
  }
  try {
    const raw = window.localStorage.getItem(ENCYCLOPEDIA_REVIEW_STORAGE_KEY);
    if (!raw) {
      return sanitizeInterpretationConfig(createDefaultEncyclopediaReviewConfig(), options);
    }
    const parsed = JSON.parse(raw) as Partial<InterpretationConfigSnapshot>;
    return sanitizeInterpretationConfig(normalizeEncyclopediaReviewConfig(parsed), options);
  } catch {
    return sanitizeInterpretationConfig(createDefaultEncyclopediaReviewConfig(), options);
  }
}

export function saveEncyclopediaReviewConfig(
  config: InterpretationConfigSnapshot,
  options?: AdditionalTraditionsVisibilityOptions
): InterpretationConfigSnapshot {
  const normalized = normalizeEncyclopediaReviewConfig(config);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(ENCYCLOPEDIA_REVIEW_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }
  return sanitizeInterpretationConfig(normalized, options);
}
