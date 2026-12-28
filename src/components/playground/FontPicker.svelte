<script lang="ts">
import { Check, ChevronDown, Search, X } from '@lucide/svelte';
import { cubicOut } from 'svelte/easing';
import { fade, fly } from 'svelte/transition';
import {
  getCategoryLabel,
  getLoopLabel,
  type Locale,
  UI_TEXT,
} from '../../i18n/ui';
import { motionDuration } from '../../lib/motion';
import {
  createPreviewFontLoader,
  type PreviewFontLoader,
  type PreviewFontStatus,
} from '../../lib/preview-font-loader';
import SegmentedToggle, { type ToggleOption } from '../SegmentedToggle.svelte';
import type { PlaygroundFontItem } from './types';

interface Props {
  fonts: PlaygroundFontItem[];
  value: string;
  usedNamespaces?: string[];
  onSelect: (namespace: string) => void;
  locale?: Locale;
}

type LoopFilter = 'all' | 'looped' | 'loopless';

const CATEGORY_FILTERS = ['heading', 'body', 'display', 'handwriting'] as const;

let {
  fonts,
  value,
  usedNamespaces = [],
  onSelect,
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].playground);
const td = $derived(UI_TEXT[locale].directory);

let open = $state(false);
let query = $state('');
let loopFilter = $state<LoopFilter>('all');
let categoryFilter = $state('');
let variableOnly = $state(false);
let searchInputEl = $state<HTMLInputElement | null>(null);
let listEl = $state<HTMLDivElement | null>(null);
let previewStatuses = $state<Record<string, PreviewFontStatus>>({});
let previewLoader = $state.raw<PreviewFontLoader | null>(null);

const selectedFont = $derived(
  fonts.find((f) => f.namespace === value) ?? fonts[0],
);

const sortedFonts = $derived(
  [...fonts].sort((a, b) => a.title.localeCompare(b.title)),
);

const usedFonts = $derived.by(() => {
  if (usedNamespaces.length === 0) return [];
  const fontMap = new Map(fonts.map((f) => [f.namespace, f]));
  const seen = new Set<string>();
  const result: PlaygroundFontItem[] = [];
  for (const ns of usedNamespaces) {
    if (seen.has(ns)) continue;
    seen.add(ns);
    const item = fontMap.get(ns);
    if (item) result.push(item);
  }
  return result;
});

const loopOptions = $derived<ToggleOption<LoopFilter>[]>([
  { value: 'all', label: getLoopLabel('all', locale) },
  { value: 'looped', label: getLoopLabel('looped', locale) },
  { value: 'loopless', label: getLoopLabel('loopless', locale) },
]);

const hasActiveFilter = $derived(
  query.trim() !== '' ||
    loopFilter !== 'all' ||
    variableOnly ||
    categoryFilter !== '',
);

const showUsedSection = $derived(!hasActiveFilter && usedFonts.length > 0);

