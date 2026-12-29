import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  getDeckForTradition,
  getInterpretation,
  getInterpretationProvenance,
  getTradition,
  resolveText,
  type ResolvedInterpretationResult,
} from '../adapters/knowledgeAdapter';
import { loadCardsById } from '../data/cards';
import { createKeyedAsyncCache } from '../data/knowledge/asyncCache';
import { localizeCorrespondenceTerm } from '../data/tarotLibrary';
import {
  buildEditorialEnglishFallback,
  buildHonestUnavailableText,
  getCardInterpretationEntry,
  type CardInterpretationEntry,
} from '../domain/deck';
import type {
  CardOrientation,
  DrawnCardRecord,
  InterpretationConfigSnapshot,
  Locale,
  LocalizedText,
  SpreadCategorySlug,
  TarotCard,
} from '../domain/types';
import type {
  Correspondence,
  EditorialStatusV42,
  InterpretationCompleteness,
  InterpretationContextKey,
  RecordProvenanceV42,
  Tradition,
  TraditionId,
} from '../domain/types/knowledge';
import {
  sanitizeInterpretationConfig,
  resolveShowAdditionalTraditions,
} from '../domain/interpretationVisibility';
import { useKeyedAsyncResource } from '../hooks/useAsyncCachedResource';
import { pickLocalized, UI_COPY } from '../i18n/translations';
import { useShowAdditionalTraditions } from './InterpretationSettingsPanel';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from './KnowledgeStateNotice';
import { ProvenanceFooter } from './ProvenanceFooter';

interface CardInterpretationBlocksProps {
  locale: Locale;
  config?: InterpretationConfigSnapshot;
  orientation: CardOrientation;
  card?: TarotCard;
  cardId: string;
  contextKey?: InterpretationContextKey;
  spreadCategories?: SpreadCategorySlug[];
  savedRecord?: DrawnCardRecord;
  isHistoricalSnapshot?: boolean;
  showAdditionalTraditions?: boolean;
}

export interface LoadedCardBlockPayload {
  resultsByTradition: Partial<Record<TraditionId, ResolvedInterpretationResult>>;
  editorialEnEntry?: CardInterpretationEntry;
  resolvedCard?: TarotCard;
}

export const cardInterpretationBlocksCache = createKeyedAsyncCache<
  [
    {
      cardId: string;
      orientation: CardOrientation;
      contextKey: InterpretationContextKey;
      traditionIds: TraditionId[];
      card?: TarotCard;
      needsEditorialEn: boolean;
    },
  ],
  LoadedCardBlockPayload
>(async ({ cardId, orientation, contextKey, traditionIds, card, needsEditorialEn }) => {
  const [resolvedCard, resolvedList] = await Promise.all([
    card ? Promise.resolve(card) : loadCardsById().then((byId) => byId[cardId]),
    Promise.all(
      traditionIds.map((traditionId) =>
        getInterpretation({
          cardId,
          traditionId,
          orientation,
          context: contextKey,
          deckId: getDeckForTradition(traditionId),
        }).then((res) => [traditionId, res] as const)
      )
    ),
  ]);

  const resultsByTradition = Object.fromEntries(resolvedList) as Partial<
    Record<TraditionId, ResolvedInterpretationResult>
  >;

  let editorialEnEntry: CardInterpretationEntry | undefined;
  if (needsEditorialEn && resolvedCard && traditionIds.includes('arcana_editorial')) {
    editorialEnEntry = await getCardInterpretationEntry(
      resolvedCard,
      orientation,
      contextKey,
      undefined,
      'arcana_editorial'
    );
  }

  return {
    resultsByTradition,
    editorialEnEntry,
    resolvedCard,
  };
});

