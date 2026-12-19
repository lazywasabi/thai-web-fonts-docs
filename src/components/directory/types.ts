export interface FontBadge {
  text: string;
  variant?: 'accent' | 'success' | 'warning' | 'danger' | 'neutral';
}

export type FontCategory = 'body' | 'heading' | 'display' | 'handwriting';

export interface DirectoryFontItem {
  slug: string;
  title: string;
  titleThai: string;
  namespace: string;
  type: 'sans-serif' | 'serif' | 'monospace' | 'cursive';
  loop: 'looped' | 'loopless';
  category: FontCategory[];
  author: string;
  weightsCount: number;
  defaultWeight: number;
  isVariable: boolean;
  external: boolean;
  previewUrls: string[];
  popularityScore: number;
  badge?: FontBadge;
}

export type LoopStyle = 'all' | 'looped' | 'loopless';
export type SortMode = 'popular' | 'az';
export type ViewMode = 'grid' | 'list';

export const BADGE_VARIANT_CLASSES: Record<
  NonNullable<FontBadge['variant']>,
  string
> = {
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
  neutral: 'bg-surface-muted text-ink-muted',
};

export const CATEGORY_OPTIONS: { value: FontCategory; label: string }[] = [
  { value: 'body', label: 'เนื้อหา' },
  { value: 'heading', label: 'หัวเรื่อง' },
  { value: 'display', label: 'ดิสเพลย์' },
  { value: 'handwriting', label: 'ลายมือ' },
];

export const TYPE_OPTIONS = [
  { value: 'sans-serif', label: 'Sans-serif' },
  { value: 'serif', label: 'Serif' },
  { value: 'monospace', label: 'Monospace' },
  { value: 'cursive', label: 'Cursive' },
] as const;

export const LOOP_OPTIONS: { value: LoopStyle; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'looped', label: 'มีหัว' },
  { value: 'loopless', label: 'ไม่มีหัว' },
];

export function isNewFont(font: Pick<DirectoryFontItem, 'badge'>): boolean {
  return font.badge?.text === 'ใหม่';
}

export function sortDirectoryFonts(
  list: DirectoryFontItem[],
  sortMode: SortMode,
  pinNew: boolean,
): DirectoryFontItem[] {
  return [...list].sort((a, b) => {
    if (pinNew) {
      const aNew = isNewFont(a) ? 1 : 0;
      const bNew = isNewFont(b) ? 1 : 0;
      if (bNew !== aNew) {
        return bNew - aNew;
      }
    }

    if (sortMode === 'az') {
      return a.title.localeCompare(b.title);
    }

    if (b.popularityScore !== a.popularityScore) {
      return b.popularityScore - a.popularityScore;
    }
    return a.title.localeCompare(b.title);
  });
}
