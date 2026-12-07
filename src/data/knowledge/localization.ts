import type {
  Bcp47Locale,
  LocalizedTextV4,
  TranslationEntry,
  TranslationStatus,
} from '../../domain/types/knowledge';
import type { LocalizedText } from '../../domain/types';

export function makeLocalizedV4(
  texts: { ru: string; uk?: string; en?: string },
  options?: {
    originalLocale?: Bcp47Locale;
    statuses?: Partial<Record<Bcp47Locale, TranslationStatus>>;
  }
): LocalizedTextV4 {
  const originalLocale = options?.originalLocale ?? 'ru';
  const originalText = texts[originalLocale] ?? texts.ru;
  const translations: Partial<Record<Bcp47Locale, TranslationEntry>> = {
    ru: {
      text: texts.ru,
      status: options?.statuses?.ru ?? 'approved',
    },
  };

  if (texts.uk && texts.uk.trim().length > 0) {
    translations.uk = {
      text: texts.uk,
      status: options?.statuses?.uk ?? 'approved',
    };
  }

  if (texts.en && texts.en.trim().length > 0) {
    translations.en = {
      text: texts.en,
      status: options?.statuses?.en ?? 'draft',
    };
  }

  return {
    originalLocale,
    originalText,
    translations,
  };
}

export function resolveLocalizedV4(
  value: LocalizedTextV4 | undefined,
  locale: Bcp47Locale
): {
  text: string;
  localeUsed: Bcp47Locale;
  status: TranslationStatus;
  isFallback: boolean;
} {
  if (!value) {
    return { text: '', localeUsed: locale, status: 'draft', isFallback: true };
  }

  const exact = value.translations[locale];
  if (exact && exact.text.trim().length > 0) {
    return {
      text: exact.text,
      localeUsed: locale,
      status: exact.status,
      isFallback: false,
    };
  }

  const fallbackOrder: Bcp47Locale[] =
    locale === 'en' ? ['ru', 'uk'] : locale === 'uk' ? ['ru', 'en'] : ['uk', 'en'];

  for (const fallbackLocale of fallbackOrder) {
    const candidate = value.translations[fallbackLocale];
    if (candidate && candidate.text.trim().length > 0) {
      return {
        text: candidate.text,
        localeUsed: fallbackLocale,
        status: candidate.status,
        isFallback: true,
      };
    }
  }

  return {
    text: value.originalText,
    localeUsed: value.originalLocale,
    status: 'draft',
    isFallback: value.originalLocale !== locale,
  };
}

export function toSimpleLocalizedText(value: LocalizedTextV4): LocalizedText {
  return {
    ru: value.translations.ru?.text ?? value.originalText,
    uk: value.translations.uk?.text ?? value.translations.ru?.text ?? value.originalText,
    en: value.translations.en?.text,
  };
}
