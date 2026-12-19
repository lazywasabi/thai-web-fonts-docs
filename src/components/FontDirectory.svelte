<script lang="ts">
import { onMount } from 'svelte';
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
  type SortMode,
  sortDirectoryFonts,
  TYPE_OPTIONS,
  type ViewMode,
} from './directory/types';

interface Props {
  fonts: DirectoryFontItem[];
}

let { fonts }: Props = $props();

const DEFAULT_PREVIEW_TEXT = PREVIEW_THAI[0];
const MAX_PREVIEW_LENGTH = 100;
const validCategorySet = new Set<string>(
  CATEGORY_OPTIONS.map((opt) => opt.value),
);
const validTypeSet = new Set<string>(TYPE_OPTIONS.map((opt) => opt.value));

let searchQuery = $state('');
let selectedPreset = $state<PreviewPresetSelection>('thai');
let previewText = $state('');
let fontSize = $state(32);
let selectedCategories = $state<string[]>([]);
let selectedTypes = $state<string[]>([]);
let selectedLoop = $state<LoopStyle>('all');
let variableOnly = $state(false);
let pinNew = $state(false);
let highlightDisplayButton = $state(false);
let sortMode = $state<SortMode>('popular');
let viewMode = $state<ViewMode>('grid');
let initializedFromUrl = $state(false);
let initializedStorage = $state(false);
let untruncatedStoredText: string | null = null;
let initialUnmodifiedState: {
  preset: PreviewPresetSelection;
  text: string;
} | null = null;

const injectedStyles = new Set<string>();
const observedCards = new WeakMap<Element, DirectoryFontItem>();
let cardObserver: IntersectionObserver | null = null;
let fontLoadTicks = $state<Record<string, number>>({});

function loadFontFace(item: DirectoryFontItem) {
  if (injectedStyles.has(item.namespace) || item.previewUrls.length === 0)
    return;
  injectedStyles.add(item.namespace);

  const style = document.createElement('style');
  const weightDecl = item.isVariable
    ? '100 900'
    : String(item.defaultWeight || 400);
  // CSS searches @font-face rules in reverse order, so reverse the list
  // to try previewUrls[0] first and fall back to subsequent URLs.
  style.textContent = [...item.previewUrls]
    .reverse()
    .map(
      (url) => `@font-face {
  font-family: 'TWF-Preview-${item.namespace}';
  src: url('${url}') format('woff2');
  font-style: normal;
  font-weight: ${weightDecl};
  font-display: swap;
}`,
    )
    .join('\n');
  document.head.appendChild(style);
}

function getCardObserver(): IntersectionObserver {
  if (!cardObserver) {
    cardObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const item = observedCards.get(entry.target);
          if (item) {
            loadFontFace(item);
            observedCards.delete(entry.target);
          }
          cardObserver?.unobserve(entry.target);
        }
      },
      { rootMargin: '200px 0px' },
    );
  }
  return cardObserver;
}

function observeCard(node: HTMLElement, item: DirectoryFontItem) {
  if (injectedStyles.has(item.namespace)) {
    return { destroy() {} };
  }
  observedCards.set(node, item);
  getCardObserver().observe(node);
  return {
    destroy() {
      observedCards.delete(node);
      cardObserver?.unobserve(node);
    },
  };
}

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

  return sortDirectoryFonts(list, sortMode, pinNew);
});

const activeFilterCount = $derived(
  selectedCategories.length +
    selectedTypes.length +
    (selectedLoop !== 'all' ? 1 : 0) +
    (variableOnly ? 1 : 0),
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
}

// Sync URL query params whenever search/filter/view changes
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
  if (pinNew) params.set('pinNew', '1');
  if (sortMode !== 'popular') params.set('sort', sortMode);
  if (viewMode !== 'grid') params.set('view', viewMode);

  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextUrl !== currentUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
});

