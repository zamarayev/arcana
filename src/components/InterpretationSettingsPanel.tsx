import React, { createContext, useContext, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  getAllTraditionCoveragesCache,
  getTraditions,
  resolveText,
} from '../adapters/knowledgeAdapter';
import {
  isPublicTraditionId,
  PUBLIC_TRADITION_IDS,
  sanitizeInterpretationConfig,
  SHOW_ADDITIONAL_TRADITIONS,
} from '../domain/interpretationVisibility';
import type { InterpretationConfigSnapshot, Locale } from '../domain/types';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationDisplayMode,
  InterpretationSystemMode,
} from '../domain/types/knowledge';
import { useAsyncCachedResource } from '../hooks/useAsyncCachedResource';
import { UI_COPY } from '../i18n/translations';
import { KnowledgeErrorNotice, KnowledgeLoadingNotice } from './KnowledgeStateNotice';

export { PUBLIC_TRADITION_IDS, sanitizeInterpretationConfig, SHOW_ADDITIONAL_TRADITIONS };

export const AdditionalTraditionsUiContext = createContext<boolean | undefined>(undefined);

export function useShowAdditionalTraditions(override?: boolean): boolean {
  const contextValue = useContext(AdditionalTraditionsUiContext);
  return override ?? contextValue ?? SHOW_ADDITIONAL_TRADITIONS;
}

interface InterpretationSettingsPanelProps {
  locale: Locale;
  config: InterpretationConfigSnapshot;
  scopeTitle?: string;
  scopeHint?: string;
  standaloneSelectId?: string;
  showAdditionalTraditions?: boolean;
  onSelectSystemMode?: (mode: InterpretationSystemMode) => void;
  /** Legacy callback retained for older embedded consumers. */
  onSelectBaseSystem?: (baseId: BaseInterpretationSystem) => void;
  onSelectDisplayMode: (mode: InterpretationDisplayMode) => void;
  onToggleAdditional: (tradId: AdditionalTraditionId) => void;
  onSelectStandalone: (tradId: AdditionalTraditionId | undefined) => void;
}

