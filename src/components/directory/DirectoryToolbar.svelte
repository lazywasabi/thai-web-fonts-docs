<script lang="ts">
import {
  Check,
  ChevronDown,
  Funnel,
  LayoutGrid,
  List,
  Pin,
  Search,
  Shuffle,
  SlidersHorizontal,
  X,
} from '@lucide/svelte';
import { onMount } from 'svelte';
import {
  getCategoryLabel,
  getLoopLabel,
  type Locale,
  UI_TEXT,
} from '../../i18n/ui';
import {
  getPreviewPresetText,
  isPresetRandomizable,
  type PreviewPresetSelection,
} from '../../lib/preview-texts';
import Dropdown from '../Dropdown.svelte';
import PreviewPresetDropdown from '../PreviewPresetDropdown.svelte';
import RangeSlider from '../RangeSlider.svelte';
import SegmentedToggle, { type ToggleOption } from '../SegmentedToggle.svelte';
import {
  CATEGORY_OPTIONS,
  LOOP_OPTIONS,
  type LoopStyle,
  type SortMode,
  TYPE_OPTIONS,
  type ViewMode,
} from './types';

interface Props {
  searchQuery: string;
  selectedPreset: PreviewPresetSelection;
  previewText: string;
  customText: string;
  fontSize: number;
  selectedCategories: string[];
  selectedTypes: string[];
  selectedLoop: LoopStyle;
  variableOnly: boolean;
  pinNew: boolean;
  sortMode: SortMode;
  viewMode: ViewMode;
  totalCount: number;
  filteredCount: number;
  maxPreviewLength: number;
  activeFilterCount: number;
  hasActiveFilters: boolean;
  hasNewFonts: boolean;
  highlightDisplayButton?: boolean;
  onResetFilters: () => void;
  locale?: Locale;
}

let {
  searchQuery = $bindable(),
  selectedPreset = $bindable(),
  previewText = $bindable(),
  customText = $bindable(),
  fontSize = $bindable(),
  selectedCategories = $bindable(),
  selectedTypes = $bindable(),
  selectedLoop = $bindable(),
  variableOnly = $bindable(),
  pinNew = $bindable(),
  sortMode = $bindable(),
  viewMode = $bindable(),
  totalCount,
  filteredCount,
  maxPreviewLength,
  activeFilterCount,
  hasActiveFilters,
  hasNewFonts,
  highlightDisplayButton = false,
  onResetFilters,
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].directory);

let styleDropdownOpen = $state(false);
let presetDropdownOpen = $state(false);
let previewInput = $state<HTMLInputElement | null>(null);
let mobilePanel = $state<'none' | 'filters' | 'display'>('none');
let isSwitchingPanel = $state(false);

function toggleMobilePanel(target: 'filters' | 'display') {
  if (mobilePanel === target) {
    isSwitchingPanel = false;
    mobilePanel = 'none';
  } else {
    isSwitchingPanel = mobilePanel !== 'none';
    mobilePanel = target;
  }
}

function toggleCategory(categoryValue: string) {
  if (selectedCategories.includes(categoryValue)) {
    selectedCategories = selectedCategories.filter((c) => c !== categoryValue);
  } else {
    selectedCategories = [...selectedCategories, categoryValue];
  }
}

function toggleType(typeValue: string) {
  if (selectedTypes.includes(typeValue)) {
    selectedTypes = selectedTypes.filter((t) => t !== typeValue);
  } else {
    selectedTypes = [...selectedTypes, typeValue];
  }
}

function handlePreviewInput(e: Event) {
  const target = e.currentTarget as HTMLInputElement;
  const next = target.value;
  const prevLength = previewText.length;
  selectedPreset = 'custom';
  if (next.length > maxPreviewLength) {
    if (prevLength <= maxPreviewLength) {
      previewText = next.slice(0, maxPreviewLength);
    } else if (next.length <= prevLength) {
      previewText = next;
    } else {
      target.value = previewText;
    }
  } else {
    previewText = next;
  }
  customText = previewText;
}

const canShufflePreset = $derived(isPresetRandomizable(selectedPreset));

function handlePresetSelect(presetId: PreviewPresetSelection) {
  if (presetId === 'custom') {
    selectedPreset = 'custom';
    if (customText !== '') {
      previewText = customText;
    } else {
      previewText = '';
      queueMicrotask(() => previewInput?.focus());
    }
    return;
  }
  selectedPreset = presetId;
  previewText = getPreviewPresetText(presetId, previewText);
}