// Sync preview preset & text to sessionStorage after user changes them
$effect(() => {
  if (!initializedStorage) return;
  const preset = selectedPreset;
  const text = previewText;
  if (
    initialUnmodifiedState !== null &&
    preset === initialUnmodifiedState.preset &&
    text === initialUnmodifiedState.text
  ) {
    return;
  }
  initialUnmodifiedState = null;
  if (
    untruncatedStoredText !== null &&
    text === untruncatedStoredText.slice(0, MAX_PREVIEW_LENGTH)
  ) {
    return;
  }
  untruncatedStoredText = null;
  saveStoredPreview({ preset, text });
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

  const pinNewParam = params.get('pinNew');
  if (pinNewParam === '1' || pinNewParam === 'true') {
    pinNew = true;
  }

  const sortParam = params.get('sort');
  if (sortParam === 'az' || sortParam === 'popular') {
    sortMode = sortParam;
  }

  const viewParam = params.get('view');
  if (viewParam === 'list' || viewParam === 'grid') {
    viewMode = viewParam;
  }

  initializedFromUrl = true;

  const stored = loadStoredPreview();
  if (stored) {
    selectedPreset = stored.preset;
    if (stored.text.length > MAX_PREVIEW_LENGTH) {
      untruncatedStoredText = stored.text;
      previewText = stored.text.slice(0, MAX_PREVIEW_LENGTH);
    } else {
      previewText = stored.text;
    }
  } else {
    const initialText = getRandomThai().slice(0, MAX_PREVIEW_LENGTH);
    initialUnmodifiedState = { preset: 'thai', text: initialText };
    previewText = initialText;
  }
  initializedStorage = true;
  // Preload first 6 visible fonts immediately for instant above-the-fold rendering
  filteredFonts.slice(0, 6).forEach(loadFontFace);

  const handleFontLoad = (event: FontFaceSetLoadEvent) => {
    const next = { ...fontLoadTicks };
    let changed = false;
    for (const face of event.fontfaces) {
      const family = face.family.replace(/^['"]|['"]$/g, '');
      if (family.startsWith('TWF-Preview-')) {
        const ns = family.slice('TWF-Preview-'.length);
        next[ns] = (next[ns] ?? 0) + 1;
        changed = true;
      }
    }
    if (changed) {
      fontLoadTicks = next;
    }
  };

  let highlightTimer: number | undefined;
  const handlePinNew = () => {
    pinNew = true;
    highlightDisplayButton = true;
    if (highlightTimer !== undefined) {
      window.clearTimeout(highlightTimer);
    }
    highlightTimer = window.setTimeout(() => {
      highlightDisplayButton = false;
      highlightTimer = undefined;
    }, 800);
  };
  window.addEventListener('twf:pin-new', handlePinNew);

  document.fonts?.addEventListener('loadingdone', handleFontLoad);
  return () => {
    cardObserver?.disconnect();
    cardObserver = null;
    document.fonts?.removeEventListener('loadingdone', handleFontLoad);
    window.removeEventListener('twf:pin-new', handlePinNew);
    if (highlightTimer !== undefined) {
      window.clearTimeout(highlightTimer);
    }
  };
});
</script>

<div>
  <DirectoryToolbar
    bind:searchQuery
    bind:selectedPreset
    bind:previewText
    bind:fontSize
    bind:selectedCategories
    bind:selectedTypes
    bind:selectedLoop
    bind:variableOnly
    bind:pinNew
    bind:sortMode
    bind:viewMode
    totalCount={fonts.length}
    filteredCount={filteredFonts.length}
    maxPreviewLength={MAX_PREVIEW_LENGTH}
    {activeFilterCount}
    {hasActiveFilters}
    {hasNewFonts}
    {highlightDisplayButton}
    onResetFilters={resetFilters}
  />

  <!-- Font Cards Container (max-w-7xl) -->
  <div class="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
    {#if filteredFonts.length === 0}
      <div
        class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong py-16 text-center"
      >
        <p class="text-base font-medium text-ink">ไม่พบฟอนต์ที่ตรงกับเงื่อนไข</p>
        <p class="mt-1 text-sm text-ink-muted">ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</p>
        <button
          type="button"
          onclick={resetFilters}
          class="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover"
        >
          แสดงฟอนต์ทั้งหมด
        </button>
      </div>
    {:else if viewMode === 'grid'}
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {#each filteredFonts as font (font.slug)}
          <FontCard
            {font}
            viewMode="grid"
            previewText={effectivePreviewText}
            {fontSize}
            fontLoadTick={fontLoadTicks[font.namespace] ?? 0}
            {observeCard}
          />
        {/each}
      </div>
    {:else}
      <div class="flex flex-col gap-3">
        {#each filteredFonts as font (font.slug)}
          <FontCard
            {font}
            viewMode="list"
            previewText={effectivePreviewText}
            {fontSize}
            fontLoadTick={fontLoadTicks[font.namespace] ?? 0}
            {observeCard}
          />
        {/each}
      </div>
    {/if}
  </div>
</div>
