import type { CollectionEntry } from 'astro:content';
import type { DirectoryFontItem } from '../components/directory/types';
import { getLocalizedAuthor, getLocalizedBadgeText } from '../i18n/metadata';
import type { Locale } from '../i18n/ui';
import { getFontPopularityScore, getPreviewWoff2Urls } from './fonts';

export const RELATED_FONTS_LIMIT = 3;

const WEIGHT_TYPE = 4;
const WEIGHT_LOOP = 3.5;
const WEIGHT_CATEGORY = 2.5;

export function toDirectoryFontItem(
  entry: CollectionEntry<'fonts'>,
  locale: Locale,
): DirectoryFontItem {
  const f = entry.data.font;
  const badge = entry.data.badge;
  return {
    slug: entry.id,
    title: f.title,
    titleThai: f.titleThai,
    namespace: f.namespace,
    type: f.type,
    loop: f.loop,
    category: f.category,
    author: getLocalizedAuthor(f.author, locale),
    weightsCount: f.weight.weight.length,
    defaultWeight: f.weight.default ?? 400,
    isVariable: Boolean(f.variable),
    external: Boolean(f.external),
    previewUrls: getPreviewWoff2Urls(f.namespace, f.external, f.previewUrl),
    popularityScore: getFontPopularityScore(f.namespace),
    badge: badge
      ? {
          text: getLocalizedBadgeText(badge.text, locale),
          key: badge.text === 'ใหม่' ? 'new' : undefined,
          variant: badge.variant,
        }
      : undefined,
  };
}

/**
 * Computes similarity between two fonts on a 0–10 scale:
 * - type match (sans-serif / serif / cursive / monospace): 4.0
 * - Thai script loop match (looped / loopless): 3.5
 * - category Jaccard similarity: 2.5 * (|A ∩ B| / |A ∪ B|)
 */
export function computeFontSimilarity(
  source: CollectionEntry<'fonts'>['data']['font'],
  candidate: CollectionEntry<'fonts'>['data']['font'],
): number {
  let score = 0;
  if (source.type === candidate.type) score += WEIGHT_TYPE;
  if (source.loop === candidate.loop) score += WEIGHT_LOOP;

  const sourceCats = new Set(source.category);
  const candidateCats = new Set(candidate.category);
  let intersection = 0;
  for (const cat of sourceCats) {
    if (candidateCats.has(cat)) intersection += 1;
  }
  const union = sourceCats.size + candidateCats.size - intersection;
  if (union > 0) {
    score += WEIGHT_CATEGORY * (intersection / union);
  }

  return score;
}

/** FNV-1a 32-bit hash for deterministic, build-stable tie-breaking. */
function hashPair(sourceSlug: string, candidateSlug: string): number {
  const input = `${sourceSlug}:${candidateSlug}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function sortBySimilarity(
  source: CollectionEntry<'fonts'>,
  entries: CollectionEntry<'fonts'>[],
): CollectionEntry<'fonts'>[] {
  return [...entries].sort((a, b) => {
    const scoreDiff =
      computeFontSimilarity(source.data.font, b.data.font) -
      computeFontSimilarity(source.data.font, a.data.font);
    if (scoreDiff !== 0) return scoreDiff;

    const hashDiff = hashPair(source.id, a.id) - hashPair(source.id, b.id);
    if (hashDiff !== 0) return hashDiff;

    return a.data.font.title.localeCompare(b.data.font.title);
  });
}

function parseAuthors(author: string): string[] {
  return author
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

export interface AuthorFontsSection {
  authorName: string;
  fonts: DirectoryFontItem[];
  total: number;
}

export interface RelatedFontsResult {
  sameAuthorSections: AuthorFontsSection[];
  similar: DirectoryFontItem[];
}

export function getRelatedFonts(
  current: CollectionEntry<'fonts'>,
  allEntries: CollectionEntry<'fonts'>[],
  locale: Locale,
  limit = RELATED_FONTS_LIMIT,
): RelatedFontsResult {
  const sourceFont = current.data.font;
  const sourceAuthors = parseAuthors(sourceFont.author);
  const others = allEntries.filter((entry) => entry.id !== current.id);

  const shownIds = new Set<string>();
  const sameAuthorSections: AuthorFontsSection[] = [];

  for (const rawAuthor of sourceAuthors) {
    const matchingEntries = others.filter((entry) =>
      parseAuthors(entry.data.font.author).includes(rawAuthor),
    );
    if (matchingEntries.length === 0) continue;

    const picked = sortBySimilarity(current, matchingEntries).slice(0, limit);
    for (const entry of picked) {
      shownIds.add(entry.id);
    }

    sameAuthorSections.push({
      authorName: getLocalizedAuthor(rawAuthor, locale),
      fonts: picked.map((entry) => toDirectoryFontItem(entry, locale)),
      total: matchingEntries.length + 1,
    });
  }

  const similarCandidates = others.filter((entry) => !shownIds.has(entry.id));
  const similarPicked = sortBySimilarity(current, similarCandidates).slice(
    0,
    limit,
  );

  return {
    sameAuthorSections,
    similar: similarPicked.map((entry) => toDirectoryFontItem(entry, locale)),
  };
}
