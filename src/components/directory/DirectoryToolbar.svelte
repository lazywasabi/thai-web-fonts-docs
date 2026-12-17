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
import { cubicOut } from 'svelte/easing';
import { fly } from 'svelte/transition';
import {
  getPreviewPresetText,
  isPresetRandomizable,
  type PreviewPresetId,
  type PreviewPresetSelection,
} from '../../lib/preview-texts';
import PreviewPresetDropdown from '../PreviewPresetDropdown.svelte';
import {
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
  fontSize: number;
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
  onResetFilters: () => void;
}

let {
  searchQuery = $bindable(),
  selectedPreset = $bindable(),
  previewText = $bindable(),
  fontSize = $bindable(),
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
  onResetFilters,
}: Props = $props();

let typeDropdownOpen = $state(false);
let loopDropdownOpen = $state(false);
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

let typeDropdownEl = $state<HTMLDivElement | null>(null);
let loopDropdownEl = $state<HTMLDivElement | null>(null);

function toggleType(typeValue: string) {
  if (selectedTypes.includes(typeValue)) {
    selectedTypes = selectedTypes.filter((t) => t !== typeValue);
  } else {
    selectedTypes = [...selectedTypes, typeValue];
  }
}

function selectLoop(loopValue: LoopStyle) {
  if (loopValue !== 'all' && selectedLoop === loopValue) {
    selectedLoop = 'all';
  } else {
    selectedLoop = loopValue;
  }
  loopDropdownOpen = false;
}

function handlePreviewInput(e: Event) {
  const target = e.currentTarget as HTMLInputElement;
  selectedPreset = 'custom';
  if (target.value.length > maxPreviewLength) {
    previewText = target.value.slice(0, maxPreviewLength);
  } else {
    previewText = target.value;
  }
}

const canShufflePreset = $derived(isPresetRandomizable(selectedPreset));

function handlePresetSelect(presetId: PreviewPresetId) {
  selectedPreset = presetId;
  previewText = getPreviewPresetText(presetId, previewText).slice(
    0,
    maxPreviewLength,
  );
}

function handleShufflePreview() {
  if (selectedPreset === 'custom' || !isPresetRandomizable(selectedPreset))
    return;
  previewText = getPreviewPresetText(selectedPreset, previewText).slice(
    0,
    maxPreviewLength,
  );
}

const typeButtonLabel = $derived.by(() => {
  if (selectedTypes.length === 0) return 'ประเภท: ทั้งหมด';
  if (selectedTypes.length === 1) {
    const found = TYPE_OPTIONS.find((o) => o.value === selectedTypes[0]);
    return `ประเภท: ${found?.label ?? selectedTypes[0]}`;
  }
  return `ประเภท (${selectedTypes.length})`;
});

const loopButtonLabel = $derived.by(() => {
  const foundLoop = LOOP_OPTIONS.find((o) => o.value === selectedLoop);
  return `รูปแบบอักษรไทย: ${foundLoop?.label ?? 'ทั้งหมด'}`;
});

function handleResetClick() {
  typeDropdownOpen = false;
  loopDropdownOpen = false;
  onResetFilters();
}

