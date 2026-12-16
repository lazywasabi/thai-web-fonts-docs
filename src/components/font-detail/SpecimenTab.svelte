<script lang="ts">
import { RotateCcw, Shuffle } from '@lucide/svelte';
import { onMount } from 'svelte';
import {
  getPreviewPresetText,
  getRandomThai,
  isPresetRandomizable,
  loadStoredPreview,
  PREVIEW_THAI,
  type PreviewPresetId,
  type PreviewPresetSelection,
  saveStoredPreview,
} from '../../lib/preview-texts';
import PreviewPresetDropdown from '../PreviewPresetDropdown.svelte';

interface Props {
  weights: number[];
  defaultWeight: number;
  variable?: {
    weight?: { min: number; max: number };
    width?: { min: number; max: number };
    only?: boolean;
  };
  weightLabels: Record<number, string>;
  previewFontFamily: string;
}

let {
  weights,
  defaultWeight,
  variable,
  weightLabels,
  previewFontFamily,
}: Props = $props();

const DEFAULT_SPECIMEN = PREVIEW_THAI[0];
const WATERFALL_SIZES = [48, 36, 24, 18, 14];

let selectedPreset = $state<PreviewPresetSelection>('thai');
let specimenText = $state('');
let specimenSize = $state(42);
let specimenWeight = $state(defaultWeight);
let renderedWeight = $state(defaultWeight);
let specimenWidth = $state(100);
let initializedStorage = $state(false);
let visibleWeights = $state<Record<number, boolean>>({});
const loadedStaticWeights = new Set<number>([defaultWeight]);
let prefetchedStaticWeights = false;
let weightRequestId = 0;

function prefetchStaticWeights() {
  if (
    prefetchedStaticWeights ||
    hasVarWeight ||
    typeof document === 'undefined'
  ) {
    return;
  }
  prefetchedStaticWeights = true;
  for (const w of sortedWeights) {
    if (loadedStaticWeights.has(w)) continue;
    document.fonts
      ?.load(`${w} 16px ${previewFontFamily}`)
      .then(() => {
        loadedStaticWeights.add(w);
      })
      .catch(() => {});
  }
}

$effect(() => {
  const targetWeight = specimenWeight;
  if (hasVarWeight || loadedStaticWeights.has(targetWeight)) {
    renderedWeight = targetWeight;
    return;
  }
  if (typeof document === 'undefined' || !document.fonts?.load) {
    renderedWeight = targetWeight;
    return;
  }
  const reqId = ++weightRequestId;
  document.fonts
    .load(`${targetWeight} 16px ${previewFontFamily}`)
    .then(() => {
      loadedStaticWeights.add(targetWeight);
      if (reqId === weightRequestId) {
        renderedWeight = targetWeight;
      }
    })
    .catch(() => {
      if (reqId === weightRequestId) {
        renderedWeight = targetWeight;
      }
    });
});