function resolveTargetTraditions(params: {
  config: InterpretationConfigSnapshot;
  savedRecord?: DrawnCardRecord;
  isHistoricalSnapshot: boolean;
}): TraditionId[] {
  const { config, savedRecord, isHistoricalSnapshot } = params;
  if (isHistoricalSnapshot && savedRecord?.interpretationSnapshots) {
    return [];
  }

  let candidateIds: TraditionId[];
  if (config.interpretationSystemMode === 'comparison') {
    candidateIds = ['arcana_editorial', 'rws'];
  } else if (config.interpretationSystemMode === 'rws' || config.interpretationSystemMode === 'arcana') {
    candidateIds = [config.interpretationSystemMode === 'rws' ? 'rws' : 'arcana_editorial'];
  } else if (config.interpretationDisplayMode === 'additional_only') {
    const standaloneId = config.standaloneTraditionId;
    if (!standaloneId || getTradition(standaloneId)?.role !== 'additional') {
      return [];
    }
    candidateIds = [standaloneId];
  } else if (config.interpretationDisplayMode === 'comparison') {
    candidateIds = ['arcana_editorial', 'rws'];
  } else {
    candidateIds = [config.baseInterpretationSystem];
  }

  const deduped = Array.from(new Set(candidateIds));
  if (savedRecord && !savedRecord.interpretationSnapshots) {
    return deduped.filter((id) => id !== config.baseInterpretationSystem);
  }
  return deduped;
}

export function getCardInterpretationBlockCacheKey(params: {
  cardId: string;
  orientation: CardOrientation;
  contextKey?: InterpretationContextKey;
  traditionIds: TraditionId[];
  needsEditorialEn: boolean;
}): string | null {
  if (params.traditionIds.length === 0) return null;
  const ctx = params.contextKey ?? 'general';
  return `${params.cardId}::${params.orientation}::${ctx}::${params.traditionIds.join(',')}::${
    params.needsEditorialEn ? 'en' : 'l'
  }`;
}

export async function warmCardInterpretationBlocks(params: {
  locale: Locale;
  config?: InterpretationConfigSnapshot;
  orientation: CardOrientation;
  card?: TarotCard;
  cardId: string;
  contextKey?: InterpretationContextKey;
  savedRecord?: DrawnCardRecord;
  isHistoricalSnapshot?: boolean;
  showAdditionalTraditions?: boolean;
}): Promise<void> {
  const isHistoricalSnapshot = Boolean(params.isHistoricalSnapshot);
  const shouldPreserveHistorical =
    isHistoricalSnapshot && Boolean(params.savedRecord?.interpretationSnapshots);
  const showAdditional = resolveShowAdditionalTraditions({
    showAdditionalTraditions: params.showAdditionalTraditions,
  });
  const effectiveConfig: InterpretationConfigSnapshot = shouldPreserveHistorical
    ? (params.config ?? {
        baseInterpretationSystem: 'arcana_editorial',
        enabledAdditionalTraditions: [],
        interpretationDisplayMode: 'primary',
        standaloneTraditionId: undefined,
      })
    : sanitizeInterpretationConfig(params.config, { showAdditionalTraditions: showAdditional });
  if (isHistoricalSnapshot && params.savedRecord && !params.savedRecord.interpretationSnapshots && !params.config) {
    return;
  }
  const traditionIds = resolveTargetTraditions({
    config: effectiveConfig,
    savedRecord: params.savedRecord,
    isHistoricalSnapshot,
  });
  const needsEditorialEn =
    params.locale === 'en' && traditionIds.includes('arcana_editorial');
  const cacheKey = getCardInterpretationBlockCacheKey({
    cardId: params.cardId,
    orientation: params.orientation,
    contextKey: params.contextKey,
    traditionIds,
    needsEditorialEn,
  });
  if (!cacheKey) return;
  await cardInterpretationBlocksCache.load(cacheKey, {
    cardId: params.cardId,
    orientation: params.orientation,
    contextKey: params.contextKey ?? 'general',
    traditionIds,
    card: params.card,
    needsEditorialEn,
  });
}

function getStatusBadgeStyle(status: InterpretationCompleteness): string {
  switch (status) {
    case 'full':
      return 'border-[#D2B982]/45 bg-[#D2B982]/12 text-[#D2B982]';
    case 'partial':
      return 'border-[#D2B982]/35 bg-[#303044] text-[#F5F1F5]';
    case 'unsupported_reversal':
      return 'border-[#B8A6A0]/45 bg-[#B8A6A0]/12 text-[#B8A6A0]';
    case 'missing':
    default:
      return 'border-[#77718D]/40 bg-[#171923]/80 text-[#C9C5D0]';
  }
}

