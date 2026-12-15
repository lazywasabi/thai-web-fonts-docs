<script lang="ts">
import {
  Check,
  ChevronDown,
  Funnel,
  LayoutGrid,
  List,
  Search,
  Shuffle,
  SlidersHorizontal,
  X,
} from '@lucide/svelte';
import { onMount } from 'svelte';
import {
  getPreviewPresetText,
  getRandomMotto,
  isPresetRandomizable,
  PREVIEW_MOTTOES,
  type PreviewPresetId,
  type PreviewPresetSelection,
} from '../lib/preview-texts';
import PreviewPresetDropdown from './PreviewPresetDropdown.svelte';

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

const BADGE_VARIANT_CLASSES: Record<
  NonNullable<FontBadge['variant']>,
  string
> = {
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
  neutral: 'bg-surface-muted text-ink-muted',
};

interface Props {
  fonts: DirectoryFontItem[];
}

let { fonts }: Props = $props();

const DEFAULT_PREVIEW_TEXT = PREVIEW_MOTTOES[0];
const MAX_PREVIEW_LENGTH = 100;

type LoopStyle = 'all' | 'looped' | 'loopless';
type SortMode = 'popular' | 'az';

let searchQuery = $state('');
let selectedPreset = $state<PreviewPresetSelection>('thai');
let previewText = $state(DEFAULT_PREVIEW_TEXT.slice(0, MAX_PREVIEW_LENGTH));
let fontSize = $state(32);
let selectedTypes = $state<string[]>([]);
let selectedLoop = $state<LoopStyle>('all');
let variableOnly = $state(false);
let sortMode = $state<SortMode>('popular');
let viewMode = $state<'grid' | 'list'>('grid');

// UI state for dropdowns & mobile panels
let typeDropdownOpen = $state(false);
let loopDropdownOpen = $state(false);
let mobilePanel = $state<'none' | 'filters' | 'display'>('none');
let initializedFromUrl = $state(false);

let typeDropdownEl = $state<HTMLDivElement | null>(null);
let loopDropdownEl = $state<HTMLDivElement | null>(null);

const loadedNamespaces = $state<Record<string, boolean>>({});
const injectedStyles = new Set<string>();
let fontLoadTick = $state(0);

function loadFontFace(item: DirectoryFontItem) {
  if (injectedStyles.has(item.namespace)) return;
  injectedStyles.add(item.namespace);

  const style = document.createElement('style');
  const weightDecl = item.isVariable
    ? '100 900'
    : String(item.defaultWeight || 400);
  style.textContent = `@font-face {
  font-family: 'TWF-Preview-${item.namespace}';
  src: url('${item.previewUrl}') format('woff2');
  font-style: normal;
  font-weight: ${weightDecl};
  font-display: swap;
}`;
  document.head.appendChild(style);
  loadedNamespaces[item.namespace] = true;
}

function observeCard(node: HTMLElement, item: DirectoryFontItem) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          loadFontFace(item);
          observer.disconnect();
          break;
        }
      }
    },
    { rootMargin: '200px 0px' },
  );
  observer.observe(node);
  return {
    destroy() {
      observer.disconnect();
    },
  };
}

const graphemeSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('th', { granularity: 'grapheme' })
    : null;

function getGraphemeOffsets(text: string): number[] {
  const offsets = [0];
  if (graphemeSegmenter) {
    for (const seg of graphemeSegmenter.segment(text)) {
      offsets.push(seg.index + seg.segment.length);
    }
  } else {
    for (const ch of text) {
      offsets.push(offsets[offsets.length - 1] + ch.length);
    }
  }
  return offsets;
}

function countRangeLines(rects: DOMRectList, fontSizePx: number): number {
  let lines = 0;
  let lastTop = -Infinity;
  const threshold = Math.max(4, fontSizePx * 0.5);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r.height === 0 || r.width === 0) continue;
    if (r.top - lastTop > threshold) {
      lines++;
      lastTop = r.top;
    }
  }
  return lines;
}

