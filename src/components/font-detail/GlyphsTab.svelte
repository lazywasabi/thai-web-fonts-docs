<script lang="ts">
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Search,
  X,
} from '@lucide/svelte';
import { cubicOut } from 'svelte/easing';
import { fly } from 'svelte/transition';

interface Props {
  namespace: string;
  weights: number[];
  defaultWeight: number;
  variable?: {
    weight?: { min: number; max: number };
    width?: { min: number; max: number };
    only?: boolean;
  };
  weightLabels: Record<number, string>;
  previewFontFamily: string;
  active: boolean;
}

let {
  namespace,
  weights,
  defaultWeight,
  variable,
  weightLabels,
  previewFontFamily,
  active,
}: Props = $props();

interface GlyphGroup {
  id: string;
  label: string;
  items: number[];
}

const GROUP_META: { id: string; label: string }[] = [
  { id: 'thai', label: 'อักษรไทย (Thai)' },
  { id: 'latin', label: 'ละตินพื้นฐาน (Basic Latin)' },
  { id: 'numbers', label: 'ตัวเลข (Numbers)' },
  { id: 'punctuation', label: 'เครื่องหมายวรรคตอน (Punctuation)' },
  { id: 'latin-ext', label: 'ละตินเพิ่มเติม (Latin Extended)' },
  { id: 'symbols', label: 'สัญลักษณ์ (Symbols)' },
  { id: 'other', label: 'อื่น ๆ (Other)' },
];

let glyphsLoading = $state(false);
let glyphsError = $state<string | null>(null);
let codepoints = $state<number[] | null>(null);
let glyphSearch = $state('');
let selectedGlyph = $state<number | null>(null);
let previewWeight = $state(defaultWeight);
let copiedKey = $state<string | null>(null);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