function formatCorrespondenceItem(corr: Correspondence, locale: Locale): string {
  switch (corr.kind) {
    case 'hebrew_letter':
      return locale === 'uk'
        ? `Літера івриту: ${corr.letterName} (${corr.hebrewChar})`
        : locale === 'en'
          ? `Hebrew Letter: ${corr.letterName} (${corr.hebrewChar})`
          : `Буква иврита: ${corr.letterName} (${corr.hebrewChar})`;
    case 'tree_of_life_path':
      return locale === 'uk'
        ? `Шлях на Дереві Життя: ${corr.label} (${corr.fromSephirah} — ${corr.toSephirah})`
        : locale === 'en'
          ? `Tree of Life Path: ${corr.label} (${corr.fromSephirah} — ${corr.toSephirah})`
          : `Путь на Древе Жизни: ${corr.label} (${corr.fromSephirah} — ${corr.toSephirah})`;
    case 'sephirah':
      return locale === 'uk'
        ? `Сефіра ${corr.sephirahNumber}: ${corr.sephirahName}`
        : locale === 'en'
          ? `Sephirah ${corr.sephirahNumber}: ${corr.sephirahName}`
          : `Сефира ${corr.sephirahNumber}: ${corr.sephirahName}`;
    case 'astrological_decan':
      return `${localizeCorrespondenceTerm(corr.sign, locale)} (${corr.decanIndex} decan, ${corr.degreeRange}) · ${localizeCorrespondenceTerm(corr.rulerPlanet, locale)}`;
    case 'planetary':
      return localizeCorrespondenceTerm(corr.planet, locale);
    case 'zodiac':
      return localizeCorrespondenceTerm(corr.sign, locale);
    case 'elemental':
      return localizeCorrespondenceTerm(corr.element, locale);
    case 'numerological':
      return `${corr.numberValue} → ${corr.reductionValue}`;
  }
}

interface ResolvedDisplayEntry {
  traditionId: TraditionId;
  tradition: Tradition | undefined;
  status: InterpretationCompleteness;
  meaningText: string;
  contextText?: string;
  adviceOrWarningLabel?: string;
  adviceOrWarningText?: string;
  provenance?: RecordProvenanceV42;
  editorialStatus?: EditorialStatusV42;
  liveResult?: ResolvedInterpretationResult;
}

function resolveStrictLocaleString(
  value: Parameters<typeof resolveText>[0],
  locale: Locale
): string {
  const res = resolveText(value, locale);
  if (locale === 'en' && (res.isFallback || res.localeUsed !== 'en')) {
    return '';
  }
  return res.text;
}