function clampLines(
  node: HTMLElement,
  params: { text: string; size: number; tick: number },
) {
  let current = params;
  let rafId = 0;
  let lastWidth = -1;

  const applyClamp = () => {
    rafId = 0;
    const fullText = current.text;
    if (!fullText) {
      node.textContent = '';
      return;
    }

    node.textContent = fullText;
    const textNode = node.firstChild;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;

    const range = document.createRange();
    range.selectNodeContents(textNode);
    if (countRangeLines(range.getClientRects(), current.size) <= 3) {
      return;
    }

    const offsets = getGraphemeOffsets(fullText);
    let lo = 0;
    let hi = offsets.length - 1;

    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      range.setStart(textNode, 0);
      range.setEnd(textNode, offsets[mid]);
      if (countRangeLines(range.getClientRects(), current.size) <= 3) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }

    while (lo > 0) {
      const prefix = fullText.slice(0, offsets[lo]).trimEnd();
      const candidate = prefix ? `${prefix}…` : '…';
      node.textContent = candidate;
      const nextText = node.firstChild;
      if (!nextText || nextText.nodeType !== Node.TEXT_NODE) break;
      range.selectNodeContents(nextText);
      if (countRangeLines(range.getClientRects(), current.size) <= 3) {
        break;
      }
      lo--;
    }
  };

  const schedule = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(applyClamp);
  };

  const resizeObserver = new ResizeObserver((entries) => {
    const width = entries[0]?.contentRect.width ?? 0;
    if (Math.abs(width - lastWidth) > 0.5) {
      lastWidth = width;
      schedule();
    }
  });
  resizeObserver.observe(node);
  schedule();

  return {
    update(next: { text: string; size: number; tick: number }) {
      current = next;
      schedule();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    },
  };
}

const typeOptions = [
  { value: 'sans-serif', label: 'Sans-serif' },
  { value: 'serif', label: 'Serif' },
  { value: 'monospace', label: 'Monospace' },
  { value: 'cursive', label: 'Cursive' },
];

const loopOptions: { value: LoopStyle; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'looped', label: 'มีหัว' },
  { value: 'loopless', label: 'ไม่มีหัว' },
];

const validTypeSet = new Set(typeOptions.map((opt) => opt.value));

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
  if (target.value.length > MAX_PREVIEW_LENGTH) {
    previewText = target.value.slice(0, MAX_PREVIEW_LENGTH);
  } else {
    previewText = target.value;
  }
}

const canShufflePreset = $derived(isPresetRandomizable(selectedPreset));

function handlePresetSelect(presetId: PreviewPresetId) {
  selectedPreset = presetId;
  previewText = getPreviewPresetText(presetId, previewText).slice(
    0,
    MAX_PREVIEW_LENGTH,
  );
}

function handleShufflePreview() {
  if (selectedPreset === 'custom' || !isPresetRandomizable(selectedPreset))
    return;
  previewText = getPreviewPresetText(selectedPreset, previewText).slice(
    0,
    MAX_PREVIEW_LENGTH,
  );
}

const formatFilterCount = $derived(
  selectedTypes.length + (selectedLoop !== 'all' ? 1 : 0),
);

const typeButtonLabel = $derived.by(() => {
  if (selectedTypes.length === 0) return 'ประเภท: ทั้งหมด';
  if (selectedTypes.length === 1) {
    const found = typeOptions.find((o) => o.value === selectedTypes[0]);
    return `ประเภท: ${found?.label ?? selectedTypes[0]}`;
  }
  return `ประเภท (${selectedTypes.length})`;
});

const loopButtonLabel = $derived.by(() => {
  const foundLoop = loopOptions.find((o) => o.value === selectedLoop);
  return `รูปแบบอักษรไทย: ${foundLoop?.label ?? 'ทั้งหมด'}`;
});