async function loadGlyphs() {
  if (codepoints !== null || glyphsLoading) return;
  glyphsLoading = true;
  glyphsError = null;
  try {
    const res = await fetch(`/data/glyphs/${namespace}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { codepoints: number[] };
    codepoints = data.codepoints;
  } catch (err) {
    glyphsError =
      err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลอักขระได้';
  } finally {
    glyphsLoading = false;
  }
}

let wasActive = false;
$effect(() => {
  if (active && !wasActive) {
    wasActive = true;
    loadGlyphs();
  } else if (!active) {
    wasActive = false;
  }
});

function getUnicodeCategory(cp: number): string {
  if (cp >= 0x0e00 && cp <= 0x0e7f) return 'thai';
  if ((cp >= 0x0030 && cp <= 0x0039) || (cp >= 0x0e50 && cp <= 0x0e59))
    return 'numbers';
  if ((cp >= 0x0041 && cp <= 0x005a) || (cp >= 0x0061 && cp <= 0x007a))
    return 'latin';
  if (cp >= 0x00c0 && cp <= 0x024f) return 'latin-ext';
  if (
    (cp >= 0x0021 && cp <= 0x002f) ||
    (cp >= 0x003a && cp <= 0x0040) ||
    (cp >= 0x005b && cp <= 0x0060) ||
    (cp >= 0x007b && cp <= 0x007e) ||
    (cp >= 0x2000 && cp <= 0x206f)
  ) {
    return 'punctuation';
  }
  if ((cp >= 0x20a0 && cp <= 0x20cf) || (cp >= 0x2100 && cp <= 0x27bf))
    return 'symbols';
  return 'other';
}

const groupedGlyphs = $derived.by((): GlyphGroup[] => {
  if (!codepoints) return [];
  const q = glyphSearch.trim().toLowerCase().replace(/^u\+/, '');

  const filtered = codepoints.filter((cp) => {
    // Skip control characters and space
    if (cp < 0x0021 || (cp >= 0x007f && cp <= 0x009f)) return false;
    if (!q) return true;
    const ch = String.fromCodePoint(cp).toLowerCase();
    const hex = cp.toString(16).toLowerCase().padStart(4, '0');
    return ch.includes(q) || hex.includes(q);
  });

  const buckets: Record<string, number[]> = {};
  for (const cp of filtered) {
    const cat = getUnicodeCategory(cp);
    if (!buckets[cat]) buckets[cat] = [];
    buckets[cat].push(cp);
  }

  return GROUP_META.filter((g) => buckets[g.id]?.length).map((g) => ({
    id: g.id,
    label: g.label,
    items: buckets[g.id],
  }));
});

const visibleGlyphs = $derived(groupedGlyphs.flatMap((g) => g.items));
const selectedIndex = $derived(
  selectedGlyph !== null ? visibleGlyphs.indexOf(selectedGlyph) : -1,
);
const canGoPrev = $derived(selectedIndex > 0);
const canGoNext = $derived(
  selectedIndex >= 0 && selectedIndex < visibleGlyphs.length - 1,
);
const selectedCategoryLabel = $derived.by(() => {
  if (selectedGlyph === null) return '';
  const cat = getUnicodeCategory(selectedGlyph);
  return GROUP_META.find((g) => g.id === cat)?.label ?? '';
});

function formatHex(cp: number): string {
  return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

function formatCssEscape(cp: number): string {
  return `\\${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

async function copyValue(key: string, value: string) {
  try {
    await navigator.clipboard.writeText(value);
    copiedKey = key;
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copiedKey = null;
    }, 1500);
  } catch {
    // ignored
  }
}

function openGlyph(cp: number) {
  selectedGlyph = cp;
  copiedKey = null;
}

function closeModal() {
  selectedGlyph = null;
  copiedKey = null;
}

function goPrev() {
  if (canGoPrev) {
    selectedGlyph = visibleGlyphs[selectedIndex - 1];
    copiedKey = null;
  }
}

function goNext() {
  if (canGoNext) {
    selectedGlyph = visibleGlyphs[selectedIndex + 1];
    copiedKey = null;
  }
}

const hasVarWeight = $derived(Boolean(variable?.weight));
const sortedWeights = $derived([...weights].sort((a, b) => a - b));
const showWeightSlider = $derived(hasVarWeight || sortedWeights.length > 1);
const staticWeightIndex = $derived.by(() => {
  const idx = sortedWeights.indexOf(previewWeight);
  if (idx >= 0) return idx;
  let closest = 0;
  let minDiff = Number.POSITIVE_INFINITY;
  for (let i = 0; i < sortedWeights.length; i++) {
    const diff = Math.abs(sortedWeights[i] - previewWeight);
    if (diff < minDiff) {
      minDiff = diff;
      closest = i;
    }
  }
  return closest;
});

function handleKeydown(e: KeyboardEvent) {
  if (selectedGlyph === null) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeModal();
    return;
  }
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLTextAreaElement
  ) {
    return;
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    goPrev();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    goNext();
  }
}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if active}
  <div class="space-y-5 {selectedGlyph !== null ? 'pb-80 sm:pb-72' : ''}">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="relative max-w-sm flex-1">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
        />
        <input
          type="search"
          bind:value={glyphSearch}
          placeholder="ค้นหาอักขระหรือรหัส (เช่น ก, 0E01, U+0E01)..."
          class="w-full rounded-xl border border-line bg-surface py-2 pr-3.5 pl-10 text-sm text-ink placeholder-ink-subtle focus:border-line-strong focus:outline-none"
        />
      </div>
      {#if codepoints}
        <span class="text-xs text-ink-muted">
          รองรับทั้งหมด <strong class="text-ink">{codepoints.length}</strong> อักขระ
        </span>
      {/if}
    </div>

    {#if glyphsLoading}
      <div class="min-h-screen py-12 text-center text-sm text-ink-muted">
        กำลังโหลดตารางอักขระ...
      </div>
    {:else if glyphsError}
      <div class="rounded-xl border border-danger-line bg-danger-soft p-4 text-sm text-danger-ink">
        เกิดข้อผิดพลาด: {glyphsError}
      </div>
    {:else if groupedGlyphs.length === 0}
      <div class="py-12 text-center text-sm text-ink-muted">
        ไม่พบอักขระที่ตรงกับคำค้นหา
      </div>
    {:else}
      <div class="space-y-8">
        {#each groupedGlyphs as group}
          <div
            class="space-y-3"
            style="content-visibility: auto; contain-intrinsic-size: auto 300px;"
          >
            <h3 class="text-sm font-semibold text-ink-secondary">
              {group.label}
              <span class="ml-1.5 font-normal text-ink-subtle">({group.items.length})</span>
            </h3>
            <div class="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12">
              {#each group.items as cp}
                <button
                  type="button"
                  onclick={() => openGlyph(cp)}
                  title={formatHex(cp)}
                  class="flex aspect-square flex-col items-center justify-center rounded-xl border transition-colors {selectedGlyph ===
                  cp
                    ? 'border-accent bg-accent-soft text-accent-ink'
                    : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-subtle'}"
                >
                  <span
                    class="text-3xl leading-none"
                    style="font-family: {previewFontFamily}; font-weight: {defaultWeight};"
                  >
                    {String.fromCodePoint(cp)}
                  </span>
                  <span class="mt-1 font-mono text-[10px] text-ink-subtle">
                    {cp.toString(16).toUpperCase().padStart(4, '0')}
                  </span>
                </button>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {/if}

    {#if selectedGlyph !== null}
      {@const char = String.fromCodePoint(selectedGlyph)}
      {@const hexCode = formatHex(selectedGlyph)}
      {@const htmlDec = `&#${selectedGlyph};`}
      {@const htmlHex = `&#x${selectedGlyph.toString(16).toUpperCase()};`}
      {@const cssEscape = formatCssEscape(selectedGlyph)}

      <div
        role="region"
        aria-label="รายละเอียดอักขระ"
        in:fly={{ y: 24, duration: 200, easing: cubicOut }}
        out:fly={{ y: 16, duration: 150, easing: cubicOut }}
        class="pointer-events-none fixed inset-x-0 bottom-0 z-40 sm:px-6 sm:pb-4"
      >
        <div
          class="pointer-events-auto mx-auto w-full max-w-2xl rounded-t-2xl border border-b-0 border-line bg-canvas/95 shadow-2xl backdrop-blur-md sm:rounded-2xl sm:border"
        >
          <!-- Sheet Header -->
          <div
            class="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5"
          >
            <div class="flex min-w-0 items-center gap-2">
              <span class="font-mono text-sm font-semibold text-ink sm:text-base">
                {hexCode}
              </span>
              {#if selectedCategoryLabel}
                <span
                  class="truncate rounded-full bg-surface-muted px-2.5 py-0.5 text-xs text-ink-muted"
                >
                  {selectedCategoryLabel}
                </span>
              {/if}
              {#if selectedIndex >= 0}
                <span class="hidden font-mono text-xs text-ink-subtle sm:inline">
                  · {selectedIndex + 1} / {visibleGlyphs.length}
                </span>
              {/if}
            </div>
            <button
              type="button"
              onclick={closeModal}
              aria-label="ปิดรายละเอียดอักขระ"
              class="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <!-- Sheet Content -->
          <div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:p-5">
            <!-- Large Glyph Specimen Stage -->
            <div
              class="relative flex h-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-subtle sm:h-48 sm:w-48"
            >
              <div
                class="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line"
              ></div>
              <div
                class="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-line"
              ></div>

              <button
                type="button"
                onclick={goPrev}
                disabled={!canGoPrev}
                aria-label="อักขระก่อนหน้า"
                title="อักขระก่อนหน้า (←)"
                class="absolute left-2 z-10 rounded-full border border-line bg-surface/90 p-1.5 text-ink-muted shadow-xs backdrop-blur-xs transition-colors hover:border-line-strong hover:text-ink disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronLeft class="h-4 w-4" />
              </button>

              <span
                class="relative z-0 select-all text-[5.75rem] leading-none text-ink sm:text-[7.25rem]"
                style="font-family: {previewFontFamily}; font-weight: {previewWeight};"
              >
                {char}
              </span>

              <button
                type="button"
                onclick={goNext}
                disabled={!canGoNext}
                aria-label="อักขระถัดไป"
                title="อักขระถัดไป (→)"
                class="absolute right-2 z-10 rounded-full border border-line bg-surface/90 p-1.5 text-ink-muted shadow-xs backdrop-blur-xs transition-colors hover:border-line-strong hover:text-ink disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronRight class="h-4 w-4" />
              </button>

              {#if selectedIndex >= 0}
                <span
                  class="pointer-events-none absolute bottom-1.5 right-2 rounded-full bg-surface/85 px-2 py-0.5 font-mono text-[10px] text-ink-subtle backdrop-blur-xs sm:hidden"
                >
                  {selectedIndex + 1} / {visibleGlyphs.length}
                </span>
              {/if}
            </div>

            <!-- Controls & Copy Details -->
            <div class="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div class="space-y-3">
                {#if showWeightSlider}
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label
                        for="glyph-weight-slider"
                        class="text-xs font-medium text-ink-secondary"
                      >
                        น้ำหนัก
                      </label>
                      <span
                        class="font-mono text-xs font-medium tabular-nums text-ink"
                      >
                        {previewWeight}{!hasVarWeight && weightLabels[previewWeight]
                          ? ` (${weightLabels[previewWeight]})`
                          : ''}
                      </span>
                    </div>
                    {#if hasVarWeight && variable?.weight}
                      <input
                        id="glyph-weight-slider"
                        type="range"
                        min={variable.weight.min}
                        max={variable.weight.max}
                        step="1"
                        bind:value={previewWeight}
                        class="block h-1.5 w-full cursor-pointer accent-primary"
                      />
                    {:else}
                      <input
                        id="glyph-weight-slider"
                        type="range"
                        min="0"
                        max={Math.max(0, sortedWeights.length - 1)}
                        step="1"
                        value={staticWeightIndex}
                        oninput={(e) => {
                          const idx = Number(
                            (e.currentTarget as HTMLInputElement).value,
                          );
                          previewWeight = sortedWeights[idx] ?? defaultWeight;
                        }}
                        class="block h-1.5 w-full cursor-pointer accent-primary"
                      />
                    {/if}
                  </div>
                {/if}

                <div
                  class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-subtle text-xs"
                >
                  <div class="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span class="text-ink-muted">Unicode</span>
                    <button
                      type="button"
                      onclick={() => copyValue('unicode', hexCode)}
                      class="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-ink transition-colors hover:bg-surface-muted"
                    >
                      <span>{hexCode}</span>
                      {#if copiedKey === 'unicode'}
                        <Check class="h-3.5 w-3.5 text-success" />
                      {:else}
                        <Copy class="h-3.5 w-3.5 text-ink-subtle" />
                      {/if}
                    </button>
                  </div>

                  <div class="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span class="text-ink-muted">HTML</span>
                    <div class="flex items-center gap-1">
                      <button
                        type="button"
                        onclick={() => copyValue('html-dec', htmlDec)}
                        class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-ink transition-colors hover:bg-surface-muted"
                      >
                        <span>{htmlDec}</span>
                        {#if copiedKey === 'html-dec'}
                          <Check class="h-3.5 w-3.5 text-success" />
                        {:else}
                          <Copy class="h-3.5 w-3.5 text-ink-subtle" />
                        {/if}
                      </button>
                      <span class="text-ink-subtle">/</span>
                      <button
                        type="button"
                        onclick={() => copyValue('html-hex', htmlHex)}
                        class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-ink transition-colors hover:bg-surface-muted"
                      >
                        <span>{htmlHex}</span>
                        {#if copiedKey === 'html-hex'}
                          <Check class="h-3.5 w-3.5 text-success" />
                        {:else}
                          <Copy class="h-3.5 w-3.5 text-ink-subtle" />
                        {/if}
                      </button>
                    </div>
                  </div>

                  <div class="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span class="text-ink-muted">CSS</span>
                    <button
                      type="button"
                      onclick={() => copyValue('css', cssEscape)}
                      class="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-ink transition-colors hover:bg-surface-muted"
                    >
                      <span>{cssEscape}</span>
                      {#if copiedKey === 'css'}
                        <Check class="h-3.5 w-3.5 text-success" />
                      {:else}
                        <Copy class="h-3.5 w-3.5 text-ink-subtle" />
                      {/if}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onclick={() => copyValue('char', char)}
                class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
              >
                {#if copiedKey === 'char'}
                  <Check class="h-4 w-4 text-success" />
                  <span>คัดลอกตัวอักษร "{char}" แล้ว</span>
                {:else}
                  <Copy class="h-4 w-4" />
                  <span>คัดลอกตัวอักษร</span>
                {/if}
              </button>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
{/if}