onMount(() => {
  const handlePointerDown = (e: PointerEvent) => {
    const target = e.target as Node | null;
    if (!target) return;
    if (
      typeDropdownOpen &&
      typeDropdownEl &&
      !typeDropdownEl.contains(target)
    ) {
      typeDropdownOpen = false;
    }
    if (
      loopDropdownOpen &&
      loopDropdownEl &&
      !loopDropdownEl.contains(target)
    ) {
      loopDropdownOpen = false;
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      typeDropdownOpen = false;
      loopDropdownOpen = false;
      mobilePanel = 'none';
      isSwitchingPanel = false;
    }
  };

  window.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('keydown', handleKeyDown);
  return () => {
    window.removeEventListener('pointerdown', handlePointerDown);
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
          placeholder="ค้นหาฟอนต์..."
          aria-label="ค้นหาฟอนต์"
          class="h-10 w-full rounded-xl border border-line bg-surface-subtle pr-8 pl-9 text-sm text-ink placeholder-ink-subtle transition-colors focus:border-line-strong focus:bg-canvas focus:outline-none"
        />
        {#if searchQuery}
          <button
            type="button"
            onclick={() => (searchQuery = '')}
            aria-label="ล้างคำค้นหา"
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
        <span>ตัวกรอง</span>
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
        aria-label="การแสดงผล"
        title="การแสดงผล"
        class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors {mobilePanel ===
        'display'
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
      <div class="min-h-0 overflow-hidden lg:overflow-visible">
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
            placeholder="ค้นหาฟอนต์..."
            aria-label="ค้นหาฟอนต์"
            class="w-full rounded-xl border border-line bg-surface-subtle py-2 pr-9 pl-10 text-sm text-ink placeholder-ink-subtle transition-colors focus:border-line-strong focus:bg-canvas focus:outline-none"
          />
          {#if searchQuery}
            <button
              type="button"
              onclick={() => (searchQuery = '')}
              aria-label="ล้างคำค้นหา"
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
            value={selectedPreset}
            onSelect={handlePresetSelect}
            variant="embedded"
            align="left"
          />
          <div class="h-5 w-px shrink-0 bg-line"></div>
          <input
            type="text"
            value={previewText}
            oninput={handlePreviewInput}
            maxlength={maxPreviewLength}
            spellcheck={false}
            placeholder="พิมพ์ข้อความเพื่อทดลองแสดงผล..."
            aria-label="ข้อความตัวอย่าง"
            class="min-w-0 flex-1 bg-transparent py-2 pr-2 pl-2.5 text-sm text-ink placeholder-ink-subtle focus:outline-none"
          />
          {#if selectedPreset === 'custom' || canShufflePreset}
            <div class="flex shrink-0 items-center gap-1 pr-2.5">
              {#if selectedPreset === 'custom'}
                <span class="text-[11px] tabular-nums text-ink-subtle">
                  {previewText.length}/{maxPreviewLength}
                </span>
              {/if}
              {#if canShufflePreset}
                <button
                  type="button"
                  onclick={handleShufflePreview}
                  title="สุ่มข้อความ"
                  aria-label="สุ่มข้อความตัวอย่าง"
                  class="rounded-md p-1 text-ink-subtle hover:bg-surface-muted hover:text-ink-secondary"
                >
                  <Shuffle class="h-3.5 w-3.5" />
                </button>
              {/if}
            </div>
          {/if}
        </div>

        <!-- Font Size Slider -->
        <div class="space-y-1.5 pb-2 lg:col-span-3 lg:pb-0">
          <div class="flex items-center justify-between gap-2">
            <label
              for="global-font-size"
              class="text-sm font-medium text-ink-secondary"
            >
              ขนาด
            </label>
            <span class="font-mono text-sm font-medium tabular-nums text-ink">
              {fontSize}px
            </span>
          </div>
          <input
            id="global-font-size"
            type="range"
            min="16"
            max="72"
            step="1"
            bind:value={fontSize}
            class="block h-1.5 w-full cursor-pointer accent-primary"
          />
        </div>

        <!-- Pin New Fonts Toggle (Mobile Display Panel) -->
        {#if hasNewFonts}
          <div class="flex items-center justify-between gap-3 pt-1 lg:hidden">
            <span class="text-sm font-medium text-ink-secondary">ปักหมุดฟอนต์ใหม่</span>
            <button
              type="button"
              role="switch"
              aria-checked={pinNew}
              aria-label="ปักหมุดฟอนต์ใหม่"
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
          <span class="text-sm font-medium text-ink-secondary">เรียงลำดับ</span>
          <div
            class="inline-flex items-center rounded-xl border border-line bg-surface-muted p-0.5"
            role="group"
            aria-label="การเรียงลำดับฟอนต์"
          >
            <button
              type="button"
              onclick={() => (sortMode = 'popular')}
              aria-pressed={sortMode === 'popular'}
              class="inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors {sortMode ===
              'popular'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              ยอดนิยม
            </button>
            <button
              type="button"
              onclick={() => (sortMode = 'az')}
              aria-pressed={sortMode === 'az'}
              class="inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors {sortMode ===
              'az'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              A–Z
            </button>
          </div>
        </div>

        <!-- View Mode Toggle (Mobile Display Panel) -->
        <div class="flex items-center justify-between gap-3 pt-1 lg:hidden">
          <span class="text-sm font-medium text-ink-secondary">มุมมอง</span>
          <div
            class="inline-flex items-center rounded-xl border border-line bg-surface-muted p-0.5"
            role="group"
            aria-label="รูปแบบการแสดงผล"
          >
            <button
              type="button"
              onclick={() => (viewMode = 'grid')}
              aria-pressed={viewMode === 'grid'}
              aria-label="มุมมองแบบตาราง"
              class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors {viewMode ===
              'grid'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              <LayoutGrid class="h-3.5 w-3.5" />
              <span>ตาราง</span>
            </button>
            <button
              type="button"
              onclick={() => (viewMode = 'list')}
              aria-pressed={viewMode === 'list'}
              aria-label="มุมมองแบบรายการ"
              class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors {viewMode ===
              'list'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              <List class="h-3.5 w-3.5" />
              <span>รายการ</span>
            </button>
          </div>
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
        class="min-h-0 {typeDropdownOpen || loopDropdownOpen
          ? 'overflow-visible'
          : 'overflow-hidden lg:overflow-visible'}"
      >
        <div class="mt-3 border-t border-line-subtle pt-3 lg:mt-0 lg:border-t-0 lg:pt-0">
      <!-- Row 2: Type Dropdown, Thai Loop Style Dropdown, Variable Toggle, Count, View Toggle -->
      <div
        class="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between"
      >
        <div class="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
          <!-- Dropdown 1: Font Type ("ประเภท") -->
          <div class="relative w-full lg:w-auto" bind:this={typeDropdownEl}>
            <button
              type="button"
              onclick={() => {
                typeDropdownOpen = !typeDropdownOpen;
                if (typeDropdownOpen) loopDropdownOpen = false;
              }}
              aria-haspopup="true"
              aria-expanded={typeDropdownOpen}
              class="flex w-full items-center justify-between gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors lg:inline-flex lg:w-auto lg:px-3 lg:py-1.5 {selectedTypes.length >
              0
                ? 'border-accent bg-accent-soft text-accent-ink'
                : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
            >
              <span>{typeButtonLabel}</span>
              <ChevronDown
                class="h-3.5 w-3.5 shrink-0 transition-transform {typeDropdownOpen ? 'rotate-180' : ''}"
              />
            </button>

            {#if typeDropdownOpen}
              <div
                role="dialog"
                aria-label="เลือกประเภทฟอนต์"
                in:fly={{ y: -6, duration: 150, easing: cubicOut }}
                out:fly={{ y: -4, duration: 120, easing: cubicOut }}
                class="absolute left-0 z-40 mt-1.5 w-full rounded-xl border border-line bg-canvas p-2 shadow-lg lg:w-56"
              >
                <div class="space-y-0.5">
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

                {#if selectedTypes.length > 0}
                  <div class="mt-1.5 border-t border-line-subtle pt-1.5">
                    <button
                      type="button"
                      onclick={() => (selectedTypes = [])}
                      class="w-full rounded-lg px-2.5 py-1.5 text-center text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
                    >
                      ล้างตัวกรองประเภท
                    </button>
                  </div>
                {/if}
              </div>
            {/if}
          </div>

          <!-- Dropdown 2: Thai Loop Style ("รูปแบบอักษรไทย") -->
          <div class="relative w-full lg:w-auto" bind:this={loopDropdownEl}>
            <button
              type="button"
              onclick={() => {
                loopDropdownOpen = !loopDropdownOpen;
                if (loopDropdownOpen) typeDropdownOpen = false;
              }}
              aria-haspopup="true"
              aria-expanded={loopDropdownOpen}
              class="flex w-full items-center justify-between gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors lg:inline-flex lg:w-auto lg:px-3 lg:py-1.5 {selectedLoop !==
              'all'
                ? 'border-accent bg-accent-soft text-accent-ink'
                : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
            >
              <span>{loopButtonLabel}</span>
              <ChevronDown
                class="h-3.5 w-3.5 shrink-0 transition-transform {loopDropdownOpen ? 'rotate-180' : ''}"
              />
            </button>

            {#if loopDropdownOpen}
              <div
                role="dialog"
                aria-label="เลือกรูปแบบอักษรไทย"
                in:fly={{ y: -6, duration: 150, easing: cubicOut }}
                out:fly={{ y: -4, duration: 120, easing: cubicOut }}
                class="absolute left-0 z-40 mt-1.5 w-full rounded-xl border border-line bg-canvas p-2 shadow-lg lg:w-52"
              >
                <div class="space-y-0.5">
                  {#each LOOP_OPTIONS as opt}
                    {@const active = selectedLoop === opt.value}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onclick={() => selectLoop(opt.value)}
                      class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors {active
                        ? 'bg-accent-soft text-accent-ink'
                        : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}"
                    >
                      <span>{opt.label}</span>
                      {#if active}
                        <Check class="h-3.5 w-3.5" />
                      {/if}
                    </button>
                  {/each}
                </div>
              </div>
            {/if}
          </div>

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
              ล้างตัวกรอง
            </button>
          {/if}
          <span class="ml-auto lg:ml-0">
            แสดง <strong class="font-semibold text-ink">{filteredCount}</strong> จาก {totalCount} ฟอนต์
          </span>

          <!-- Desktop Pin New Fonts Toggle -->
          {#if hasNewFonts}
            <button
              type="button"
              onclick={() => (pinNew = !pinNew)}
              aria-pressed={pinNew}
              title="แสดงฟอนต์ใหม่ไว้ด้านบนสุด"
              class="hidden items-center gap-1.5 rounded-xl border px-2.5 py-1 text-sm font-medium transition-colors lg:inline-flex {pinNew
                ? 'border-accent bg-accent-soft text-accent-ink'
                : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface-muted'}"
            >
              <Pin class="h-3.5 w-3.5" />
              <span>ปักหมุดฟอนต์ใหม่</span>
            </button>
          {/if}

          <!-- Desktop Sort Mode Toggle -->
          <div
            class="hidden items-center rounded-xl border border-line bg-surface-muted p-0.5 lg:inline-flex"
            role="group"
            aria-label="การเรียงลำดับฟอนต์"
          >
            <button
              type="button"
              onclick={() => (sortMode = 'popular')}
              aria-pressed={sortMode === 'popular'}
              title="เรียงตามความนิยม (ยอดใช้งานผ่าน CDN)"
              class="inline-flex items-center rounded-lg px-2.5 py-1 text-sm font-medium transition-colors {sortMode ===
              'popular'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              ยอดนิยม
            </button>
            <button
              type="button"
              onclick={() => (sortMode = 'az')}
              aria-pressed={sortMode === 'az'}
              title="เรียงตามตัวอักษร A–Z"
              class="inline-flex items-center rounded-lg px-2.5 py-1 text-sm font-medium transition-colors {sortMode ===
              'az'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              A–Z
            </button>
          </div>

          <!-- Desktop View Mode Toggle -->
          <div
            class="hidden items-center rounded-xl border border-line bg-surface-muted p-0.5 lg:inline-flex"
            role="group"
            aria-label="รูปแบบการแสดงผล"
          >
            <button
              type="button"
              onclick={() => (viewMode = 'grid')}
              aria-pressed={viewMode === 'grid'}
              title="มุมมองแบบตาราง"
              aria-label="มุมมองแบบตาราง"
              class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium transition-colors {viewMode ===
              'grid'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              <LayoutGrid class="h-3.5 w-3.5" />
              <span>ตาราง</span>
            </button>
            <button
              type="button"
              onclick={() => (viewMode = 'list')}
              aria-pressed={viewMode === 'list'}
              title="มุมมองแบบรายการ"
              aria-label="มุมมองแบบรายการ"
              class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium transition-colors {viewMode ===
              'list'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              <List class="h-3.5 w-3.5" />
              <span>รายการ</span>
            </button>
          </div>
        </div>
      </div>
      </div>
      </div>
    </div>
  </div>
</div>