const filteredFonts = $derived.by(() => {
  const q = searchQuery.trim().toLowerCase();

  const list = fonts.filter((f) => {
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

  if (sortMode === 'az') {
    return [...list].sort((a, b) => a.title.localeCompare(b.title));
  }

  return [...list].sort((a, b) => {
    if (b.popularityScore !== a.popularityScore) {
      return b.popularityScore - a.popularityScore;
    }
    return a.title.localeCompare(b.title);
  });
});

const activeFilterCount = $derived(formatFilterCount + (variableOnly ? 1 : 0));

const hasActiveFilters = $derived(
  searchQuery.trim() !== '' || activeFilterCount > 0,
);

function resetFormatFilters() {
  selectedTypes = [];
  selectedLoop = 'all';
}

function resetFilters() {
  searchQuery = '';
  resetFormatFilters();
  variableOnly = false;
  typeDropdownOpen = false;
  loopDropdownOpen = false;
}

// Sync URL query params whenever search/filter/view changes
$effect(() => {
  if (!initializedFromUrl) return;

  const params = new URLSearchParams();
  const q = searchQuery.trim();
  if (q) params.set('q', q);
  if (selectedTypes.length > 0) params.set('type', selectedTypes.join(','));
  if (selectedLoop !== 'all') params.set('style', selectedLoop);
  if (variableOnly) params.set('variable', '1');
  if (sortMode !== 'popular') params.set('sort', sortMode);
  if (viewMode !== 'grid') params.set('view', viewMode);

  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextUrl !== currentUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
});

onMount(() => {
  // Restore state from URL query params
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q) searchQuery = q;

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

  const styleParam = params.get('style');
  if (styleParam === 'looped' || styleParam === 'loopless') {
    selectedLoop = styleParam;
  }

  const variableParam = params.get('variable');
  if (variableParam === '1' || variableParam === 'true') {
    variableOnly = true;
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

  previewText = getRandomMotto().slice(0, MAX_PREVIEW_LENGTH);
  // Preload first 6 fonts immediately for instant above-the-fold rendering
  fonts.slice(0, 6).forEach(loadFontFace);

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
    }
  };

  const handleFontLoad = () => {
    fontLoadTick += 1;
  };

  window.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('keydown', handleKeyDown);
  document.fonts?.addEventListener('loadingdone', handleFontLoad);
  return () => {
    window.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('keydown', handleKeyDown);
    document.fonts?.removeEventListener('loadingdone', handleFontLoad);
  };
});
</script>

