<script lang="ts">
import { ChevronLeft, ChevronRight, Search } from '@lucide/svelte';
import { type Locale, UI_TEXT } from '../../i18n/ui';
import BottomSheet from '../BottomSheet.svelte';
import CopyButton from '../CopyButton.svelte';
import WeightSlider from '../WeightSlider.svelte';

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
  locale?: Locale;
}

let {
  namespace,
  weights,
  defaultWeight,
  variable,
  weightLabels,
  previewFontFamily,
  active,
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].glyphs);

type GroupId = keyof typeof UI_TEXT.th.glyphs.groups;

interface GlyphGroup {
  id: GroupId;
  label: string;
  items: number[];
}

const GROUP_IDS: GroupId[] = [
  'thai',
  'latin',
  'numbers',
  'punctuation',
  'latin-ext',
  'symbols',
  'other',
];

let glyphsLoading = $state(false);
let glyphsError = $state<string | null>(null);
let codepoints = $state<number[] | null>(null);
let glyphSearch = $state('');
let selectedGlyph = $state<number | null>(null);
let previewWeight = $derived(defaultWeight);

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
    glyphsError = err instanceof Error ? err.message : t.loadErrorFallback;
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

  return GROUP_IDS.filter((id) => buckets[id]?.length).map((id) => ({
    id,
    label: t.groups[id],
    items: buckets[id],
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
  const cat = getUnicodeCategory(selectedGlyph) as GroupId;
  return t.groups[cat] ?? '';
});

function formatHex(cp: number): string {
  return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

function formatCssEscape(cp: number): string {
  return `\\${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

function openGlyph(cp: number) {
  selectedGlyph = cp;
}

function closeModal() {
  selectedGlyph = null;
}

function goPrev() {
  if (canGoPrev) {
    selectedGlyph = visibleGlyphs[selectedIndex - 1];
  }
}

function goNext() {
  if (canGoNext) {
    selectedGlyph = visibleGlyphs[selectedIndex + 1];
  }
}

const hasVarWeight = $derived(Boolean(variable?.weight));
const sortedWeights = $derived([...weights].sort((a, b) => a - b));
const showWeightSlider = $derived(hasVarWeight || sortedWeights.length > 1);

function handleKeydown(e: KeyboardEvent) {
  if (selectedGlyph === null) return;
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
          placeholder={t.searchPlaceholder}
          class="w-full rounded-xl border border-line bg-surface py-2 pr-3.5 pl-10 text-sm text-ink placeholder-ink-subtle focus:border-line-strong focus:outline-none"
        />
      </div>
      {#if codepoints}
        <span class="text-xs text-ink-muted">
          {t.totalCountPrefix} <strong class="text-ink">{codepoints.length}</strong> {t.totalCountSuffix}
        </span>
      {/if}
    </div>

    {#if glyphsLoading}
      <div class="min-h-screen py-12 text-center text-sm text-ink-muted">
        {t.loading}
      </div>
    {:else if glyphsError}
      <div class="rounded-xl border border-danger-line bg-danger-soft p-4 text-sm text-danger-ink">
        {t.errorPrefix} {glyphsError}
      </div>
    {:else if groupedGlyphs.length === 0}
      <div class="py-12 text-center text-sm text-ink-muted">
        {t.empty}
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
      {const char = $derived(String.fromCodePoint(selectedGlyph))}
      {const hexCode = $derived(formatHex(selectedGlyph))}
      {const htmlDec = $derived(`&#${selectedGlyph};`)}
      {const htmlHex = $derived(`&#x${selectedGlyph.toString(16).toUpperCase()};`)}
      {const cssEscape = $derived(formatCssEscape(selectedGlyph))}

      <BottomSheet
        {locale}
        open={true}
        onClose={closeModal}
        variant="floating"
        ariaLabel={t.detailAriaLabel}
        closeAriaLabel={t.closeDetailAriaLabel}
        bodyClass="flex flex-col gap-4 p-4 pb-5 sm:flex-row sm:items-stretch sm:p-5"
      >
        {#snippet header()}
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
        {/snippet}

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
                aria-label={t.prevGlyph}
                title={`${t.prevGlyph} (←)`}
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
                aria-label={t.nextGlyph}
                title={`${t.nextGlyph} (→)`}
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
                  <WeightSlider
                    {locale}
                    id="glyph-weight-slider"
                    bind:value={previewWeight}
                    {weights}
                    {defaultWeight}
                    variableWeight={variable?.weight}
                    {weightLabels}
                    showLabelInValue
                    size="sm"
                  />
                {/if}

                <div
                  class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-subtle text-xs"
                >
                  <div class="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span class="text-ink-muted">Unicode</span>
                    <CopyButton
                      value={hexCode}
                      label={hexCode}
                      iconFirst={false}
                      variant="inline"
                    />
                  </div>

                  <div class="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span class="text-ink-muted">HTML</span>
                    <div class="flex items-center gap-1">
                      <CopyButton
                        value={htmlDec}
                        label={htmlDec}
                        iconFirst={false}
                        variant="inline"
                        class="gap-1"
                      />
                      <span class="text-ink-subtle">/</span>
                      <CopyButton
                        value={htmlHex}
                        label={htmlHex}
                        iconFirst={false}
                        variant="inline"
                        class="gap-1"
                      />
                    </div>
                  </div>

                  <div class="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span class="text-ink-muted">CSS</span>
                    <CopyButton
                      value={cssEscape}
                      label={cssEscape}
                      iconFirst={false}
                      variant="inline"
                    />
                  </div>
                </div>
              </div>

              <CopyButton
                value={char}
                label={t.copyChar}
                copiedLabel={t.copiedChar(char)}
                variant="primary"
              />
            </div>
      </BottomSheet>
    {/if}
  </div>
{/if}
