<script lang="ts">
import { onMount, tick } from 'svelte';
import { type Locale, UI_TEXT } from '../i18n/ui';
import {
  createPreviewFontLoader,
  type PreviewFontStatus,
} from '../lib/preview-font-loader';
import {
  getRandomThai,
  loadStoredPreview,
  PREVIEW_THAI,
  type PreviewPresetSelection,
  saveStoredPreview,
} from '../lib/preview-texts';
import DirectoryToolbar from './directory/DirectoryToolbar.svelte';
import FontCard from './directory/FontCard.svelte';
import {
  CATEGORY_OPTIONS,
  type DirectoryFontItem,
  isNewFont,
  type LoopStyle,
  loadStoredDirectoryPrefs,
  type SortMode,
  saveStoredDirectoryPrefs,
  sortDirectoryFonts,
  TYPE_OPTIONS,
  type ViewMode,
} from './directory/types';

interface Props {
  fonts: DirectoryFontItem[];
  locale?: Locale;
}

let { fonts, locale = 'th' }: Props = $props();
const t = $derived(UI_TEXT[locale].directory);

const DEFAULT_PREVIEW_TEXT = PREVIEW_THAI[0];
const MAX_PREVIEW_LENGTH = 100;
const validCategorySet = new Set<string>(CATEGORY_OPTIONS);
const validTypeSet = new Set<string>(TYPE_OPTIONS.map((opt) => opt.value));

let searchQuery = $state('');
let selectedPreset = $state<PreviewPresetSelection>('thai');
let previewText = $state('');
let customText = $state('');
let fontSize = $state(32);
let selectedCategories = $state<string[]>([]);
let selectedTypes = $state<string[]>([]);
let selectedLoop = $state<LoopStyle>('all');
let variableOnly = $state(false);
let onlyNew = $state(false);
let sortMode = $state<SortMode>('popular');
let viewMode = $state<ViewMode>('grid');
let initializedFromUrl = $state(false);
let initializedStorage = $state(false);
let initialUnmodifiedState: {
  preset: PreviewPresetSelection;
  text: string;
} | null = null;
let urlSortOverride = $state<SortMode | null>(null);
let urlViewOverride = $state<ViewMode | null>(null);

let fontStatuses = $state<Record<string, PreviewFontStatus>>({});
const fontLoader = createPreviewFontLoader((namespace, status) => {
  fontStatuses[namespace] = status;
});
const observeCard = fontLoader.observeCard;