<div>
  <!-- Full-Bleed Sticky Search, Preview & Filter Toolbar (docks seamlessly under Navbar) -->
  <div
    class="sticky top-16 z-30 border-y border-line/80 bg-canvas/85 backdrop-blur-md"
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
          onclick={() =>
            (mobilePanel = mobilePanel === 'filters' ? 'none' : 'filters')}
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
          onclick={() =>
            (mobilePanel = mobilePanel === 'display' ? 'none' : 'display')}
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
        class="{mobilePanel === 'display'
          ? 'mt-3 block border-t border-line-subtle pt-3'
          : 'hidden'} lg:mt-0 lg:block lg:border-t-0 lg:pt-0"
      >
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
              placeholder="ค้นหาชื่อฟอนต์, ชื่อไทย หรือผู้ออกแบบ..."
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
              maxlength={MAX_PREVIEW_LENGTH}
              placeholder="พิมพ์ข้อความเพื่อทดลองแสดงผล..."
              aria-label="ข้อความตัวอย่าง"
              class="min-w-0 flex-1 bg-transparent py-2 pr-2 pl-2.5 text-sm text-ink placeholder-ink-subtle focus:outline-none"
            />
            {#if selectedPreset === 'custom' || canShufflePreset}
              <div class="flex shrink-0 items-center gap-1 pr-2.5">
                {#if selectedPreset === 'custom'}
                  <span class="text-[11px] tabular-nums text-ink-subtle">
                    {previewText.length}/{MAX_PREVIEW_LENGTH}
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
          <div class="space-y-1.5 lg:col-span-3">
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

      <!-- Filter Panel on Mobile, Row 2 on Desktop (lg+) -->
      <div
        class="{mobilePanel === 'filters'
          ? 'mt-3 block border-t border-line-subtle pt-3'
          : 'hidden'} lg:mt-3 lg:block lg:border-t-0 lg:pt-0"
      >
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
                  class="absolute left-0 z-40 mt-1.5 w-full rounded-xl border border-line bg-canvas p-2 shadow-lg lg:w-56"
                >
                  <div class="space-y-0.5">
                    {#each typeOptions as opt}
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
                  class="absolute left-0 z-40 mt-1.5 w-full rounded-xl border border-line bg-canvas p-2 shadow-lg lg:w-52"
                >
                  <div class="space-y-0.5">
                    {#each loopOptions as opt}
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

          <div class="flex items-center justify-between gap-3 pt-0.5 text-sm text-ink-muted lg:justify-start lg:pt-0">
            {#if hasActiveFilters}
              <button
                type="button"
                onclick={resetFilters}
                class="inline-flex items-center gap-1 font-medium text-ink-secondary underline underline-offset-2 hover:text-ink"
              >
                ล้างตัวกรอง
              </button>
            {/if}
            <span class="ml-auto lg:ml-0">
              แสดง <strong class="font-semibold text-ink">{filteredFonts.length}</strong> จาก {fonts.length} ฟอนต์
            </span>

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
                title="เรียงตามความนิยม (jsDelivr CDN)"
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
                title="มุมมองแบบตาราง (3 คอลัมน์)"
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

  <!-- Font Cards Container (max-w-7xl) -->
  <div class="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
    {#if filteredFonts.length === 0}
      <div
        class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong py-16 text-center"
      >
        <p class="text-base font-medium text-ink">ไม่พบฟอนต์ที่ตรงกับเงื่อนไข</p>
        <p class="mt-1 text-sm text-ink-muted">ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองดูนะครับ</p>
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
          <a
            href={`/fonts/${font.slug}/`}
            use:observeCard={font}
            class="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 transition-all hover:border-line-strong hover:shadow-md"
          >
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h2
                  class="text-lg font-semibold leading-snug text-ink group-hover:text-accent"
                >
                  {font.title}
                </h2>
                {#if font.badge}
                  <span
                    class="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium {BADGE_VARIANT_CLASSES[font.badge.variant ?? 'accent']}"
                  >
                    {font.badge.text}
                  </span>
                {/if}
              </div>
              <p class="mt-0.5 truncate text-sm text-ink-muted">
                {font.titleThai}
              </p>
            </div>

            <div
              use:clampLines={{
                text: previewText.trim() || DEFAULT_PREVIEW_TEXT,
                size: fontSize,
                tick: fontLoadTick,
              }}
              class="mt-3 min-h-[3.5rem] overflow-hidden break-words line-clamp-3 py-[0.35em] text-ink"
              style="font-family: 'TWF-Preview-{font.namespace}', sans-serif; font-size: {fontSize}px; font-weight: {font.defaultWeight}; line-height: 1.75;"
            >
              {previewText.trim() || DEFAULT_PREVIEW_TEXT}
            </div>

            <div class="mt-auto flex items-center justify-between gap-2 pt-4">
              <p class="min-w-0 truncate text-xs text-ink-muted">
                โดย {font.author}
              </p>

              <div class="flex shrink-0 items-center gap-1.5">
                {#if font.isVariable}
                  <span
                    class="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-ink"
                  >
                    Variable
                  </span>
                {/if}
                <span
                  class="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
                >
                  {font.weightsCount} น้ำหนัก
                </span>
              </div>
            </div>
          </a>
        {/each}
      </div>
    {:else}
      <div class="flex flex-col gap-3">
        {#each filteredFonts as font (font.slug)}
          <a
            href={`/fonts/${font.slug}/`}
            use:observeCard={font}
            class="group flex flex-col gap-1.5 overflow-hidden rounded-2xl border border-line bg-surface px-5 py-4 transition-all hover:border-line-strong hover:shadow-md sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:items-baseline sm:gap-x-2.5 sm:gap-y-2"
          >
            <div class="flex min-w-0 items-center justify-between gap-2 sm:col-start-1 sm:row-start-1 sm:justify-start">
              <div class="flex min-w-0 items-baseline gap-2 sm:gap-2.5">
                <h2
                  class="shrink-0 text-base font-semibold leading-snug text-ink group-hover:text-accent sm:text-lg"
                >
                  {font.title}
                </h2>
                <span class="min-w-0 truncate text-sm text-ink-muted">{font.titleThai}</span>
              </div>
              {#if font.badge}
                <span
                  class="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium sm:hidden {BADGE_VARIANT_CLASSES[font.badge.variant ?? 'accent']}"
                >
                  {font.badge.text}
                </span>
              {/if}
            </div>

            <div class="hidden sm:col-start-2 sm:row-start-1 sm:flex sm:min-w-0 sm:items-baseline sm:justify-between sm:gap-2">
              <span class="min-w-0 truncate text-xs text-ink-subtle">
                โดย {font.author}
              </span>

              <div class="flex shrink-0 items-center gap-1.5">
                {#if font.badge}
                  <span
                    class="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium {BADGE_VARIANT_CLASSES[font.badge.variant ?? 'accent']}"
                  >
                    {font.badge.text}
                  </span>
                {/if}
                {#if font.isVariable}
                  <span
                    class="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-ink"
                  >
                    Variable
                  </span>
                {/if}
                <span
                  class="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
                >
                  {font.weightsCount} น้ำหนัก
                </span>
              </div>
            </div>

            <div
              class="truncate py-[0.25em] text-ink sm:col-span-2 sm:row-start-2"
              style="font-family: 'TWF-Preview-{font.namespace}', sans-serif; font-size: {fontSize}px; font-weight: {font.defaultWeight}; line-height: 1.7;"
            >
              {previewText.trim() || DEFAULT_PREVIEW_TEXT}
            </div>
          </a>
        {/each}
      </div>
    {/if}
  </div>
</div>
