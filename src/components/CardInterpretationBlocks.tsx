import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  getDeckForTradition,
  getInterpretation,
  getInterpretationProvenance,
  getTradition,
  resolveText,
  type ResolvedInterpretationResult,
} from '../adapters/knowledgeAdapter';
import { SOURCES_BY_ID } from '../data/knowledge/sourcesAndClaims';
import { localizeCorrespondenceTerm } from '../data/tarotLibrary';
import {
  buildEditorialEnglishFallback,
  buildHonestUnavailableText,
  getCardInterpretationEntry,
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
  InterpretationCompleteness,
  InterpretationContextKey,
  Tradition,
  TraditionId,
} from '../domain/types/knowledge';
import { pickLocalized, UI_COPY } from '../i18n/translations';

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
  provenanceOriginLabel?: string;
  provenanceStatusLabel?: string;
  provenanceDetail?: string;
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
}) => {
  const t = UI_COPY[locale];
  const copy = t.interpretationSystem;

  const [expandedAdditional, setExpandedAdditional] = useState<Record<string, boolean>>({});

  // Legacy reading compatibility (pre-snapshot records)
  if (isHistoricalSnapshot && savedRecord && !savedRecord.interpretationSnapshots && !config) {
    return (
      <div className="space-y-2">
        <p className="text-[11px] text-[#AAA5B8]">{copy.legacySnapshotNote}</p>
        <p className="text-sm leading-relaxed text-[#F5F1F5]">
          {pickLocalized(savedRecord.interpretationSnapshot, locale)}
        </p>
      </div>
    );
  }

  const effectiveConfig: InterpretationConfigSnapshot = config ?? {
    baseInterpretationSystem: 'arcana_editorial',
    enabledAdditionalTraditions: [],
    interpretationDisplayMode: 'primary',
    standaloneTraditionId: undefined,
  };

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

    const res = getInterpretation({
      cardId,
      traditionId,
      orientation,
      context: contextKey,
      deckId: getDeckForTradition(traditionId),
    });

    const resolvedProvenance = getInterpretationProvenance(res.interpretation, contextKey);
    const provenanceOriginLabel = resolvedProvenance
      ? t.encyclopedia.provenanceOrigins[resolvedProvenance.origin]
      : undefined;
    const provenanceStatusLabel = resolvedProvenance
      ? t.encyclopedia.editorialStatuses[resolvedProvenance.editorialStatus]
      : res.interpretation?.editorialStatus
        ? t.encyclopedia.editorialStatuses[res.interpretation.editorialStatus]
        : undefined;
    const provenanceSourceTitles = (resolvedProvenance?.sourceRefs ?? [])
      .map((sRef) => SOURCES_BY_ID[sRef]?.title)
      .filter((title): title is string => Boolean(title));
    const provenanceDetail =
      resolvedProvenance?.pageOrSection ??
      (provenanceSourceTitles.length > 0 ? provenanceSourceTitles[0] : undefined);

    const strictContextText =
      contextKey !== 'general' && res.interpretation
        ? resolveStrictLocaleString(res.interpretation.contexts[contextKey], locale)
        : '';

    if (traditionId === 'arcana_editorial' && card) {
      if (locale === 'en') {
        const entry = getCardInterpretationEntry(
          card,
          orientation,
          contextKey,
          undefined,
          'arcana_editorial'
        );
        return {
          traditionId,
          tradition: res.tradition,
          status: res.status,
          meaningText: entry.text.en ?? buildEditorialEnglishFallback(card, orientation),
          contextText: strictContextText || undefined,
          provenanceOriginLabel,
          provenanceStatusLabel,
          provenanceDetail,
          liveResult: res,
        };
      }
      const meaning =
        orientation === 'upright'
          ? card.uprightDetails.general[locale]
          : card.reversedDetails.general[locale];
      const auxLabel =
        orientation === 'upright' ? t.encyclopedia.advice : t.encyclopedia.warning;
      const auxText =
        orientation === 'upright'
          ? card.uprightDetails.advice[locale]
          : card.reversedDetails.warning[locale];
      return {
        traditionId,
        tradition: res.tradition,
        status: res.status,
        meaningText: meaning,
        contextText:
          strictContextText && strictContextText !== meaning ? strictContextText : undefined,
        adviceOrWarningLabel: auxLabel,
        adviceOrWarningText: auxText,
        provenanceOriginLabel,
        provenanceStatusLabel,
        provenanceDetail,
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
          ? card
            ? buildEditorialEnglishFallback(card, orientation)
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
        provenanceOriginLabel,
        provenanceStatusLabel,
        provenanceDetail,
        liveResult: res,
      };
    }

    if (res.status === 'partial') {
      return {
        traditionId,
        tradition: res.tradition,
        status: 'partial',
        meaningText: '',
        provenanceOriginLabel,
        provenanceStatusLabel,
        provenanceDetail,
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
            {(entry.provenanceOriginLabel || entry.provenanceStatusLabel || entry.provenanceDetail) && (
              <p className="text-[11px] leading-relaxed text-[#AAA5B8]">
                {[entry.provenanceOriginLabel, entry.provenanceStatusLabel, entry.provenanceDetail]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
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

  // Mode 1: Primary Only
  if (effectiveConfig.interpretationDisplayMode === 'primary') {
    return (
      <div className="rounded-xl border border-[#D2B982]/25 bg-[#303044]/60 p-4">
        {renderEntryBody(primaryEntry)}
      </div>
    );
  }

  // Mode 2: Primary + Additional Traditions (Comparison)
  const additionalEntries = effectiveConfig.enabledAdditionalTraditions.map((id) =>
    resolveEntry(id)
  );

  return (
    <div className="space-y-4">
      {/* Primary Base System (visually dominant) */}
      <div className="space-y-2 rounded-xl border border-[#D2B982]/35 bg-[#303044]/75 p-4">
        <p className="text-[11px] font-semibold tracking-wide text-[#D2B982] uppercase">
          {copy.primarySectionHeading}
        </p>
        {renderEntryBody(primaryEntry)}
      </div>

      {/* Additional Traditions (compact collapsible blocks or single-line empty notice) */}
      {additionalEntries.length === 0 ? (
        <p className="px-1 text-xs text-[#AAA5B8]">{copy.additionalEmptyHint}</p>
      ) : (
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold tracking-wide text-[#C9C5D0] uppercase">
            {copy.additionalSectionHeading}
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
