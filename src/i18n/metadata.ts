import type { Locale } from './ui';

export const AUTHOR_EN_MAP: Record<string, string> = {
  'คัดสรร ดีมาก': 'Cadson Demak',
  'Parin Rungpattarathakun, คัดสรร ดีมาก':
    'Parin Rungpattarathakun, Cadson Demak',
  พรรคอนาคตใหม่: 'Future Forward Party',
  ฟอนต์อยู่นี่: 'FontUni',
  มหาวิทยาลัยราชภัฏเชียงราย: 'Chiang Rai Rajabhat University',
  ราชวิทยาลัยจุฬาภรณ์: 'Chulabhorn Royal Academy',
};

export const BADGE_EN_MAP: Record<string, string> = {
  ใหม่: 'New',
};

export const DONATE_EN_MAP: Record<string, string> = {
  บริจาค: 'Donate',
  สนับสนุน: 'Support',
};

export function getLocalizedAuthor(author: string, locale: Locale): string {
  if (locale === 'th') return author;
  return AUTHOR_EN_MAP[author] ?? author;
}

export function getLocalizedBadgeText(text: string, locale: Locale): string {
  if (locale === 'th') return text;
  return BADGE_EN_MAP[text] ?? text;
}

export function getLocalizedDonateText(text: string, locale: Locale): string {
  if (locale === 'th') return text;
  return DONATE_EN_MAP[text] ?? text;
}

export function getLocalizedLicenseText(
  license: { text: string; textEn?: string; url: string },
  locale: Locale,
): string {
  if (locale === 'en' && license.textEn) return license.textEn;
  return license.text;
}