function observeWeightRow(node: HTMLElement, weight: number) {
  if (hasVarWeight || weight === defaultWeight || visibleWeights[weight]) {
    return {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleWeights = { ...visibleWeights, [weight]: true };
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
let initialUnmodifiedState: {
  preset: PreviewPresetSelection;
  text: string;
} | null = null;

const hasVarWeight = $derived(Boolean(variable?.weight));
const hasVarWidth = $derived(Boolean(variable?.width));
const sortedWeights = $derived([...weights].sort((a, b) => a - b));
const staticWeightIndex = $derived.by(() => {
  const idx = sortedWeights.indexOf(specimenWeight);
  return Math.max(idx, 0);
});
const canShufflePreset = $derived(isPresetRandomizable(selectedPreset));
const singleLineSpecimen = $derived(
  !initializedStorage
    ? ''
    : specimenText.replace(/[\r\n]+/g, ' ').trim() || DEFAULT_SPECIMEN,
);

function handlePresetSelect(presetId: PreviewPresetId) {
  selectedPreset = presetId;
  specimenText = getPreviewPresetText(presetId, specimenText);
}

function handleShuffleSpecimen() {
  if (selectedPreset === 'custom' || !isPresetRandomizable(selectedPreset))
    return;
  specimenText = getPreviewPresetText(selectedPreset, specimenText);
}

$effect(() => {
  if (!initializedStorage) return;
  const preset = selectedPreset;
  const text = specimenText;
  if (
    initialUnmodifiedState !== null &&
    preset === initialUnmodifiedState.preset &&
    text === initialUnmodifiedState.text
  ) {
    return;
  }
  initialUnmodifiedState = null;
  saveStoredPreview({ preset, text });
});

onMount(() => {
  const stored = loadStoredPreview();
  if (stored) {
    selectedPreset = stored.preset;
    specimenText = stored.text;
  } else {
    const initialText = getRandomThai();
    initialUnmodifiedState = { preset: 'thai', text: initialText };
    specimenText = initialText;
  }
  initializedStorage = true;
});
</script>

<div class="space-y-8">
  <!-- Controls -->
  <div
    class="flex flex-col gap-5 rounded-2xl border border-line bg-surface-subtle/70 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8"
  >
    <div
      class="grid flex-1 gap-5 sm:grid-cols-2 {hasVarWidth
        ? 'lg:grid-cols-3'
        : 'lg:grid-cols-2'}"
    >
      <!-- Font Size -->
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label
            for="spec-size"
            class="text-sm font-medium text-ink-secondary"
          >
            ขนาด
          </label>
          <span class="font-mono text-sm font-medium tabular-nums text-ink">
            {specimenSize}px
          </span>
        </div>
        <input
          id="spec-size"
          type="range"
          min="12"
          max="120"
          step="1"
          bind:value={specimenSize}
          class="block h-1.5 w-full cursor-pointer accent-primary"
        />
      </div>

      <!-- Weight -->
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label
            for="spec-weight"
            class="text-sm font-medium text-ink-secondary"
          >
            น้ำหนัก
          </label>
          <span
            title={!hasVarWeight ? (weightLabels[specimenWeight] ?? String(specimenWeight)) : undefined}
            class="font-mono text-sm font-medium tabular-nums text-ink"
          >
            {specimenWeight}
          </span>
        </div>
        {#if hasVarWeight && variable?.weight}
          <input
            id="spec-weight"
            type="range"
            min={variable.weight.min}
            max={variable.weight.max}
            step="1"
            bind:value={specimenWeight}
            class="block h-1.5 w-full cursor-pointer accent-primary"
          />
        {:else}
          <input
            id="spec-weight"
            type="range"
            min="0"
            max={Math.max(0, sortedWeights.length - 1)}
            step="1"
            disabled={sortedWeights.length <= 1}
            value={staticWeightIndex}
            onpointerdown={prefetchStaticWeights}
            onfocus={prefetchStaticWeights}
            oninput={(e) => {
              const idx = Number((e.currentTarget as HTMLInputElement).value);
              specimenWeight = sortedWeights[idx] ?? defaultWeight;
            }}
            class="block h-1.5 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
        {/if}
      </div>

      <!-- Variable Width (if supported) -->
      {#if hasVarWidth && variable?.width}
        <div class="space-y-2 sm:col-span-2 lg:col-span-1">
          <div class="flex items-center justify-between gap-2">
            <label
              for="spec-width"
              class="text-sm font-medium text-ink-secondary"
            >
              ความกว้าง
            </label>
            <span class="font-mono text-sm font-medium tabular-nums text-ink">
              {specimenWidth}%
            </span>
          </div>
          <input
            id="spec-width"
            type="range"
            min={variable.width.min}
            max={variable.width.max}
            step="0.5"
            bind:value={specimenWidth}
            class="block h-1.5 w-full cursor-pointer accent-primary"
          />
        </div>
      {/if}
    </div>

    <div class="flex w-full items-center justify-end gap-2 lg:w-auto lg:shrink-0">
      <PreviewPresetDropdown
        value={selectedPreset}
        onSelect={handlePresetSelect}
        variant="button"
        align="right"
      />
      <button
        type="button"
        onclick={handleShuffleSpecimen}
        disabled={!canShufflePreset}
        title={canShufflePreset ? 'สุ่มข้อความตัวอย่าง' : 'ชุดข้อความนี้ไม่สามารถสุ่มได้'}
        class="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface disabled:hover:text-ink-secondary"
      >
        <Shuffle class="h-3.5 w-3.5 shrink-0" />
        <span>สุ่ม</span>
      </button>
      <button
        type="button"
        onclick={() => {
          specimenSize = 42;
          specimenWeight = defaultWeight;
          specimenWidth = 100;
        }}
        class="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <RotateCcw class="h-3.5 w-3.5 shrink-0" />
        <span>รีเซ็ต</span>
      </button>
    </div>
  </div>

  <!-- Editable Specimen Box -->
  <div class="rounded-2xl border border-line bg-surface p-5 sm:p-6">
    <textarea
      bind:value={specimenText}
      oninput={() => (selectedPreset = 'custom')}
      rows="4"
      spellcheck={false}
      aria-label="ทดลองพิมพ์ข้อความ"
      class="min-h-48 max-h-[40rem] w-full resize-y bg-transparent py-[0.25em] text-ink placeholder-ink-subtle focus:outline-none"
      style="font-family: {previewFontFamily}; font-size: {specimenSize}px; font-weight: {renderedWeight}; font-stretch: {hasVarWidth ? `${specimenWidth}%` : 'normal'}; line-height: 1.7;"
    ></textarea>
  </div>

  <!-- Waterfall & Weights -->
  <div class="space-y-4">
    <h3 class="text-base font-semibold text-ink">
      เปรียบเทียบขนาด
    </h3>
    <div class="divide-y divide-line rounded-2xl border border-line bg-surface">
      {#each WATERFALL_SIZES as sz}
        <div class="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6">
          <span class="w-14 shrink-0 font-mono text-xs text-ink-subtle">{sz}px</span>
          <p
            class="min-w-0 flex-1 truncate py-[0.25em] text-ink"
            style="font-family: {previewFontFamily}; font-size: {sz}px; font-weight: {renderedWeight}; font-stretch: {hasVarWidth ? `${specimenWidth}%` : 'normal'}; line-height: 1.7;"
          >
            {singleLineSpecimen || '\u00A0'}
          </p>
        </div>
      {/each}
    </div>
  </div>

  {#if weights.length > 1}
    <div class="space-y-4">
      <h3 class="text-base font-semibold text-ink">
        เปรียบเทียบน้ำหนัก ({weights.length} น้ำหนัก)
      </h3>
      <div class="divide-y divide-line rounded-2xl border border-line bg-surface">
        {#each weights as w}
          {@const shouldLoadWeight =
            hasVarWeight || w === defaultWeight || Boolean(visibleWeights[w])}
          <div
            use:observeWeightRow={w}
            class="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6"
          >
            <span class="w-32 shrink-0 text-xs font-medium text-ink-muted">
              {weightLabels[w] ?? w} ({w})
            </span>
            <p
              class="min-w-0 flex-1 truncate py-[0.25em] text-2xl text-ink"
              style="{shouldLoadWeight ? `font-family: ${previewFontFamily}; ` : ''}font-weight: {w}; font-stretch: {hasVarWidth ? `${specimenWidth}%` : 'normal'}; line-height: 1.7;"
            >
              {singleLineSpecimen || '\u00A0'}
            </p>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>