export const CardInterpretationBlocks: React.FC<CardInterpretationBlocksProps> = ({
  locale,
  config,
  orientation,
  card,
  cardId,
  contextKey = 'general',
  savedRecord,
  isHistoricalSnapshot = false,
  showAdditionalTraditions: showAdditionalProp,
}) => {
  const t = UI_COPY[locale];
  const copy = t.interpretationSystem;
  const showAdditionalTraditions = useShowAdditionalTraditions(showAdditionalProp);

  const [expandedAdditional, setExpandedAdditional] = useState<Record<string, boolean>>({});

  const shouldPreserveHistorical = Boolean(
    isHistoricalSnapshot && savedRecord?.interpretationSnapshots
  );

  const effectiveConfig: InterpretationConfigSnapshot = useMemo(
    () =>
      shouldPreserveHistorical
        ? (config ?? {
            baseInterpretationSystem: 'arcana_editorial',
            enabledAdditionalTraditions: [],
            interpretationDisplayMode: 'primary',
            standaloneTraditionId: undefined,
          })
        : sanitizeInterpretationConfig(config, { showAdditionalTraditions }),
    [config, shouldPreserveHistorical, showAdditionalTraditions]
  );

  const isLegacyBareSnapshot =
    isHistoricalSnapshot && savedRecord && !savedRecord.interpretationSnapshots && !config;

  const traditionIds = useMemo(
    () =>
      isLegacyBareSnapshot
        ? []
        : resolveTargetTraditions({
            config: effectiveConfig,
            savedRecord,
            isHistoricalSnapshot,
          }),
    [effectiveConfig, isHistoricalSnapshot, isLegacyBareSnapshot, savedRecord]
  );

  const needsEditorialEn = locale === 'en' && traditionIds.includes('arcana_editorial');
  const cacheKey = isLegacyBareSnapshot
    ? null
    : getCardInterpretationBlockCacheKey({
        cardId,
        orientation,
        contextKey,
        traditionIds,
        needsEditorialEn,
      });

  const blockState = useKeyedAsyncResource(cardInterpretationBlocksCache, cacheKey, [
    {
      cardId,
      orientation,
      contextKey,
      traditionIds,
      card,
      needsEditorialEn,
    },
  ]);

  // Legacy reading compatibility (pre-snapshot records)
  if (isLegacyBareSnapshot && savedRecord) {
    return (
      <div className="space-y-2">
        <p className="text-[11px] text-[#AAA5B8]">{copy.legacySnapshotNote}</p>
        <p className="text-sm leading-relaxed text-[#F5F1F5]">
          {pickLocalized(savedRecord.interpretationSnapshot, locale)}
        </p>
      </div>
    );
  }

  if (cacheKey && blockState.status === 'loading') {
    return <KnowledgeLoadingNotice locale={locale} compact />;
  }

  if (cacheKey && blockState.status === 'error') {
    return <KnowledgeErrorNotice locale={locale} onRetry={blockState.retry} compact />;
  }

  const payload = blockState.data;
  const resolvedCard = card ?? payload?.resolvedCard;

  const resolveEntry = (traditionId: TraditionId): ResolvedDisplayEntry => {
    const tradition = getTradition(traditionId);

    // If reading from saved history snapshot, prefer persisted snapshot cleanly
    if (isHistoricalSnapshot && savedRecord?.interpretationSnapshots) {
      const snap: LocalizedText | undefined = savedRecord.interpretationSnapshots[traditionId];
      const status: InterpretationCompleteness =
        savedRecord.interpretationStatuses?.[traditionId] ?? (snap ? 'full' : 'missing');

      if (snap) {
        return {
          traditionId,
          tradition,
          status,
          meaningText: pickLocalized(snap, locale),
        };
      }

      return {
        traditionId,
        tradition,
        status,
        meaningText: pickLocalized(
          buildHonestUnavailableText(
            traditionId,
            status === 'unsupported_reversal' ? 'unsupported_reversal' : 'missing'
          ),
          locale
        ),
      };
    }

    // Live or pre-snapshot single-tradition reading fallback
    if (
      savedRecord &&
      !savedRecord.interpretationSnapshots &&
      traditionId === effectiveConfig.baseInterpretationSystem
    ) {
      return {
        traditionId,
        tradition,
        status: 'full',
        meaningText: pickLocalized(savedRecord.interpretationSnapshot, locale),
      };
    }

    const res = payload?.resultsByTradition[traditionId];
    if (!res) {
      return {
        traditionId,
        tradition,
        status: 'missing',
        meaningText: pickLocalized(buildHonestUnavailableText(traditionId, 'missing'), locale),
      };
    }

    const resolvedProvenance = getInterpretationProvenance(res.interpretation, contextKey);
    const resolvedEditorialStatus = res.interpretation?.editorialStatus;

    const strictContextText =
      contextKey !== 'general' && res.interpretation
        ? resolveStrictLocaleString(res.interpretation.contexts[contextKey], locale)
        : '';

    if (traditionId === 'arcana_editorial' && resolvedCard) {
      if (locale === 'en') {
        const enMeaning =
          payload?.editorialEnEntry?.text.en ??
          buildEditorialEnglishFallback(resolvedCard, orientation);
        return {
          traditionId,
          tradition: res.tradition,
          status: res.status,
          meaningText: enMeaning,
          contextText: strictContextText || undefined,
          provenance: resolvedProvenance,
          editorialStatus: resolvedEditorialStatus,
          liveResult: res,
        };
      }
      const meaning =
        orientation === 'upright'
          ? resolvedCard.uprightDetails.general[locale]
          : resolvedCard.reversedDetails.general[locale];
      const auxLabel =
        orientation === 'upright' ? t.encyclopedia.advice : t.encyclopedia.warning;
      const auxText =
        orientation === 'upright'
          ? resolvedCard.uprightDetails.advice[locale]
          : resolvedCard.reversedDetails.warning[locale];
      return {
        traditionId,
        tradition: res.tradition,
        status: res.status,
        meaningText: meaning,
        contextText:
          strictContextText && strictContextText !== meaning ? strictContextText : undefined,
        adviceOrWarningLabel: auxLabel,
        adviceOrWarningText: auxText,
        provenance: resolvedProvenance,
        editorialStatus: resolvedEditorialStatus,
        liveResult: res,
      };
    }

    if (res.status === 'unsupported_reversal') {
      return {
        traditionId,
        tradition: res.tradition,
        status: 'unsupported_reversal',
        meaningText: pickLocalized(
          buildHonestUnavailableText(traditionId, 'unsupported_reversal'),
          locale
        ),
        liveResult: res,
      };
    }

    if (res.interpretation) {
      const meaningRes = resolveText(res.interpretation.meaning, locale);
      const meaningText =
        locale === 'en' && (meaningRes.isFallback || meaningRes.localeUsed !== 'en')
          ? resolvedCard
            ? buildEditorialEnglishFallback(resolvedCard, orientation)
            : ''
          : meaningRes.text;
      const auxLabel =
        orientation === 'upright' ? t.encyclopedia.advice : t.encyclopedia.warning;
      const auxRes = resolveText(
        orientation === 'upright' ? res.interpretation.advice : res.interpretation.warning,
        locale
      );
      const auxText =
        locale === 'en' && (auxRes.isFallback || auxRes.localeUsed !== 'en')
          ? ''
          : auxRes.text;
      return {
        traditionId,
        tradition: res.tradition,
        status: res.status,
        meaningText,
        contextText:
          strictContextText && strictContextText !== meaningText ? strictContextText : undefined,
        adviceOrWarningLabel: auxText ? auxLabel : undefined,
        adviceOrWarningText: auxText || undefined,
        provenance: resolvedProvenance,
        editorialStatus: resolvedEditorialStatus,
        liveResult: res,
      };
    }

    if (res.status === 'partial') {
      return {
        traditionId,
        tradition: res.tradition,
        status: 'partial',
        meaningText: '',
        provenance: resolvedProvenance,
        editorialStatus: resolvedEditorialStatus,
        liveResult: res,
      };
    }

    return {
      traditionId,
      tradition: res.tradition,
      status: 'missing',
      meaningText: pickLocalized(buildHonestUnavailableText(traditionId, 'missing'), locale),
      liveResult: res,
    };
  };

  const renderEntryBody = (entry: ResolvedDisplayEntry, compact = false) => {
    const statusLabel = copy.statusBadges[entry.status];
    const tradName = entry.tradition
      ? resolveText(entry.tradition.name, locale).text
      : entry.traditionId;

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={compact ? 'text-sm font-semibold text-[#F5F1F5]' : 'font-display text-lg font-semibold text-[#F5F1F5]'}>
              {tradName}
            </span>
            {entry.tradition?.isPsychologicalLens && (
              <span className="rounded-md border border-[#77718D]/35 bg-[#171923]/75 px-2 py-0.5 text-[10px] font-medium text-[#C9C5D0]">
                {copy.jungianLensBadge}
              </span>
            )}
          </div>
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeStyle(
              entry.status
            )}`}
          >
            {statusLabel}
          </span>
        </div>

        {entry.status === 'missing' || entry.status === 'unsupported_reversal' ? (
          <div className="rounded-xl border border-[#77718D]/20 bg-[#171923]/55 p-3.5 text-xs leading-relaxed text-[#C9C5D0]">
            <p>{entry.meaningText}</p>
            <p className="mt-1.5 text-[11px] text-[#AAA5B8]">{copy.noFallbackNote}</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {entry.meaningText && (
              <p className={compact ? 'text-xs leading-relaxed text-[#F5F1F5]' : 'text-sm leading-relaxed text-[#F5F1F5]'}>
                {entry.meaningText}
              </p>
            )}
            {entry.contextText && (
              <div className="rounded-lg border border-[#D2B982]/20 bg-[#171923]/55 p-3 text-xs leading-relaxed text-[#C9C5D0]">
                <span className="font-semibold text-[#D2B982]">
                  {t.encyclopedia.contextLabels[contextKey]}:{' '}
                </span>
                {entry.contextText}
              </div>
            )}
            {entry.adviceOrWarningText && entry.adviceOrWarningLabel && (
              <div
                className={`rounded-lg border p-3 text-xs leading-relaxed text-[#C9C5D0] ${
                  orientation === 'upright'
                    ? 'border-[#D2B982]/25 bg-[#171923]/60'
                    : 'border-[#B8A6A0]/25 bg-[#171923]/60'
                }`}
              >
                <span
                  className={`font-semibold ${
                    orientation === 'upright' ? 'text-[#D2B982]' : 'text-[#B8A6A0]'
                  }`}
                >
                  {entry.adviceOrWarningLabel}:{' '}
                </span>
                {entry.adviceOrWarningText}
              </div>
            )}
            <ProvenanceFooter
              locale={locale}
              provenance={entry.provenance}
              editorialStatus={entry.editorialStatus}
            />
            {entry.status === 'partial' && entry.liveResult && (entry.liveResult.correspondences.length > 0 || entry.liveResult.symbolism.length > 0) && (
              <div className="space-y-2 rounded-lg border border-[#77718D]/25 bg-[#171923]/55 p-3 text-xs">
                <p className="font-semibold text-[#D2B982]">{copy.partialAuxHeading}</p>
                {entry.liveResult.symbolism.map((sym) => {
                  const obsRes = resolveText(sym.visualObservation, locale);
                  const interpRes = resolveText(sym.interpretation, locale);
                  const obsText =
                    locale === 'en' && (obsRes.isFallback || obsRes.localeUsed !== 'en')
                      ? ''
                      : obsRes.text;
                  const interpText =
                    locale === 'en' && (interpRes.isFallback || interpRes.localeUsed !== 'en')
                      ? ''
                      : interpRes.text;
                  if (!obsText && !interpText) return null;
                  return (
                    <div key={sym.id} className="space-y-0.5 text-[#C9C5D0]">
                      {obsText && (
                        <p>
                          <strong className="text-[#F5F1F5]">{t.encyclopedia.visualObservation}: </strong>
                          {obsText}
                        </p>
                      )}
                      {interpText && (
                        <p>
                          <strong className="text-[#F5F1F5]">{t.encyclopedia.meaningLabel}: </strong>
                          {interpText}
                        </p>
                      )}
                    </div>
                  );
                })}
                {entry.liveResult.correspondences.length > 0 && (
                  <ul className="space-y-1 text-[#C9C5D0]">
                    {entry.liveResult.correspondences.map((corr) => (
                      <li key={corr.id}>• {formatCorrespondenceItem(corr, locale)}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // Mode 3: Additional Tradition Only
  if (effectiveConfig.interpretationDisplayMode === 'additional_only') {
    const standaloneId = effectiveConfig.standaloneTraditionId;
    const isValidStandalone =
      Boolean(standaloneId) && getTradition(standaloneId!)?.role === 'additional';

    const standaloneEntry =
      isValidStandalone && standaloneId ? resolveEntry(standaloneId) : undefined;

    if (!standaloneEntry) {
      return (
        <div className="rounded-xl border border-[#77718D]/25 bg-[#171923]/60 p-4 text-xs leading-relaxed text-[#C9C5D0]">
          {copy.standaloneNoSelection}
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-[#77718D]/25 bg-[#303044]/60 p-4">
        {renderEntryBody(standaloneEntry)}
      </div>
    );
  }

  const primaryEntry = resolveEntry(effectiveConfig.baseInterpretationSystem);

  // Public comparison is independent from the legacy additional-tradition comparison mode.
  if (effectiveConfig.interpretationSystemMode === 'comparison') {
    const publicEntries = [resolveEntry('arcana_editorial'), resolveEntry('rws')];
    const labels = ['ARCANA', locale === 'en' ? 'Rider–Waite' : locale === 'uk' ? 'Райдер—Уейт' : 'Райдер—Уэйт'];
    return (
      <div className="space-y-4">
        {publicEntries.map((entry, index) => (
          <section key={entry.traditionId} className="space-y-2 rounded-xl border border-[#D2B982]/35 bg-[#303044]/75 p-4">
            <p className="text-[11px] font-semibold tracking-wide text-[#D2B982] uppercase">{labels[index]}</p>
            {renderEntryBody(entry)}
          </section>
        ))}
      </div>
    );
  }

  // Mode 1: Primary Only
  if (effectiveConfig.interpretationDisplayMode === 'primary') {
    return (
      <div className="rounded-xl border border-[#D2B982]/25 bg-[#303044]/60 p-4">
        {renderEntryBody(primaryEntry)}
      </div>
    );
  }

  // Mode 2: Primary + Additional Traditions (Comparison)
  const additionalEntries =
    effectiveConfig.enabledAdditionalTraditions.length > 0
      ? effectiveConfig.enabledAdditionalTraditions.map((id) => resolveEntry(id))
      : [resolveEntry(
          effectiveConfig.baseInterpretationSystem === 'arcana_editorial' ? 'rws' : 'arcana_editorial'
        )];

  return (
    <div className="space-y-4">
      {/* Independent base-system comparison: never merge the two traditions. */}
      <div className="space-y-2 rounded-xl border border-[#D2B982]/35 bg-[#303044]/75 p-4">
        <p className="text-[11px] font-semibold tracking-wide text-[#D2B982] uppercase">
          {effectiveConfig.interpretationDisplayMode === 'comparison' ? (locale === 'en' ? 'ARCANA' : locale === 'uk' ? 'ARCANA' : 'ARCANA') : copy.primarySectionHeading}
        </p>
        {renderEntryBody(primaryEntry)}
      </div>

      {/* Additional Traditions (compact collapsible blocks or single-line empty notice) */}
      {additionalEntries.length === 0 ? (
        <p className="px-1 text-xs text-[#AAA5B8]">{copy.additionalEmptyHint}</p>
      ) : (
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold tracking-wide text-[#C9C5D0] uppercase">
            {effectiveConfig.interpretationDisplayMode === 'comparison' && effectiveConfig.enabledAdditionalTraditions.length === 0 ? (locale === 'en' ? 'Rider–Waite' : locale === 'uk' ? 'Райдер—Уейт' : 'Райдер—Уэйт') : copy.additionalSectionHeading}
          </p>

          <div className="space-y-2">
            {additionalEntries.map((entry) => {
              const isOpen = expandedAdditional[entry.traditionId] ?? true;
              const tradName = entry.tradition
                ? resolveText(entry.tradition.name, locale).text
                : entry.traditionId;
              const statusLabel = copy.statusBadges[entry.status];

              return (
                <div
                  key={entry.traditionId}
                  className="rounded-xl border border-[#77718D]/25 bg-[#171923]/65"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedAdditional((prev) => ({
                        ...prev,
                        [entry.traditionId]: !(prev[entry.traditionId] ?? true),
                      }))
                    }
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#F5F1F5]">{tradName}</span>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${getStatusBadgeStyle(
                          entry.status
                        )}`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#AAA5B8]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#AAA5B8]" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#77718D]/20 p-3.5">
                      {renderEntryBody(entry, true)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
