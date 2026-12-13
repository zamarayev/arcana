import type {
  AdditionalTraditionId,
  CardIdV4,
  Interpretation,
  TranslationStatus,
} from '../../domain/types/knowledge';
import { createAsyncCache } from './asyncCache';
import { loadCardsV4ById } from './cardsV4';
import { makeLocalizedV4 } from './localization';
import { TRADITIONS_BY_ID } from './traditionsAndDecks';

export interface SupplementLocalizedText {
  ru: string;
  uk: string;
  en: string;
}

export interface SupplementRecordV41 {
  id: string;
  cardId: CardIdV4;
  traditionId: AdditionalTraditionId | 'rws';
  orientation: 'upright' | 'reversed' | 'not_applicable';
  content: {
    meaning: SupplementLocalizedText;
    light?: SupplementLocalizedText;
    shadow?: SupplementLocalizedText;
    advice?: SupplementLocalizedText;
    contexts?: Partial<Record<'general' | 'love' | 'career' | 'finance' | 'self_discovery', SupplementLocalizedText>>;
  };
  provenance: {
    sourceRefs: string[];
    origin:
      | 'primary_source'
      | 'secondary_source'
      | 'traditional_attribution'
      | 'editorial_interpretation'
      | 'academic_research'
      | 'unverified_hypothesis';
    confidence: 'high' | 'medium' | 'low' | 'unverified';
    pageOrSection?: string;
  };
  editorialStatus: 'draft' | 'review' | 'approved' | 'rejected';
  notes?: string[];
}

export interface SupplementPackageV41 {
  packageId: string;
  version: string;
  status: string;
  generatedAt?: string;
  totalRecords?: number;
  countsByTraditionOrientation?: Record<string, number>;
  records: SupplementRecordV41[];
  note: string;
}

export interface LoadedSupplementV41 {
  meta: {
    packageId: string;
    version: string;
    status: string;
    totalRecords: number;
    countsByTraditionOrientation: Record<string, number>;
  };
  records: SupplementRecordV41[];
}

const CLAIM_REFS_BY_TRADITION: Record<Exclude<SupplementRecordV41['traditionId'], never>, string[]> = {
  rws: ['claim-rws-symbolism'],
  golden_dawn: ['claim-gd-book-t-supplement', 'claim-gd-correspondences'],
  thoth: ['claim-thoth-tzaddi-swap'],
  marseille: ['claim-marseille-pip'],
  etteilla: ['claim-etteilla-lineage'],
  french_occult: ['claim-french-occult-lineage'],
  jungian_lens: ['claim-jungian-lens-disclaimer'],
};

const supplementCache = createAsyncCache<LoadedSupplementV41>(async () => {
  const mod = await import('../../../public/assets/aistudio/card_interpretation_supplement_3baf6760.json');
  const typedSupplement = (mod.default ?? mod) as unknown as SupplementPackageV41;
  return {
    meta: {
      packageId: typedSupplement.packageId,
      version: typedSupplement.version,
      status: typedSupplement.status,
      totalRecords: typedSupplement.records.length,
      countsByTraditionOrientation: typedSupplement.countsByTraditionOrientation ?? {},
    },
    records: typedSupplement.records,
  };
});

export function loadSupplementV41(): Promise<LoadedSupplementV41> {
  return supplementCache.load();
}

function toTranslationStatus(editorialStatus: SupplementRecordV41['editorialStatus']): TranslationStatus {
  if (editorialStatus === 'approved') return 'approved';
  if (editorialStatus === 'review') return 'review';
  return 'draft';
}