const filteredFonts = $derived.by(() => {
  const q = searchQuery.trim().toLowerCase();

  const list = fonts.filter((f) => {
    if (
      selectedCategories.length > 0 &&
      !selectedCategories.some((c) =>
        f.category.includes(c as (typeof f.category)[number]),
      )
    )
      return false;
    if (selectedTypes.length > 0 && !selectedTypes.includes(f.type))
      return false;
    if (selectedLoop !== 'all' && f.loop !== selectedLoop) return false;
    if (variableOnly && !f.isVariable) return false;
    if (onlyNew && !isNewFont(f)) return false;
    if (q) {
      const match =
        f.title.toLowerCase().includes(q) ||
        f.titleThai.toLowerCase().includes(q) ||
        f.author.toLowerCase().includes(q) ||
        f.namespace.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return sortDirectoryFonts(list, sortMode);
});

const activeFilterCount = $derived(
  selectedCategories.length +
    selectedTypes.length +
    (selectedLoop !== 'all' ? 1 : 0) +
    (variableOnly ? 1 : 0) +
    (onlyNew ? 1 : 0),
);

const hasActiveFilters = $derived(
  searchQuery.trim() !== '' || activeFilterCount > 0,
);

const hasNewFonts = $derived(fonts.some(isNewFont));

const effectivePreviewText = $derived(
  !initializedStorage ? '' : previewText.trim() || DEFAULT_PREVIEW_TEXT,
);

function resetFilters() {
  searchQuery = '';
  selectedCategories = [];
  selectedTypes = [];
  selectedLoop = 'all';
  variableOnly = false;
  onlyNew = false;
}

// Sync URL query params whenever search/filter changes (preserve explicit ?sort/?view until user changes them)
$effect(() => {
  if (!initializedFromUrl) return;

  const params = new URLSearchParams();
  const q = searchQuery.trim();
  if (q) params.set('q', q);
  if (selectedCategories.length > 0)
    params.set('category', selectedCategories.join(','));
  if (selectedTypes.length > 0) params.set('type', selectedTypes.join(','));
  if (selectedLoop !== 'all') params.set('loop', selectedLoop);
  if (variableOnly) params.set('variable', '1');
  if (onlyNew) params.set('new', '1');
  if (urlSortOverride !== null) params.set('sort', urlSortOverride);
  if (urlViewOverride !== null) params.set('view', urlViewOverride);

  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextUrl !== currentUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
});

// Sync preview preset & text to localStorage after user changes them
$effect(() => {
  if (!initializedStorage) return;
  const preset = selectedPreset;
  const text = previewText;
  const savedCustom = customText;
  if (
    initialUnmodifiedState !== null &&
    preset === initialUnmodifiedState.preset &&
    text === initialUnmodifiedState.text
  ) {
    return;
  }
  initialUnmodifiedState = null;
  saveStoredPreview({ preset, text, customText: savedCustom });
});

// Sync sortMode & viewMode to localStorage (without overwriting when overridden by URL)
$effect(() => {
  if (!initializedFromUrl) return;
  const sort = sortMode;
  if (urlSortOverride !== null) {
    if (sort === urlSortOverride) return;
    urlSortOverride = null;
  }
  saveStoredDirectoryPrefs({ sortMode: sort });
});

$effect(() => {
  if (!initializedFromUrl) return;
  const view = viewMode;
  if (urlViewOverride !== null) {
    if (view === urlViewOverride) return;
    urlViewOverride = null;
  }
  saveStoredDirectoryPrefs({ viewMode: view });
});

onMount(() => {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q) searchQuery = q;

  const categoryParam = params.get('category');
  if (categoryParam) {
    const parsedCategories = Array.from(
      new Set(
        categoryParam
          .split(',')
          .map((s) => s.trim())
          .filter((s) => validCategorySet.has(s)),
      ),
    );
    if (parsedCategories.length > 0) {
      selectedCategories = parsedCategories;
    }
  }

  const typeParam = params.get('type');
  if (typeParam) {
    const parsedTypes = Array.from(
      new Set(
        typeParam
          .split(',')
          .map((s) => s.trim())
          .filter((s) => validTypeSet.has(s)),
      ),
    );
    if (parsedTypes.length > 0) {
      selectedTypes = parsedTypes;
    }
  }

  const loopParam = params.get('loop');
  if (loopParam === 'looped' || loopParam === 'loopless') {
    selectedLoop = loopParam;
  }

  const variableParam = params.get('variable');
  if (variableParam === '1' || variableParam === 'true') {
    variableOnly = true;
  }

  const newParam = params.get('new');
  if ((newParam === '1' || newParam === 'true') && hasNewFonts) {
    onlyNew = true;
  }

  const storedPrefs = loadStoredDirectoryPrefs();

  const sortParam = params.get('sort');
  if (sortParam === 'az' || sortParam === 'popular') {
    sortMode = sortParam;
    urlSortOverride = sortParam;
  } else if (storedPrefs.sortMode) {
    sortMode = storedPrefs.sortMode;
  }

  const viewParam = params.get('view');
  if (viewParam === 'list' || viewParam === 'grid') {
    viewMode = viewParam;
    urlViewOverride = viewParam;
  } else if (storedPrefs.viewMode) {
    viewMode = storedPrefs.viewMode;
  }

  initializedFromUrl = true;

  const stored = loadStoredPreview();
  if (stored) {
    selectedPreset = stored.preset;
    previewText = stored.text;
    customText =
      stored.customText ?? (stored.preset === 'custom' ? stored.text : '');
  } else {
    const initialText = getRandomThai();
    initialUnmodifiedState = { preset: 'thai', text: initialText };
    previewText = initialText;
  }
  initializedStorage = true;
  // Preload first 6 visible fonts immediately for instant above-the-fold rendering
  filteredFonts.slice(0, 6).forEach(fontLoader.load);

  void tick().then(() => {
    delete document.documentElement.dataset.directoryPending;
  });

  const handleFilterNew = () => {
    resetFilters();
    if (hasNewFonts) {
      onlyNew = true;
    }
  };
  window.addEventListener('twf:filter-new', handleFilterNew);

  return () => {
    fontLoader.destroy();
    window.removeEventListener('twf:filter-new', handleFilterNew);
  };
});
</script>

<div>
  <DirectoryToolbar
    {locale}
    bind:searchQuery
    bind:selectedPreset
    bind:previewText
    bind:customText
    bind:fontSize
    bind:selectedCategories
    bind:selectedTypes
    bind:selectedLoop
    bind:variableOnly
    bind:onlyNew
    bind:sortMode
    bind:viewMode
    totalCount={fonts.length}
    filteredCount={filteredFonts.length}
    maxPreviewLength={MAX_PREVIEW_LENGTH}
    {activeFilterCount}
    {hasActiveFilters}
    onResetFilters={resetFilters}
  />

  <!-- Font Cards Container (max-w-7xl) -->
  <div data-directory-list class="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
    {#if filteredFonts.length === 0}
      <div
        class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong py-16 text-center"
      >
        <p class="text-base font-medium text-ink">{t.noResultsTitle}</p>
        <p class="mt-1 text-sm text-ink-muted">{t.noResultsSubtitle}</p>
        <button
          type="button"
          onclick={resetFilters}
          class="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover"
        >
          {t.showAllFonts}
        </button>
      </div>
    {:else if viewMode === 'grid'}
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {#each filteredFonts as font (font.slug)}
          <FontCard
            {locale}
            {font}
            viewMode="grid"
            previewText={effectivePreviewText}
            {fontSize}
            fontStatus={fontStatuses[font.namespace] ?? 'loading'}
            {observeCard}
          />
        {/each}
      </div>
    {:else}
      <div class="flex flex-col gap-3">
        {#each filteredFonts as font (font.slug)}
          <FontCard
            {locale}
            {font}
            viewMode="list"
            previewText={effectivePreviewText}
            {fontSize}
            fontStatus={fontStatuses[font.namespace] ?? 'loading'}
            {observeCard}
          />
        {/each}
      </div>
    {/if}
  </div>
</div>