function handleShufflePreview() {
  if (selectedPreset === 'custom' || !isPresetRandomizable(selectedPreset))
    return;
  previewText = getPreviewPresetText(selectedPreset, previewText);
}

const selectedStyleCount = $derived(
  selectedCategories.length + selectedTypes.length,
);

const localizedLoopOptions = $derived<ToggleOption<LoopStyle>[]>(
  LOOP_OPTIONS.map((value) => ({
    value,
    label: getLoopLabel(value, locale),
  })),
);

const localizedCategoryOptions = $derived(
  CATEGORY_OPTIONS.map((value) => ({
    value,
    label: getCategoryLabel(value, locale),
  })),
);

const styleButtonLabel = $derived.by(() => {
  if (selectedStyleCount === 0) return t.styleAll;
  if (selectedStyleCount === 1) {
    if (selectedCategories.length === 1) {
      return t.styleOne(getCategoryLabel(selectedCategories[0], locale));
    }
    const found = TYPE_OPTIONS.find((o) => o.value === selectedTypes[0]);
    return t.styleOne(found?.label ?? selectedTypes[0]);
  }
  return t.styleCount(selectedStyleCount);
});

const SORT_OPTIONS = $derived<ToggleOption<SortMode>[]>([
  {
    value: 'popular',
    label: t.sortPopular,
    title: t.sortPopularTitle,
  },
  {
    value: 'az',
    label: t.sortAZ,
    title: t.sortAZTitle,
  },
]);

const VIEW_OPTIONS = $derived<ToggleOption<ViewMode>[]>([
  {
    value: 'grid',
    label: t.viewGrid,
    icon: LayoutGrid,
    title: t.viewGridTitle,
    ariaLabel: t.viewGridTitle,
  },
  {
    value: 'list',
    label: t.viewList,
    icon: List,
    title: t.viewListTitle,
    ariaLabel: t.viewListTitle,
  },
]);

function handleResetClick() {
  styleDropdownOpen = false;
  onResetFilters();
}

onMount(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      mobilePanel = 'none';
      isSwitchingPanel = false;
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => {
    window.removeEventListener('keydown', handleKeyDown);
  };
});
</script>

<!-- Full-Bleed Sticky Search, Preview & Filter Toolbar (docks seamlessly under Navbar) -->
<div
  class="sticky top-14 z-30 border-y border-line/80 bg-canvas/85 backdrop-blur-md md:top-16"
