<script lang="ts">
import {
  BookOpen,
  PenLine,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
} from '@lucide/svelte';
import { onMount, untrack } from 'svelte';
import { type Locale, UI_TEXT } from '../../i18n/ui';
import {
  type ArticleLanguage,
  emitLivePreviewText,
  getArticleText,
  getPreviewPresetText,
  getRandomThai,
  isPresetRandomizable,
  loadStoredPreview,
  PREVIEW_THAI,
  type PreviewPresetSelection,
  saveStoredPreview,
} from '../../lib/preview-texts';
import ArticleLanguageDropdown from '../ArticleLanguageDropdown.svelte';
import BottomSheet from '../BottomSheet.svelte';
import PreviewPresetDropdown from '../PreviewPresetDropdown.svelte';
import RangeSlider from '../RangeSlider.svelte';
import SegmentedToggle, { type ToggleOption } from '../SegmentedToggle.svelte';
import WeightSlider from '../WeightSlider.svelte';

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
  locale?: Locale;
}

let {
  weights,
  defaultWeight,
  variable,
  weightLabels,
  previewFontFamily,
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].specimen);

type SpecimenMode = 'editor' | 'article';

const DEFAULT_SPECIMEN = PREVIEW_THAI[0];
const WATERFALL_SIZES = [48, 36, 24, 16, 12];
const DEFAULT_EDITOR_SIZE = 42;
const DEFAULT_EDITOR_LINE_HEIGHT = 1.7;
const DEFAULT_ARTICLE_SIZE = 18;
const DEFAULT_ARTICLE_LINE_HEIGHT = 1.6;

const MODE_OPTIONS = $derived<ToggleOption<SpecimenMode>[]>([
  { value: 'editor', label: t.modeEditor, icon: PenLine },
  { value: 'article', label: t.modeArticle, icon: BookOpen },
]);

let activeMode = $state<SpecimenMode>('editor');

// Editor mode state
let selectedPreset = $state<PreviewPresetSelection>('thai');
let specimenText = $state('');
let customText = $state('');
let editorSize = $state(DEFAULT_EDITOR_SIZE);
let editorWeight = $derived(defaultWeight);
let editorLineHeight = $state(DEFAULT_EDITOR_LINE_HEIGHT);
let editorWidth = $state(100);

// Article mode state
let articleLanguage = $state<ArticleLanguage>('thai');
let articleText = $state(getArticleText('thai'));
let articleSize = $state(DEFAULT_ARTICLE_SIZE);
let articleWeight = $derived(defaultWeight);
let articleLineHeight = $state(DEFAULT_ARTICLE_LINE_HEIGHT);
let articleWidth = $state(100);

let renderedWeight = $derived(defaultWeight);
let specimenTextarea = $state<HTMLTextAreaElement | null>(null);
let mobileSheetOpen = $state(false);
let initializedStorage = $state(false);
let visibleWeights = $state<Record<number, boolean>>({});
const loadedStaticWeights = new Set<number>([untrack(() => defaultWeight)]);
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
  const targetWeight = activeWeight;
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

