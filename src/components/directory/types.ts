export interface FontBadge {
  text: string;
  variant?: 'accent' | 'success' | 'warning' | 'danger' | 'neutral';
}

export interface DirectoryFontItem {
  slug: string;
  title: string;
  titleThai: string;
  namespace: string;
  type: 'sans-serif' | 'serif' | 'monospace' | 'cursive';
  loop: 'looped' | 'loopless';
  author: string;
  weightsCount: number;
  defaultWeight: number;
  isVariable: boolean;
  external: boolean;
  previewUrl: string;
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