const filteredFonts = $derived.by(() => {
  const q = query.trim().toLowerCase();
  return sortedFonts.filter((f) => {
    if (loopFilter !== 'all' && f.loop !== loopFilter) return false;
    if (variableOnly && !f.variable) return false;
    if (categoryFilter && !f.category.includes(categoryFilter)) return false;
    if (
      q &&
      !f.title.toLowerCase().includes(q) &&
      !f.titleThai.toLowerCase().includes(q) &&
      !f.namespace.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
});

const rowElements = new Map<HTMLElement, PlaygroundFontItem>();
const loadedPreviewNamespaces = new Set<string>();

function toPreviewItem(item: PlaygroundFontItem) {
  return {
    namespace: item.namespace,
    previewUrls: item.previewUrls,
    isVariable: Boolean(item.variable),
    defaultWeight: item.defaultWeight,
  };
}

function observeRow(item: PlaygroundFontItem) {
  return (node: HTMLElement) => {
    rowElements.set(node, item);
    const unobserve = loadedPreviewNamespaces.has(item.namespace)
      ? null
      : (previewLoader?.observeCard(node, toPreviewItem(item)) ?? null);

    return () => {
      rowElements.delete(node);
      unobserve?.destroy();
    };
  };
}

$effect(() => {
  if (!open || !listEl) {
    previewLoader?.destroy();
    previewLoader = null;
    return;
  }

  const loader = createPreviewFontLoader(
    (namespace, status) => {
      if (status === 'loaded') loadedPreviewNamespaces.add(namespace);
      previewStatuses = { ...previewStatuses, [namespace]: status };
    },
    { root: listEl, rootMargin: '80px 0px' },
  );
  previewLoader = loader;

  const cleanups: { destroy: () => void }[] = [];
  for (const [node, item] of rowElements) {
    if (loadedPreviewNamespaces.has(item.namespace)) continue;
    cleanups.push(loader.observeCard(node, toPreviewItem(item)));
  }

  return () => {
    for (const c of cleanups) c.destroy();
    loader.destroy();
    if (previewLoader === loader) previewLoader = null;
  };
});

$effect(() => {
  if (!open || typeof window === 'undefined') return;
  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    }
  };
  window.addEventListener('keydown', onKeydown, true);
  return () => window.removeEventListener('keydown', onKeydown, true);
});

function isFinePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

function openModal() {
  open = true;
  if (isFinePointer()) {
    queueMicrotask(() => {
      searchInputEl?.focus();
    });
  }
}

function closeModal() {
  open = false;
}

function handlePick(namespace: string) {
  onSelect(namespace);
  open = false;
  query = '';
}

function clearAllFilters() {
  query = '';
  loopFilter = 'all';
  variableOnly = false;
  categoryFilter = '';
  if (isFinePointer()) {
    searchInputEl?.focus();
  }
}
</script>

<!-- Trigger button -->
<button
  type="button"
  onclick={openModal}
  aria-haspopup="dialog"
  aria-expanded={open}
  class="flex w-full items-center justify-between gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left transition-all hover:border-line-strong hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:bg-surface-muted/60"
>
  <div class="min-w-0 flex-1">
    <div class="flex items-center gap-1.5">
      <span class="truncate text-sm font-semibold text-ink">
        {selectedFont?.title ?? value}
      </span>
      {#if selectedFont?.variable}
        <span
          class="shrink-0 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] leading-none font-medium text-accent-ink"
        >
          Variable
        </span>
      {/if}
    </div>
    {#if selectedFont?.titleThai}
      <div class="mt-0.5 truncate text-xs text-ink-muted">
        {selectedFont.titleThai}
      </div>
    {/if}
  </div>
  <ChevronDown class="h-4 w-4 shrink-0 text-ink-muted" />
</button>

<!-- Responsive Modal (desktop) / Bottom Sheet (mobile) -->
{#if open}
  <!-- Backdrop -->
  <button
    type="button"
    aria-label={t.closeSheet}
    onclick={closeModal}
    transition:fade|global={{ duration: motionDuration(180), easing: cubicOut }}
    class="fixed inset-0 z-[60] bg-black/45 backdrop-blur-[2px]"
  ></button>

  <!-- Dialog Container -->
  <div
    role="dialog"
    aria-modal="true"
    aria-label={t.chooseFont}
    in:fly|global={{ y: 24, duration: motionDuration(220), opacity: 0, easing: cubicOut }}
    out:fly|global={{ y: 16, duration: motionDuration(160), opacity: 0, easing: cubicOut }}
    class="fixed inset-x-0 bottom-0 z-[70] flex h-[88dvh] flex-col overflow-hidden rounded-t-2xl border-t border-line bg-canvas pb-[env(safe-area-inset-bottom,0px)] shadow-2xl sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(82vh,680px)] sm:w-[min(94vw,620px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0"
  >
    <!-- Header -->
    <div
      class="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5"
    >
      <div class="flex items-center gap-2">
        <h2 class="text-base font-semibold text-ink">{t.chooseFont}</h2>
        <span
          class="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-muted"
        >
          {hasActiveFilter
            ? `${filteredFonts.length}/${sortedFonts.length}`
            : sortedFonts.length}
        </span>
      </div>
      <button
        type="button"
        onclick={closeModal}
        aria-label={t.closeSheet}
        class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <X class="h-4 w-4" />
      </button>
    </div>

    <!-- Search + Filters -->
    <div class="shrink-0 space-y-3 border-b border-line px-4 py-3 sm:px-5">
      <div class="relative">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
        />
        <input
          bind:this={searchInputEl}
          bind:value={query}
          type="text"
          placeholder={t.searchFontPlaceholder}
          class="w-full rounded-xl border border-line bg-surface py-2 pr-9 pl-10 text-sm text-ink placeholder-ink-subtle transition-colors focus:border-accent-line focus:outline-none focus:ring-2 focus:ring-accent/25"
        />
        {#if query}
          <button
            type="button"
            onclick={() => {
              query = '';
              searchInputEl?.focus();
            }}
            aria-label={td.clearSearch}
            class="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        {/if}
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <SegmentedToggle
          options={loopOptions}
          bind:value={loopFilter}
          size="xs"
          rounded="lg"
          bordered={true}
          ariaLabel={td.thaiScriptStyle}
        />

        <div class="flex items-center gap-1.5">
          <div class="relative">
            <select
              bind:value={categoryFilter}
              aria-label={td.category}
              class="h-8 appearance-none rounded-lg border border-line bg-surface pr-7 pl-2.5 text-xs font-medium text-ink transition-colors hover:border-line-strong focus:border-accent-line focus:outline-none focus:ring-2 focus:ring-accent/25"
            >
              <option value="">{t.allCategories}</option>
              {#each CATEGORY_FILTERS as catVal}
                <option value={catVal}>
                  {getCategoryLabel(catVal, locale)}
                </option>
              {/each}
            </select>
            <ChevronDown
              class="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            />
          </div>

          <button
            type="button"
            onclick={() => (variableOnly = !variableOnly)}
            aria-pressed={variableOnly}
            class="h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors {variableOnly
              ? 'border-accent-line bg-accent-soft text-accent-ink'
              : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:bg-surface-muted hover:text-ink'}"
          >
            {t.filterVariable}
          </button>
        </div>
      </div>
    </div>

    <!-- Scrollable Font List -->
    {#snippet fontRow(font: PlaygroundFontItem)}
      {const isSelected = $derived(font.namespace === value)}
      {const status = $derived(previewStatuses[font.namespace])}
      {const isReady = $derived(font.previewUrls.length === 0 || status === 'loaded')}
      <button
        type="button"
        role="option"
        aria-selected={isSelected}
        data-font-row={font.namespace}
        {@attach observeRow(font)}
        onclick={() => handlePick(font.namespace)}
        class="flex w-full items-center justify-between gap-3 border-b border-line px-4 py-3.5 text-left transition-colors last:border-b-0 sm:px-5 {isSelected
          ? 'bg-accent-soft/45'
          : 'hover:bg-surface-subtle'}"
      >
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="text-sm font-semibold text-ink">{font.title}</span>
            {#if font.titleThai}
              <span class="text-xs text-ink-muted">{font.titleThai}</span>
            {/if}
            {#if font.variable}
              <span
                class="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] leading-none font-medium text-accent-ink"
              >
                Variable
              </span>
            {/if}
            <span class="text-xs text-ink-subtle">
              · {td.weights(font.weights.length)}
            </span>
          </div>

          {#if isReady}
            <div
              class="mt-1.5 truncate text-xl leading-relaxed text-ink"
              style="font-family: 'TWF-Preview-{font.namespace}', sans-serif; font-weight: {font.defaultWeight};"
            >
              {t.fontPreviewSample}
            </div>
          {:else}
            <div aria-hidden="true" class="mt-2.5 flex h-6 items-center">
              <div
                class="h-4 w-3/5 max-w-xs rounded bg-surface-muted {status === 'error'
                  ? ''
                  : 'animate-pulse'}"
              ></div>
            </div>
          {/if}
        </div>

        {#if isSelected}
          <span
            class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-white"
          >
            <Check class="h-3.5 w-3.5" />
          </span>
        {/if}
      </button>
    {/snippet}

    <div
      bind:this={listEl}
      role="listbox"
      aria-label={t.chooseFont}
      class="flex-1 overflow-y-auto [scrollbar-color:var(--color-line-strong)_transparent] [scrollbar-width:thin]"
    >
      {#if filteredFonts.length === 0}
        <div class="px-6 py-16 text-center">
          <p class="text-sm text-ink-muted">{t.noFontMatch}</p>
          {#if hasActiveFilter}
            <button
              type="button"
              onclick={clearAllFilters}
              class="mt-3 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
            >
              {t.clearFilters}
            </button>
          {/if}
        </div>
      {:else if showUsedSection}
        <div
          role="group"
          aria-label={t.usedInCanvas}
          class="border-b border-line"
        >
          <div
            class="border-b border-line bg-surface-subtle px-4 py-1.5 text-[11px] font-semibold tracking-wide text-ink-subtle sm:px-5"
          >
            {t.usedInCanvas}
          </div>
          {#each usedFonts as font (font.namespace)}
            {@render fontRow(font)}
          {/each}
        </div>

        <div role="group" aria-label={t.allFonts}>
          <div
            class="border-b border-line bg-surface-subtle px-4 py-1.5 text-[11px] font-semibold tracking-wide text-ink-subtle sm:px-5"
          >
            {t.allFonts}
          </div>
          {#each filteredFonts as font (font.namespace)}
            {@render fontRow(font)}
          {/each}
        </div>
      {:else}
        {#each filteredFonts as font (font.namespace)}
          {@render fontRow(font)}
        {/each}
      {/if}
    </div>
  </div>
{/if}