export async function buildSupplementInterpretations(
  existingKeys: Set<string>
): Promise<Interpretation[]> {
  const [{ records }, cardsById] = await Promise.all([
    loadSupplementV41(),
    loadCardsV4ById(),
  ]);
  const result: Interpretation[] = [];

  for (const record of records) {
    if (record.editorialStatus === 'rejected') continue;
    if (record.orientation === 'not_applicable') continue;

    const card = cardsById[record.cardId];
    const tradition = TRADITIONS_BY_ID[record.traditionId];
    if (!card || !tradition) continue;

    // Never add reversed records to traditions where supportsReversed=false
    if (record.orientation === 'reversed' && !tradition.supportsReversed) {
      continue;
    }

    const compositeKey = `${record.cardId}::${record.traditionId}::${record.orientation}`;
    // Preserve v4.0 curated overrides without overwriting
    if (existingKeys.has(compositeKey)) {
      continue;
    }
    existingKeys.add(compositeKey);

    const status = toTranslationStatus(record.editorialStatus);
    const statuses = { ru: status, uk: status, en: status };

    const meaningLoc = makeLocalizedV4(record.content.meaning, { statuses });
    const lightLoc = makeLocalizedV4(record.content.light ?? record.content.meaning, { statuses });
    const shadowLoc = makeLocalizedV4(record.content.shadow ?? record.content.meaning, { statuses });
    const adviceLoc = makeLocalizedV4(record.content.advice ?? record.content.meaning, { statuses });

    const tradRu = tradition.name.translations.ru?.text ?? tradition.id;
    const tradUk = tradition.name.translations.uk?.text ?? tradition.id;
    const tradEn = tradition.name.translations.en?.text ?? tradition.id;
    const cardRu = card.name.translations.ru?.text ?? card.slug;
    const cardUk = card.name.translations.uk?.text ?? card.slug;
    const cardEn = card.name.translations.en?.text ?? card.slug;

    const noteLine = record.notes?.[0] ?? record.provenance.pageOrSection ?? '';
    const isJungian = record.traditionId === 'jungian_lens';

    const limitationsLoc = isJungian
      ? makeLocalizedV4(
          {
            ru: 'Современная рефлексивная юнгианская оптика для самопознания; не является исторической традицией Таро, авторским текстом К. Г. Юнга или клинической диагностикой.',
            uk: 'Сучасна рефлексивна юнгіанська оптика для самопізнання; не є історичною традицією Таро, авторським текстом К. Г. Юнга або клінічним тестом.',
            en: 'Modern reflective Jungian framework for self-observation; neither a historical tarot tradition authored by Jung nor a clinical diagnostic tool.',
          },
          { statuses }
        )
      : makeLocalizedV4(
          {
            ru: `Трактовка приведена строго по источникам традиции «${tradRu}» (${noteLine || 'без смешения с другими школами'}). Отдельные бытовые сферы не добавляются искусственно.`,
            uk: `Тлумачення наведене суворо за джерелами традиції «${tradUk}» (${noteLine || 'без змішування з іншими школами'}). Окремі побутові сфери не додаються штучно.`,
            en: `Source-grounded ${tradEn} reading (${noteLine || 'isolated from other traditions'}); separate sphere essays are not artificially generated.`,
          },
          { statuses }
        );

    const contexts: Interpretation['contexts'] = {};
    if (record.content.contexts) {
      for (const [ctxKey, ctxVal] of Object.entries(record.content.contexts)) {
        if (ctxVal) {
          contexts[ctxKey as keyof Interpretation['contexts']] = makeLocalizedV4(ctxVal, { statuses });
        }
      }
    }

    result.push({
      id: record.id,
      cardId: record.cardId,
      traditionId: record.traditionId,
      orientation: record.orientation,
      meaning: meaningLoc,
      light: lightLoc,
      shadow: shadowLoc,
      motivation: lightLoc,
      fears: shadowLoc,
      needs: adviceLoc,
      resources: lightLoc,
      limitations: limitationsLoc,
      behavior: meaningLoc,
      advice: adviceLoc,
      warning: shadowLoc,
      reflectionQuestions: [
        makeLocalizedV4(
          {
            ru: `Что в оптике «${tradRu}» раскрывает для вас карта «${cardRu}»${record.orientation === 'reversed' ? ' (перевёрнутое положение)' : ''}?`,
            uk: `Що в оптиці «${tradUk}» розкриває для вас карта «${cardUk}»${record.orientation === 'reversed' ? ' (перевернуте положення)' : ''}?`,
            en: `What does ${cardEn}${record.orientation === 'reversed' ? ' (reversed)' : ''} highlight within ${tradEn}?`,
          },
          { statuses }
        ),
      ],
      possibleActions: [adviceLoc],
      contexts,
      claimRefs: CLAIM_REFS_BY_TRADITION[record.traditionId],
      provenance: {
        sourceRefs: [...record.provenance.sourceRefs],
        origin: record.provenance.origin,
        confidence: record.provenance.confidence,
        editorialStatus: record.editorialStatus,
        ...(record.provenance.pageOrSection
          ? { pageOrSection: record.provenance.pageOrSection }
          : {}),
      },
      editorialStatus: record.editorialStatus,
    });
  }

  return result;
}