function observeWeightRow(weight: number) {
  return (node: HTMLElement) => {
    if (hasVarWeight || weight === defaultWeight || visibleWeights[weight]) {
      return;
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
    return () => {
      observer.disconnect();
    };
  };
}
let initialUnmodifiedState: {
  preset: PreviewPresetSelection;
  text: string;
} | null = null;

const hasVarWeight = $derived(Boolean(variable?.weight));
const hasVarWidth = $derived(Boolean(variable?.width));
const sortedWeights = $derived([...weights].sort((a, b) => a - b));
const activeWeight = $derived(
  activeMode === 'article' ? articleWeight : editorWeight,
);
const activeWidth = $derived(
  activeMode === 'article' ? articleWidth : editorWidth,
);
const canShufflePreset = $derived(
  activeMode === 'editor' && isPresetRandomizable(selectedPreset),
);
const articleParagraphs = $derived(
  articleText.split('\n\n').filter((p) => p.trim() !== ''),
);
const singleLineSpecimen = $derived(
  !initializedStorage
    ? ''
    : specimenText.replace(/[\r\n]+/g, ' ').trim() || DEFAULT_SPECIMEN,
);

function handlePresetSelect(presetId: PreviewPresetSelection) {
  if (presetId === 'custom') {
    selectedPreset = 'custom';
    if (customText !== '') {
      specimenText = customText;
    } else {
      specimenText = '';
      queueMicrotask(() => specimenTextarea?.focus());
    }
    return;
  }
  selectedPreset = presetId;
  specimenText = getPreviewPresetText(presetId, specimenText);
}

function handleArticleLanguageChange(lang: ArticleLanguage) {
  articleLanguage = lang;
  articleText = getArticleText(lang);
}

function handleShuffleSpecimen() {
  if (
    activeMode !== 'editor' ||
    selectedPreset === 'custom' ||
    !isPresetRandomizable(selectedPreset)
  ) {
    return;
  }
  specimenText = getPreviewPresetText(selectedPreset, specimenText);
}

function handleReset() {
  if (activeMode === 'article') {
    articleSize = DEFAULT_ARTICLE_SIZE;
    articleWeight = defaultWeight;
    articleLineHeight = DEFAULT_ARTICLE_LINE_HEIGHT;
    articleWidth = 100;
  } else {
    editorSize = DEFAULT_EDITOR_SIZE;
    editorWeight = defaultWeight;
    editorLineHeight = DEFAULT_EDITOR_LINE_HEIGHT;
    editorWidth = 100;
  }
}

$effect(() => {
  if (!initializedStorage) return;
  emitLivePreviewText(singleLineSpecimen);
});

$effect(() => {
  if (!initializedStorage) return;
  const preset = selectedPreset;
  const text = specimenText;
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

function syncTextareaHeight(el: HTMLTextAreaElement) {
  const prevScrollTop = el.scrollTop;
  const parent = el.parentElement;
  const prevParentMinHeight = parent?.style.minHeight ?? '';

  if (parent) {
    parent.style.minHeight = `${parent.offsetHeight}px`;
  }
  el.style.height = '0px';
  const contentHeight = el.scrollHeight;
  el.style.height = `${contentHeight}px`;
  if (parent) {
    parent.style.minHeight = prevParentMinHeight;
  }

  const computedMaxHeight = Number.parseFloat(getComputedStyle(el).maxHeight);
  const isOverflowing =
    Number.isFinite(computedMaxHeight) && contentHeight > computedMaxHeight + 1;
  el.style.overflowY = isOverflowing ? 'auto' : 'hidden';

  if (isOverflowing) {
    el.scrollTop = prevScrollTop;
  }
}

$effect(() => {
  const el = specimenTextarea;
  if (!el) return;
  void specimenText;
  void editorSize;
  void editorLineHeight;
  void editorWidth;
  void renderedWeight;
  void previewFontFamily;
  syncTextareaHeight(el);
});

$effect(() => {
  const el = specimenTextarea;
  if (!el) return;

  let lastWidth = el.clientWidth;
  const ro = new ResizeObserver(() => {
    const width = el.clientWidth;
    if (width === 0 || width === lastWidth) return;
    lastWidth = width;
    syncTextareaHeight(el);
  });
  ro.observe(el);

  let cancelled = false;
  document.fonts?.ready.then(() => {
    if (!cancelled) {
      syncTextareaHeight(el);
    }
  });

  return () => {
    cancelled = true;
    ro.disconnect();
  };
});

onMount(() => {
  const stored = loadStoredPreview();
  if (stored) {
    selectedPreset = stored.preset;
    specimenText = stored.text;
    customText =
      stored.customText ?? (stored.preset === 'custom' ? stored.text : '');
  } else {
    const initialText = getRandomThai();
    initialUnmodifiedState = { preset: 'thai', text: initialText };
    specimenText = initialText;
  }
  initializedStorage = true;
});
</script>

{#snippet formatSliders(idPrefix: string, sliderSize: 'sm' | 'md')}
  {#if activeMode === 'editor'}
    <!-- Editor Font Size (12-120px) -->
    <RangeSlider
      id="{idPrefix}-size"
      label={t.size}
      size={sliderSize}
      bind:value={editorSize}
      displayValue={`${editorSize}px`}
      min={12}
      max={120}
    />

    <!-- Editor Weight -->
    <WeightSlider
      {locale}
      id="{idPrefix}-weight"
      size={sliderSize}
      bind:value={editorWeight}
      {weights}
      {defaultWeight}
      variableWeight={variable?.weight}
      {weightLabels}
      onPrefetchStatic={prefetchStaticWeights}
    />

    <!-- Editor Variable Width (paired next to Weight) -->
    {#if hasVarWidth && variable?.width}
      <RangeSlider
        id="{idPrefix}-width"
        label={t.width}
        size={sliderSize}
        bind:value={editorWidth}
        displayValue={`${editorWidth}%`}
        min={variable.width.min}
        max={variable.width.max}
        step={0.5}
      />
    {/if}

    <!-- Editor Line Height -->
    <RangeSlider
      id="{idPrefix}-line-height"
      label={t.lineHeight}
      size={sliderSize}
      bind:value={editorLineHeight}
      displayValue={editorLineHeight.toFixed(2)}
      min={1.0}
      max={2.5}
      step={0.05}
    />
  {:else}
    <!-- Article Font Size (12-36px) -->
    <RangeSlider
      id="{idPrefix}-article-size"
      label={t.size}
      size={sliderSize}
      bind:value={articleSize}
      displayValue={`${articleSize}px`}
      min={12}
      max={36}
    />

    <!-- Article Weight -->
    <WeightSlider
      {locale}
      id="{idPrefix}-article-weight"
      size={sliderSize}
      bind:value={articleWeight}
      {weights}
      {defaultWeight}
      variableWeight={variable?.weight}
      {weightLabels}
      onPrefetchStatic={prefetchStaticWeights}
    />

    <!-- Article Variable Width (paired next to Weight) -->
    {#if hasVarWidth && variable?.width}
      <RangeSlider
        id="{idPrefix}-article-width"
        label={t.width}
        size={sliderSize}
        bind:value={articleWidth}
        displayValue={`${articleWidth}%`}
        min={variable.width.min}
        max={variable.width.max}
        step={0.5}
      />
    {/if}

    <!-- Article Line Height -->
    <RangeSlider
      id="{idPrefix}-article-line-height"
      label={t.lineHeight}
      size={sliderSize}
      bind:value={articleLineHeight}
      displayValue={articleLineHeight.toFixed(2)}
      min={1.0}
      max={2.5}
      step={0.05}
    />
  {/if}
{/snippet}

<div class="space-y-8">
  <!-- Unified Interactive Specimen Card -->
  <div class="rounded-2xl border border-line bg-surface">
    <!-- Toolbar -->
    <div class="rounded-t-2xl border-b border-line bg-surface-subtle/70">
      <!-- Mobile Toolbar (< md) -->
      <div class="md:hidden">
        <!-- Mobile Row 1: Mode Toggle -->
        <div class="flex items-center px-3.5 py-2.5">
          <SegmentedToggle
            options={MODE_OPTIONS}
            bind:value={activeMode}
            size="xs"
            rounded="lg"
            bordered={true}
            class="h-8"
            ariaLabel={t.modeAriaLabel}
          />
        </div>

        <!-- Mobile Row 2: Preset/Language + Shuffle on Left, Format Sheet Trigger on Right -->
        <div
          class="flex items-center justify-between gap-2 border-t border-line/70 px-3.5 py-2"
        >
          <div class="flex min-w-0 items-center gap-1.5">
            {#if activeMode === 'editor'}
              <PreviewPresetDropdown
                {locale}
                value={selectedPreset}
                onSelect={handlePresetSelect}
                variant="button"
                align="left"
              />
              <button
                type="button"
                onclick={handleShuffleSpecimen}
                disabled={!canShufflePreset}
                aria-label={t.shuffleTitle}
                title={canShufflePreset
                  ? t.shuffleTitle
                  : t.shuffleDisabledTitle}
                class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface disabled:hover:text-ink-secondary dark:border-line-strong dark:bg-surface-muted dark:hover:bg-surface-emphasis dark:disabled:hover:bg-surface-muted"
              >
                <Shuffle class="h-3.5 w-3.5" />
              </button>
            {:else}
              <ArticleLanguageDropdown
                {locale}
                value={articleLanguage}
                onSelect={handleArticleLanguageChange}
                align="left"
              />
            {/if}
          </div>

          <button
            type="button"
            onclick={() => (mobileSheetOpen = true)}
            aria-expanded={mobileSheetOpen}
            aria-controls="specimen-format-sheet"
            class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:border-line-strong dark:bg-surface-muted dark:hover:bg-surface-emphasis"
          >
            <SlidersHorizontal class="h-3.5 w-3.5 shrink-0" />
            <span>{t.format}</span>
          </button>
        </div>
      </div>

      <!-- Desktop Toolbar (md+) -->
      <div class="hidden md:block">
        <!-- Top Row: Mode Switcher + Content Controls (Preset/Language + Shuffle) -->
        <div class="flex items-center justify-between gap-3 px-5 py-3">
          <SegmentedToggle
            options={MODE_OPTIONS}
            bind:value={activeMode}
            size="sm"
            rounded="lg"
            bordered={true}
            class="h-9"
            ariaLabel={t.modeAriaLabel}
          />

          <div class="flex items-center gap-1.5">
            {#if activeMode === 'editor'}
              <PreviewPresetDropdown
                {locale}
                value={selectedPreset}
                onSelect={handlePresetSelect}
                variant="button"
                align="right"
              />
              <button
                type="button"
                onclick={handleShuffleSpecimen}
                disabled={!canShufflePreset}
                title={canShufflePreset
                  ? t.shuffleTitle
                  : t.shuffleDisabledTitle}
                class="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface disabled:hover:text-ink-secondary dark:border-line-strong dark:bg-surface-muted dark:hover:bg-surface-emphasis dark:disabled:hover:bg-surface-muted"
              >
                <Shuffle class="h-3.5 w-3.5 shrink-0" />
                <span>{t.shuffle}</span>
              </button>
            {:else}
              <ArticleLanguageDropdown
                {locale}
                value={articleLanguage}
                onSelect={handleArticleLanguageChange}
                align="right"
              />
            {/if}
          </div>
        </div>

        <!-- Sliders Row + Reset -->
        <div
          class="flex items-center gap-6 border-t border-line/70 px-5 py-3.5"
        >
          <div
            class="grid flex-1 gap-x-6 gap-y-3 {hasVarWidth
              ? 'grid-cols-4'
              : 'grid-cols-3'}"
          >
            {@render formatSliders('desktop', 'sm')}
          </div>

          <button
            type="button"
            onclick={handleReset}
            title={t.resetTitle}
            class="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:border-line-strong dark:bg-surface-muted dark:hover:bg-surface-emphasis"
          >
            <RotateCcw class="h-3.5 w-3.5 shrink-0" />
            <span>{t.reset}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Content Canvas -->
    {#if activeMode === 'editor'}
      <textarea
        bind:this={specimenTextarea}
        bind:value={specimenText}
        oninput={() => {
          selectedPreset = 'custom';
          customText = specimenText;
        }}
        rows="1"
        spellcheck={false}
        aria-label={t.textareaAriaLabel}
        placeholder={t.textareaPlaceholder}
        class="block min-h-48 max-h-[calc(100svh-11rem)] w-full resize-none overflow-y-hidden rounded-b-2xl scroll-py-4 bg-transparent p-4 text-ink placeholder-ink-subtle focus:outline-none [scrollbar-color:var(--color-line-strong)_transparent] [scrollbar-width:thin] sm:scroll-py-6 sm:p-6 md:max-h-[calc(100svh-12rem)] lg:scroll-py-7 lg:p-7"
        style="font-family: {previewFontFamily}; font-size: {editorSize}px; font-weight: {renderedWeight}; font-stretch: {hasVarWidth ? `${editorWidth}%` : 'normal'}; line-height: {editorLineHeight};"
      ></textarea>
    {:else}
      <div class="rounded-b-2xl px-5 py-7 sm:px-8 sm:py-10">
        <article
          class="mx-auto max-w-2xl space-y-[1.15em] text-ink"
          style="font-family: {previewFontFamily}; font-size: {articleSize}px; font-weight: {renderedWeight}; font-stretch: {hasVarWidth ? `${articleWidth}%` : 'normal'}; line-height: {articleLineHeight};"
        >
          {#each articleParagraphs as paragraph}
            <p>{paragraph}</p>
          {/each}
        </article>
      </div>
    {/if}
  </div>

  <!-- Waterfall & Weights -->
  <div class="space-y-4">
    <h3 class="text-base font-semibold text-ink">
      {t.waterfallTitle}
    </h3>
    <div class="divide-y divide-line rounded-2xl border border-line bg-surface">
      {#each WATERFALL_SIZES as sz}
        <div class="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6">
          <span class="w-14 shrink-0 font-mono text-xs text-ink-subtle">{sz}px</span>
          <p
            class="min-w-0 flex-1 truncate py-[0.25em] text-ink"
            style="font-family: {previewFontFamily}; font-size: {sz}px; font-weight: {renderedWeight}; font-stretch: {hasVarWidth ? `${activeWidth}%` : 'normal'}; line-height: 1.7;"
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
        {t.weightsTitle(weights.length)}
      </h3>
      <div class="divide-y divide-line rounded-2xl border border-line bg-surface">
        {#each weights as w}
          {const shouldLoadWeight = $derived(
            hasVarWeight || w === defaultWeight || Boolean(visibleWeights[w]),
          )}
          <div
            {@attach observeWeightRow(w)}
            class="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6"
          >
            <span class="w-32 shrink-0 text-xs font-medium text-ink-muted">
              {weightLabels[w] ?? w} ({w})
            </span>
            <p
              class="min-w-0 flex-1 truncate py-[0.25em] text-2xl text-ink"
              style="{shouldLoadWeight ? `font-family: ${previewFontFamily}; ` : ''}font-weight: {w}; font-stretch: {hasVarWidth ? `${activeWidth}%` : 'normal'}; line-height: 1.7;"
            >
              {singleLineSpecimen || '\u00A0'}
            </p>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>

<!-- Mobile Format Bottom Sheet (< md) -->
<BottomSheet
  {locale}
  open={mobileSheetOpen}
  onClose={() => (mobileSheetOpen = false)}
  id="specimen-format-sheet"
  variant="floating"
  mobileOnly={true}
  ariaLabel={t.formatAriaLabel}
  closeAriaLabel={t.closeFormat}
  bodyClass="max-h-[65vh] space-y-4 overflow-y-auto px-5 pt-5 pb-7"
>
  {#snippet header()}
    <span class="text-sm font-semibold text-ink">{t.format}</span>
    <span
      class="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
    >
      {activeMode === 'article' ? t.modeArticle : t.modeEditor}
    </span>
  {/snippet}

  {#snippet headerActions()}
    <button
      type="button"
      onclick={handleReset}
      class="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:border-line-strong dark:bg-surface-muted dark:hover:bg-surface-emphasis"
    >
      <RotateCcw class="h-3 w-3 shrink-0" />
      <span>{t.reset}</span>
    </button>
  {/snippet}

  {@render formatSliders('mobile', 'md')}
</BottomSheet>