>
  <div class="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
    <!-- Mobile Compact Action Bar + Search -->
    <div class="flex items-center gap-2 lg:hidden">
      <div class="relative flex-1">
        <Search
          class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
        />
        <input
          type="text"
          inputmode="search"
          enterkeyhint="search"
          bind:value={searchQuery}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchAriaLabel}
          class="h-10 w-full rounded-xl border border-line bg-surface-subtle pr-8 pl-9 text-sm text-ink placeholder-ink-subtle transition-colors focus:border-line-strong focus:bg-canvas focus:outline-none"
        />
        {#if searchQuery}
          <button
            type="button"
            onclick={() => (searchQuery = '')}
            aria-label={t.clearSearch}
            class="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-ink-subtle hover:text-ink-secondary"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        {/if}
      </div>

      <button
        type="button"
        onclick={() => toggleMobilePanel('filters')}
        aria-expanded={mobilePanel === 'filters'}
        class="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors {mobilePanel ===
          'filters' || activeFilterCount > 0
          ? 'border-accent bg-accent-soft text-accent-ink'
          : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
      >
        <Funnel class="h-4 w-4" />
        <span>{t.filters}</span>
        {#if activeFilterCount > 0}
          <span
            class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-sans text-[10px] leading-none font-semibold text-white tabular-nums"
          >
            {activeFilterCount}
          </span>
        {/if}
      </button>

      <button
        type="button"
        onclick={() => toggleMobilePanel('display')}
        aria-expanded={mobilePanel === 'display'}
        aria-label={t.display}
        title={t.display}
        class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors duration-300 {mobilePanel ===
          'display' || highlightDisplayButton
          ? 'border-accent bg-accent-soft text-accent-ink'
          : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
      >
        <SlidersHorizontal class="h-4 w-4" />
      </button>
    </div>

    <!-- Display Panel on Mobile, Row 1 on Desktop (lg+) -->
    <div
      class="grid ease-out {isSwitchingPanel
        ? mobilePanel === 'display'
          ? 'transition-opacity duration-150'
          : 'transition-none'
        : 'transition-[grid-template-rows,opacity] duration-150'} {mobilePanel ===
      'display'
        ? 'grid-rows-[1fr] opacity-100'
        : 'pointer-events-none grid-rows-[0fr] opacity-0'} lg:pointer-events-auto lg:block lg:opacity-100"
    >
      <div
        class="min-h-0 {presetDropdownOpen
          ? 'overflow-visible'
          : 'overflow-hidden lg:overflow-visible'}"
      >
        <div class="mt-3 border-t border-line-subtle pt-3 lg:mt-0 lg:border-t-0 lg:pt-0">
      <!-- Row 1: Search (desktop), Preview Text, Font Size, View Mode (mobile) -->
      <div class="grid gap-3 lg:grid-cols-12 lg:items-center">
        <!-- Search (Desktop) -->
        <div class="relative hidden lg:col-span-4 lg:block">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
          />
          <input
            type="text"
            inputmode="search"
            enterkeyhint="search"
            bind:value={searchQuery}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchAriaLabel}
            class="w-full rounded-xl border border-line bg-surface-subtle py-2 pr-9 pl-10 text-sm text-ink placeholder-ink-subtle transition-colors focus:border-line-strong focus:bg-canvas focus:outline-none"
          />
          {#if searchQuery}
            <button
              type="button"
              onclick={() => (searchQuery = '')}
              aria-label={t.clearSearch}
              class="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-ink-subtle hover:text-ink-secondary"
            >
              <X class="h-3.5 w-3.5" />
            </button>
          {/if}
        </div>

        <!-- Preview Text with Preset Selector & max length -->
        <div
          class="flex items-center rounded-xl border border-line bg-surface-subtle transition-colors focus-within:border-line-strong focus-within:bg-canvas lg:col-span-5"
        >
          <PreviewPresetDropdown
            {locale}
            bind:open={presetDropdownOpen}
            value={selectedPreset}
            onSelect={handlePresetSelect}
            variant="embedded"
            align="left"
          />
          <div class="h-5 w-px shrink-0 bg-line"></div>
          <input
            type="text"
            bind:this={previewInput}
            value={previewText}
            oninput={handlePreviewInput}
            maxlength={selectedPreset === 'custom' ? maxPreviewLength : undefined}
            spellcheck={false}
            placeholder={t.previewPlaceholder}
            aria-label={t.previewAriaLabel}
            class="min-w-0 flex-1 bg-transparent py-2 pr-2 pl-2.5 text-sm text-ink placeholder-ink-subtle focus:outline-none"
          />
          {#if selectedPreset === 'custom' || canShufflePreset}
            <div class="flex shrink-0 items-center gap-1 pr-2.5">
              {#if selectedPreset === 'custom'}
                <span
                  class="text-[11px] tabular-nums {previewText.length >=
                  maxPreviewLength
                    ? 'font-medium text-danger-ink'
                    : 'text-ink-subtle'}"
                >
                  {previewText.length}/{maxPreviewLength}
                </span>
              {/if}
              {#if canShufflePreset}
                <button
                  type="button"
                  onclick={handleShufflePreview}
                  title={t.shuffleTitle}
                  aria-label={t.shuffleAriaLabel}
                  class="rounded-md p-1 text-ink-subtle hover:bg-surface-muted hover:text-ink-secondary"
                >
                  <Shuffle class="h-3.5 w-3.5" />
                </button>
              {/if}
            </div>
          {/if}
        </div>

        <!-- Font Size Slider -->
        <RangeSlider
          id="global-font-size"
          label={t.size}
          bind:value={fontSize}
          displayValue={`${fontSize}px`}
          min={16}
          max={72}
          class="pb-2 lg:col-span-3 lg:pb-0"
        />

        <!-- Pin New Fonts Toggle (Mobile Display Panel) -->
        {#if hasNewFonts}
          <div class="flex items-center justify-between gap-3 pt-1 lg:hidden">
            <span class="text-sm font-medium text-ink-secondary">{t.pinNew}</span>
            <button
              type="button"
              role="switch"
              aria-checked={pinNew}
              aria-label={t.pinNew}
              onclick={() => (pinNew = !pinNew)}
              class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors {pinNew
                ? 'bg-accent'
                : 'bg-line-strong'}"
            >
              <span
                class="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform {pinNew
                  ? 'translate-x-4.5'
                  : 'translate-x-1'}"
              ></span>
            </button>
          </div>
        {/if}

        <!-- Sort Mode Toggle (Mobile Display Panel) -->
        <div class="flex items-center justify-between gap-3 pt-1 lg:hidden">
          <span class="text-sm font-medium text-ink-secondary">{t.sort}</span>
          <SegmentedToggle
            options={SORT_OPTIONS}
            bind:value={sortMode}
            size="xs"
            bordered
            ariaLabel={t.sortAriaLabel}
          />
        </div>

        <!-- View Mode Toggle (Mobile Display Panel) -->
        <div class="flex items-center justify-between gap-3 pt-1 lg:hidden">
          <span class="text-sm font-medium text-ink-secondary">{t.view}</span>
          <SegmentedToggle
            options={VIEW_OPTIONS}
            bind:value={viewMode}
            size="xs"
            bordered
            ariaLabel={t.viewAriaLabel}
          />
        </div>
      </div>
      </div>
      </div>
    </div>

    <!-- Filter Panel on Mobile, Row 2 on Desktop (lg+) -->
    <div
      class="grid ease-out {isSwitchingPanel
        ? mobilePanel === 'filters'
          ? 'transition-opacity duration-150'
          : 'transition-none'
        : 'transition-[grid-template-rows,opacity] duration-150'} {mobilePanel ===
      'filters'
        ? 'grid-rows-[1fr] opacity-100'
        : 'pointer-events-none grid-rows-[0fr] opacity-0'} lg:pointer-events-auto lg:mt-3 lg:block lg:opacity-100"
    >
      <div
        class="min-h-0 {styleDropdownOpen
          ? 'overflow-visible'
          : 'overflow-hidden lg:overflow-visible'}"
      >
        <div class="mt-3 border-t border-line-subtle pt-3 lg:mt-0 lg:border-t-0 lg:pt-0">
      <!-- Row 2: Loop Segmented Toggle, Combined Style Dropdown, Variable Toggle, Count, Sort & View Toggles -->
      <div
        class="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between"
      >
        <div class="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
          <!-- Loop Style Segmented Toggle -->
          <div class="flex items-center justify-between gap-3 lg:block">
            <span class="text-sm font-medium text-ink-secondary lg:hidden">{t.thaiScriptStyle}</span>
            <SegmentedToggle
              options={localizedLoopOptions}
              bind:value={selectedLoop}
              size="sm"
              bordered
              ariaLabel={t.thaiScriptStyle}
            />
          </div>

          <!-- Combined Dropdown: Font Style -->
          <Dropdown
            bind:open={styleDropdownOpen}
            panelRole="dialog"
            panelLabel={t.styleDialogLabel}
            panelClass="w-full p-2 lg:w-60"
            class="w-full lg:w-auto"
          >
            {#snippet trigger({ open, toggle })}
              <button
                type="button"
                onclick={toggle}
                aria-haspopup="true"
                aria-expanded={open}
                class="flex w-full items-center justify-between gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors lg:inline-flex lg:w-auto lg:px-3 lg:py-1.5 {selectedStyleCount >
                0
                  ? 'border-accent bg-accent-soft text-accent-ink'
                  : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
              >
                <span>{styleButtonLabel}</span>
                <ChevronDown
                  class="h-3.5 w-3.5 shrink-0 transition-transform {open ? 'rotate-180' : ''}"
                />
              </button>
            {/snippet}

            <!-- Section 1: Category -->
            <div class="space-y-0.5">
              <div class="px-2.5 pt-1 pb-1 text-xs font-medium text-ink-subtle">
                {t.category}
              </div>
              {#each localizedCategoryOptions as opt}
                {@const checked = selectedCategories.includes(opt.value)}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onclick={() => toggleCategory(opt.value)}
                  class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors {checked
                    ? 'bg-accent-soft text-accent-ink'
                    : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}"
                >
                  <span>{opt.label}</span>
                  <span
                    class="flex h-4 w-4 items-center justify-center rounded border {checked
                      ? 'border-accent bg-accent text-white'
                      : 'border-line-strong bg-canvas'}"
                  >
                    {#if checked}
                      <Check class="h-3 w-3" />
                    {/if}
                  </span>
                </button>
              {/each}
            </div>

            <!-- Section 2: Font Type CSS -->
            <div class="mt-2 space-y-0.5 border-t border-line-subtle pt-2">
              <div class="px-2.5 pb-1 text-xs font-medium text-ink-subtle">
                {t.type}
              </div>
              {#each TYPE_OPTIONS as opt}
                {@const checked = selectedTypes.includes(opt.value)}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onclick={() => toggleType(opt.value)}
                  class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors {checked
                    ? 'bg-accent-soft text-accent-ink'
                    : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}"
                >
                  <span>{opt.label}</span>
                  <span
                    class="flex h-4 w-4 items-center justify-center rounded border {checked
                      ? 'border-accent bg-accent text-white'
                      : 'border-line-strong bg-canvas'}"
                  >
                    {#if checked}
                      <Check class="h-3 w-3" />
                    {/if}
                  </span>
                </button>
              {/each}
            </div>

            {#if selectedStyleCount > 0}
              <div class="mt-1.5 border-t border-line-subtle pt-1.5">
                <button
                  type="button"
                  onclick={() => {
                    selectedCategories = [];
                    selectedTypes = [];
                  }}
                  class="w-full rounded-lg px-2.5 py-1.5 text-center text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
                >
                  {t.clearStyleFilter}
                </button>
              </div>
            {/if}
          </Dropdown>

          <!-- Variable Fonts Toggle -->
          <button
            type="button"
            onclick={() => (variableOnly = !variableOnly)}
            aria-pressed={variableOnly}
            class="flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors lg:inline-flex lg:w-auto lg:px-3 lg:py-1.5 {variableOnly
              ? 'border-accent bg-accent-soft text-accent-ink'
              : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
          >
            <span>Variable Fonts</span>
            <span
              class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors lg:hidden {variableOnly
                ? 'bg-accent'
                : 'bg-line-strong'}"
              aria-hidden="true"
            >
              <span
                class="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform {variableOnly
                  ? 'translate-x-4.5'
                  : 'translate-x-1'}"
              ></span>
            </span>
          </button>
        </div>

        <div class="flex items-center justify-between gap-2 pt-0.5 text-sm text-ink-muted lg:justify-start lg:pt-0">
          {#if hasActiveFilters}
            <button
              type="button"
              onclick={handleResetClick}
              class="inline-flex items-center gap-1 font-medium text-ink-secondary underline underline-offset-2 hover:text-ink"
            >
              {t.resetFilters}
            </button>
          {/if}
          <span class="ml-auto lg:ml-0">
            {t.showingPrefix} <strong class="font-semibold text-ink">{filteredCount}</strong> {t.showingMid} {totalCount} {t.showingSuffix}
          </span>

          <!-- Desktop Pin New Fonts Toggle -->
          {#if hasNewFonts}
            <button
              type="button"
              onclick={() => (pinNew = !pinNew)}
              aria-pressed={pinNew}
              title={t.pinNewTitle}
              class="hidden items-center gap-1.5 rounded-xl border px-2.5 py-1 text-sm font-medium transition-colors lg:inline-flex {pinNew
                ? 'border-accent bg-accent-soft text-accent-ink'
                : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
            >
              <Pin class="h-3.5 w-3.5" />
              <span>{t.pinNew}</span>
            </button>
          {/if}

          <!-- Desktop Sort Mode Toggle -->
          <div class="hidden lg:inline-flex">
            <SegmentedToggle
              options={SORT_OPTIONS}
              bind:value={sortMode}
              size="sm"
              bordered
              ariaLabel={t.sortAriaLabel}
            />
          </div>

          <!-- Desktop View Mode Toggle -->
          <div class="hidden lg:inline-flex">
            <SegmentedToggle
              options={VIEW_OPTIONS}
              bind:value={viewMode}
              size="sm"
              bordered
              ariaLabel={t.viewAriaLabel}
            />
          </div>
        </div>
      </div>
      </div>
      </div>
    </div>
  </div>
</div>