export const InterpretationSettingsPanel: React.FC<InterpretationSettingsPanelProps> = ({
  locale,
  config,
  scopeTitle,
  scopeHint,
  standaloneSelectId = 'standalone-tradition-select',
  showAdditionalTraditions: showAdditionalProp,
  onSelectSystemMode,
  onSelectBaseSystem,
  onSelectDisplayMode,
  onToggleAdditional,
  onSelectStandalone,
}) => {
  const showAdditionalTraditions = useShowAdditionalTraditions(showAdditionalProp);
  const effectiveConfig = useMemo(
    () => sanitizeInterpretationConfig(config, { showAdditionalTraditions }),
    [config, showAdditionalTraditions]
  );
  const copy = UI_COPY[locale].interpretationSystem;
  const traditions = useMemo(() => getTraditions(), []);
  const baseTraditions = useMemo(
    () => traditions.filter((tr) => tr.role === 'base' && isPublicTraditionId(tr.id)),
    [traditions]
  );
  const additionalTraditions = useMemo(
    () => traditions.filter((tr) => tr.role === 'additional'),
    [traditions]
  );

  const coverageState = useAsyncCachedResource(getAllTraditionCoveragesCache());
  const coverageMap = coverageState.data;

  const [expandedInfo, setExpandedInfo] = useState<Record<string, boolean>>({});
  const radioGroupId = standaloneSelectId;

  return (
    <div className="space-y-6">
      {(scopeTitle || scopeHint) && (
        <div className="rounded-2xl border border-[#D2B982]/30 bg-[#222438] p-5">
          {scopeTitle && (
            <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">{scopeTitle}</h2>
          )}
          {scopeHint && (
            <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{scopeHint}</p>
          )}
        </div>
      )}

      {coverageState.status === 'loading' && (
        <KnowledgeLoadingNotice locale={locale} compact />
      )}
      {coverageState.status === 'error' && (
        <KnowledgeErrorNotice locale={locale} onRetry={coverageState.retry} compact />
      )}

      {/* Block 1: Base Interpretation System (ARCANA vs Classic RWS) */}
      <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
            {copy.baseSystemTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{copy.baseSystemHint}</p>
        </div>

        <div className="space-y-3" role="radiogroup" aria-label={copy.baseSystemTitle}>
          {baseTraditions.map((tr) => {
            const baseId = tr.id as BaseInterpretationSystem;
            const selected = effectiveConfig.interpretationSystemMode === (baseId === 'rws' ? 'rws' : 'arcana');
            const cov = coverageMap?.[tr.id];
            const infoOpen = Boolean(expandedInfo[tr.id]);

            return (
              <div
                key={tr.id}
                className={`rounded-xl border p-4 transition-colors ${
                  selected
                    ? 'border-[#D2B982] bg-[#303044]/85'
                    : 'border-[#77718D]/25 bg-[#171923]/60'
                }`}
              >
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="radio"
                    name={`base-interpretation-system-${radioGroupId}`}
                    checked={selected}
                    onChange={() => {
                      const mode = baseId === 'rws' ? 'rws' : 'arcana';
                      if (onSelectSystemMode) onSelectSystemMode(mode);
                      else onSelectBaseSystem?.(baseId);
                    }}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#D2B982]"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-lg font-semibold text-[#F5F1F5]">
                        {resolveText(tr.name, locale).text}
                      </span>
                      {cov && (
                        <span className="text-[11px] text-[#D2B982] tabular-nums">
                          {copy.coverageFull}: {cov.fullCount}
                          {cov.partialCount > 0 ? ` · ${copy.coveragePartial}: ${cov.partialCount}` : ''}{' '}
                          {copy.coverageOfTotal} {cov.totalCards}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-[#C9C5D0]">
                      {resolveText(tr.description, locale).text}
                    </p>
                  </div>
                </label>

                <div className="mt-2.5 pl-7">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedInfo((prev) => ({ ...prev, [tr.id]: !prev[tr.id] }))
                    }
                    className="inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-[#D2B982] hover:underline sm:min-h-[32px] sm:text-[11px]"
                  >
                    <span>{copy.limitationsHeading}</span>
                    {infoOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {infoOpen && (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-[#77718D]/20 bg-[#171923]/65 p-3 text-[11px] leading-relaxed text-[#C9C5D0]">
                      <p>{resolveText(tr.differenceFromBase, locale).text}</p>
                      <p className="text-[#AAA5B8]">{resolveText(tr.limitations, locale).text}</p>
                      {cov && (
                        <p className="text-[#D2B982] tabular-nums">
                          {[
                            cov.thematicContextCount ? `${copy.coverageContexts}: ${cov.thematicContextCount}` : '',
                            cov.correspondenceCount ? `${copy.coverageCorrespondences}: ${cov.correspondenceCount}` : '',
                            cov.symbolismCount ? `${copy.coverageSymbolism}: ${cov.symbolismCount}` : '',
                            cov.psychologyCount ? `${copy.coveragePsychology}: ${cov.psychologyCount}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <label className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
          effectiveConfig.interpretationSystemMode === 'comparison'
            ? 'border-[#D2B982] bg-[#303044]/85'
            : 'border-[#77718D]/25 bg-[#171923]/60'
        }`}>
          <input
            type="radio"
            name={`public-interpretation-mode-${radioGroupId}`}
            checked={effectiveConfig.interpretationSystemMode === 'comparison'}
            onChange={() => onSelectSystemMode?.('comparison')}
            className="mt-1 h-4 w-4 shrink-0 accent-[#D2B982]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#F5F1F5]">
              {locale === 'en' ? 'Comparative analysis: ARCANA + Rider–Waite' : locale === 'uk' ? 'Порівняння: ARCANA + Райдера—Уейта' : 'Сравнение: ARCANA + Райдера—Уэйта'}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#C9C5D0]">
              {locale === 'en' ? 'Show both systems independently for the same card.' : locale === 'uk' ? 'Показувати обидві системи окремо для тієї самої карти.' : 'Показывать обе системы отдельно для одной и той же карты.'}
            </p>
          </div>
        </label>
      </section>

      {showAdditionalTraditions && (
        <>
          {/* Block 2: Interpretation Display Mode */}
          <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {copy.displayModeTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{copy.displayModeHint}</p>
            </div>

            <div className="space-y-2.5" role="radiogroup" aria-label={copy.displayModeTitle}>
              {(
                [
                  {
                    id: 'primary',
                    label: copy.modePrimaryLabel,
                    desc: copy.modePrimaryDesc,
                  },
                  {
                    id: 'comparison',
                    label: copy.modeComparisonLabel,
                    desc: copy.modeComparisonDesc,
                  },
                  {
                    id: 'additional_only',
                    label: copy.modeAdditionalOnlyLabel,
                    desc: copy.modeAdditionalOnlyDesc,
                  },
                ] as const
              ).map((modeOpt) => {
                const selected = effectiveConfig.interpretationDisplayMode === modeOpt.id;
                return (
                  <label
                    key={modeOpt.id}
                    className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      selected
                        ? 'border-[#D2B982] bg-[#303044]/85'
                        : 'border-[#77718D]/25 bg-[#171923]/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`interpretation-display-mode-${radioGroupId}`}
                      checked={selected}
                      onChange={() => onSelectDisplayMode(modeOpt.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#D2B982]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#F5F1F5]">{modeOpt.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#C9C5D0]">{modeOpt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            {effectiveConfig.interpretationDisplayMode === 'additional_only' && (
              <div className="space-y-2 rounded-xl border border-[#D2B982]/30 bg-[#171923]/65 p-4">
                <label
                  htmlFor={standaloneSelectId}
                  className="block text-xs font-semibold text-[#D2B982]"
                >
                  {copy.standalonePickerLabel}
                </label>
                <select
                  id={standaloneSelectId}
                  value={effectiveConfig.standaloneTraditionId ?? ''}
                  onChange={(e) =>
                    onSelectStandalone(
                      (e.target.value || undefined) as AdditionalTraditionId | undefined
                    )
                  }
                  className="w-full rounded-xl border border-[#77718D]/35 bg-[#222438] px-3.5 py-2.5 text-sm text-[#F5F1F5] focus:border-[#D2B982] focus:outline-none"
                >
                  <option value="">{copy.standalonePickerLabel}</option>
                  {additionalTraditions.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {resolveText(tr.name, locale).text}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>

          {/* Block 3: 6 Additional Traditions */}
          <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
                {copy.additionalTraditionsTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">
                {copy.additionalTraditionsHint}
              </p>
            </div>

            <div className="space-y-3">
              {additionalTraditions.map((tr) => {
                const addId = tr.id as AdditionalTraditionId;
                const checked = effectiveConfig.enabledAdditionalTraditions.includes(addId);
                const cov = coverageMap?.[tr.id];
                const infoOpen = Boolean(expandedInfo[tr.id]);

            return (
              <div
                key={tr.id}
                className={`rounded-xl border p-4 transition-colors ${
                  checked
                    ? 'border-[#D2B982]/60 bg-[#303044]/75'
                    : 'border-[#77718D]/25 bg-[#171923]/60'
                }`}
              >
                <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleAdditional(addId)}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#D2B982]"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5F1F5]">
                        {resolveText(tr.name, locale).text}
                      </span>
                      {cov && (
                        <span className="text-[11px] text-[#C9C5D0] tabular-nums">
                          {copy.coverageFull}: {cov.fullCount}
                          {cov.partialCount > 0 ? ` · ${copy.coveragePartial}: ${cov.partialCount}` : ''}{' '}
                          {copy.coverageOfTotal} {cov.totalCards}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-[#C9C5D0]">
                      {resolveText(tr.description, locale).text}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#AAA5B8]">
                      <span>
                        {tr.supportsReversed ? copy.supportsReversalsYes : copy.supportsReversalsNo}
                      </span>
                      {tr.isPsychologicalLens && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#D2B982]">{copy.jungianLensBadge}</span>
                        </>
                      )}
                    </div>
                  </div>
                </label>

                <div className="mt-2.5 pl-8">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedInfo((prev) => ({ ...prev, [tr.id]: !prev[tr.id] }))
                    }
                    className="inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-[#D2B982] hover:underline sm:min-h-[32px] sm:text-[11px]"
                  >
                    <span>{copy.differenceToggle}</span>
                    {infoOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {infoOpen && (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-[#77718D]/20 bg-[#171923]/65 p-3 text-[11px] leading-relaxed text-[#C9C5D0]">
                      <p>{resolveText(tr.differenceFromBase, locale).text}</p>
                      <p className="text-[#AAA5B8]">{resolveText(tr.limitations, locale).text}</p>
                      {cov && (
                        <p className="text-[#D2B982] tabular-nums">
                          {[
                            cov.thematicContextCount ? `${copy.coverageContexts}: ${cov.thematicContextCount}` : '',
                            cov.correspondenceCount ? `${copy.coverageCorrespondences}: ${cov.correspondenceCount}` : '',
                            cov.symbolismCount ? `${copy.coverageSymbolism}: ${cov.symbolismCount}` : '',
                            cov.psychologyCount ? `${copy.coveragePsychology}: ${cov.psychologyCount}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
              );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
