import React, { createContext, useContext } from 'react';
import { ChevronDown } from 'lucide-react';
import { SOURCES_BY_ID } from '../data/knowledge/sourcesAndClaims';
import type { Locale } from '../domain/types';
import type {
  EditorialStatusV42,
  RecordProvenanceV42,
  Source,
} from '../domain/types/knowledge';
import { UI_COPY } from '../i18n/translations';

export const SHOW_PROVENANCE_UI = false;

export const ProvenanceUiContext = createContext<boolean | undefined>(undefined);

export function useShowProvenanceUi(override?: boolean): boolean {
  const contextValue = useContext(ProvenanceUiContext);
  return override ?? contextValue ?? SHOW_PROVENANCE_UI;
}

interface ProvenanceFooterProps {
  locale: Locale;
  provenance?: RecordProvenanceV42;
  editorialStatus?: EditorialStatusV42;
  prefixLabel?: string;
  sourceOrderRefIds?: readonly string[];
  compact?: boolean;
  className?: string;
  showProvenance?: boolean;
}

export function resolveProvenanceSources(
  sourceRefs: readonly string[] | undefined,
  preferredIds?: readonly string[]
): Source[] {
  if (!sourceRefs || sourceRefs.length === 0) {
    return [];
  }

  const seen = new Set<string>();
  const uniqueIds: string[] = [];
  for (const id of sourceRefs) {
    if (!seen.has(id)) {
      seen.add(id);
      uniqueIds.push(id);
    }
  }

  const orderedIds =
    preferredIds && preferredIds.length > 0
      ? [
          ...uniqueIds.filter((id) => preferredIds.includes(id)),
          ...uniqueIds.filter((id) => !preferredIds.includes(id)),
        ]
      : uniqueIds;

  return orderedIds
    .map((id) => SOURCES_BY_ID[id])
    .filter((src): src is Source => Boolean(src));
}

export const ProvenanceFooter: React.FC<ProvenanceFooterProps> = ({
  locale,
  provenance,
  editorialStatus,
  prefixLabel,
  sourceOrderRefIds,
  compact = false,
  className = '',
  showProvenance: showProvenanceProp,
}) => {
  const showProvenance = useShowProvenanceUi(showProvenanceProp);
  if (!showProvenance) {
    return null;
  }

  const t = UI_COPY[locale];

  const originLabel = provenance
    ? t.encyclopedia.provenanceOrigins[provenance.origin]
    : undefined;
  const effectiveStatus = provenance?.editorialStatus ?? editorialStatus;
  const statusLabel = effectiveStatus
    ? t.encyclopedia.editorialStatuses[effectiveStatus]
    : undefined;
  const confidenceText = provenance?.confidence
    ? `${t.encyclopedia.confidenceLabel}: ${t.encyclopedia.confidenceLevels[provenance.confidence]}`
    : undefined;

  const sources = resolveProvenanceSources(provenance?.sourceRefs, sourceOrderRefIds);
  const detailText = provenance?.pageOrSection ?? sources[0]?.title;

  const summaryParts = [
    prefixLabel,
    originLabel,
    statusLabel,
    confidenceText,
    detailText,
  ].filter((part): part is string => Boolean(part));

  if (summaryParts.length === 0 && sources.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      {summaryParts.length > 0 && (
        <p
          className={
            compact
              ? 'text-[11px] leading-relaxed text-[#AAA5B8]'
              : 'text-[11px] leading-relaxed text-[#AAA5B8]'
          }
        >
          {summaryParts.join(' · ')}
        </p>
      )}
      {sources.length > 0 && (
        <details className="group mt-1">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded py-0.5 text-[11px] font-medium text-[#D2B982] hover:text-[#F5F1F5] focus-visible:outline-2 focus-visible:outline-[#D2B982]">
            <span>
              {t.encyclopedia.sourcesCountLabel} ({sources.length})
            </span>
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-1.5 space-y-1 rounded-lg border border-[#77718D]/20 bg-[#171923]/65 px-2.5 py-2 text-[11px] leading-relaxed text-[#C9C5D0]">
            {sources.map((src) => (
              <li key={src.id}>
                • {src.author ? `${src.author} — ` : ''}
                <span className="text-[#F5F1F5]">{src.title}</span>
                {src.year ? ` (${src.year})` : ''}
                {src.publisher ? ` · ${src.publisher}` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
};
