import type { InterpretationConfigSnapshot, UserSettings } from './types';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationDisplayMode,
  InterpretationSystemMode,
} from './types/knowledge';

export const SHOW_ADDITIONAL_TRADITIONS = false;

export const PUBLIC_TRADITION_IDS = ['arcana_editorial', 'rws'] as const;

export type PublicTraditionId = (typeof PUBLIC_TRADITION_IDS)[number];

export interface AdditionalTraditionsVisibilityOptions {
  showAdditionalTraditions?: boolean;
}

const PUBLIC_TRADITION_SET = new Set<string>(PUBLIC_TRADITION_IDS);
const ADDITIONAL_TRADITION_SET = new Set<AdditionalTraditionId>([
  'golden_dawn',
  'marseille',
  'thoth',
  'etteilla',
  'french_occult',
  'jungian_lens',
]);
const SYSTEM_MODE_SET = new Set<InterpretationSystemMode>(['arcana', 'rws', 'comparison']);
const DISPLAY_MODE_SET = new Set<InterpretationDisplayMode>([
  'primary',
  'comparison',
  'additional_only',
]);

export function isPublicTraditionId(id: unknown): id is PublicTraditionId {
  return typeof id === 'string' && PUBLIC_TRADITION_SET.has(id);
}

export function resolveShowAdditionalTraditions(
  options?: AdditionalTraditionsVisibilityOptions
): boolean {
  return options?.showAdditionalTraditions ?? SHOW_ADDITIONAL_TRADITIONS;
}

export function sanitizeInterpretationConfig(
  config?: Partial<InterpretationConfigSnapshot> | null,
  options?: AdditionalTraditionsVisibilityOptions
): InterpretationConfigSnapshot {
  const baseInterpretationSystem: BaseInterpretationSystem = isPublicTraditionId(
    config?.baseInterpretationSystem
  )
    ? config.baseInterpretationSystem
    : 'arcana_editorial';
  // Missing mode identifies a historical snapshot/settings object: retain its legacy display semantics.
  const requestedSystemMode = config?.interpretationSystemMode && SYSTEM_MODE_SET.has(config.interpretationSystemMode)
    ? config.interpretationSystemMode : undefined;
  const interpretationSystemMode: InterpretationSystemMode | undefined = requestedSystemMode === 'comparison'
    ? 'comparison'
    : isPublicTraditionId(config?.baseInterpretationSystem)
      ? config.baseInterpretationSystem === 'rws' ? 'rws' : 'arcana'
      : requestedSystemMode;

  if (!resolveShowAdditionalTraditions(options)) {
    return {
      ...(interpretationSystemMode ? { interpretationSystemMode } : {}),
      baseInterpretationSystem,
      enabledAdditionalTraditions: [],
      // Advanced legacy display is hidden in the public UI; raw persisted settings remain untouched.
      interpretationDisplayMode: 'primary',
      standaloneTraditionId: undefined,
    };
  }

  const rawAdditional = Array.isArray(config?.enabledAdditionalTraditions)
    ? config.enabledAdditionalTraditions.filter((id): id is AdditionalTraditionId =>
        ADDITIONAL_TRADITION_SET.has(id as AdditionalTraditionId)
      )
    : [];
  const enabledAdditionalTraditions = Array.from(new Set(rawAdditional));

  let standaloneTraditionId: AdditionalTraditionId | undefined =
    config?.standaloneTraditionId &&
    ADDITIONAL_TRADITION_SET.has(config.standaloneTraditionId)
      ? config.standaloneTraditionId
      : undefined;

  let interpretationDisplayMode: InterpretationDisplayMode =
    config?.interpretationDisplayMode &&
    DISPLAY_MODE_SET.has(config.interpretationDisplayMode)
      ? config.interpretationDisplayMode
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

export function sanitizeUserSettings(
  settings: UserSettings,
  options?: AdditionalTraditionsVisibilityOptions
): UserSettings {
  const sanitized = sanitizeInterpretationConfig(settings, options);
  return {
    ...settings,
    ...sanitized,
    preferredTradition: sanitized.baseInterpretationSystem,
  };
}
