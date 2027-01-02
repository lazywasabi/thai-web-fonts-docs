<script lang="ts">
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Heading1,
  Heading2,
  Italic,
  ListRestart,
  MessageSquareQuote,
  Pilcrow,
  RotateCcw,
} from '@lucide/svelte';
import { type Locale, UI_TEXT } from '../../i18n/ui';
import { MISANS_WEIGHT_NAMES, WEIGHT_NAMES } from '../../lib/fonts';
import RangeSlider from '../RangeSlider.svelte';
import SegmentedToggle, { type ToggleOption } from '../SegmentedToggle.svelte';
import WeightSlider from '../WeightSlider.svelte';
import ColorPicker from './ColorPicker.svelte';
import FontPicker from './FontPicker.svelte';
import {
  BG_COLOR_SWATCHES,
  clampWeightForFont,
  clampWidthForFont,
  type FontPickerFilters,
  getStylePresetPatch,
  type PlaygroundBlock,
  type PlaygroundFontItem,
  type StylePresetKind,
  TEXT_COLOR_SWATCHES,
  type TextAlign,
} from './types';

interface Props {
  block: PlaygroundBlock | null;
  fonts: PlaygroundFontItem[];
  usedNamespaces: string[];
  fontFilters?: FontPickerFilters;
  onUpdate: (patch: Partial<PlaygroundBlock>) => void;
  onResetBlock: () => void;
  onResetAll: () => void;
  totalBlocks?: number;
  size?: 'sm' | 'md';
  idPrefix?: string;
  locale?: Locale;
}

let {
  block,
  fonts,
  usedNamespaces,
  fontFilters = $bindable<FontPickerFilters>({
    loop: 'all',
    category: '',
    variableOnly: false,
  }),
  onUpdate,
  onResetBlock,
  onResetAll,
  totalBlocks = 0,
  size = 'sm',
  idPrefix = 'inspector',
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].playground);

const activeFont = $derived(
  block
    ? (fonts.find((f) => f.namespace === block.fontNamespace) ?? fonts[0])
    : null,
);

const weightLabels = $derived(
  activeFont?.namespace === 'MiSansThai' ? MISANS_WEIGHT_NAMES : WEIGHT_NAMES,
);

const alignOptions = $derived<ToggleOption<TextAlign>[]>([
  {
    value: 'left',
    icon: AlignLeft,
    ariaLabel: t.alignLeft,
    title: t.alignLeft,
  },
  {
    value: 'center',
    icon: AlignCenter,
    ariaLabel: t.alignCenter,
    title: t.alignCenter,
  },
  {
    value: 'right',
    icon: AlignRight,
    ariaLabel: t.alignRight,
    title: t.alignRight,
  },
  {
    value: 'justify',
    icon: AlignJustify,
    ariaLabel: t.alignJustify,
    title: t.alignJustify,
  },
]);

function handleFontChange(namespace: string) {
  if (!block) return;
  const nextFont = fonts.find((f) => f.namespace === namespace);
  if (!nextFont) return;
  onUpdate({
    fontNamespace: namespace,
    fontWeight: clampWeightForFont(block.fontWeight, nextFont),
    fontWidth: clampWidthForFont(block.fontWidth, nextFont),
  });
}

function applyQuickPreset(kind: StylePresetKind) {
  if (!activeFont) return;
  onUpdate(getStylePresetPatch(kind, activeFont));
}

function formatLetterSpacing(em: number): string {
  if (Math.abs(em) < 0.001) return '0em';
  return `${em > 0 ? '+' : ''}${em.toFixed(2)}em`;
}
</script>

{#if !block || !activeFont}
  <div class="py-10 text-center text-sm text-ink-muted">
    {t.selectBlockHint}
  </div>
{:else}
  <div class="space-y-4">
    <!-- Font Selector -->
    <div class="space-y-1.5">
      <span class="block text-xs font-medium text-ink-secondary">
        {t.fontLabel}
      </span>
      <FontPicker
        {locale}
        {fonts}
        value={block.fontNamespace}
        {usedNamespaces}
        bind:filters={fontFilters}
        onSelect={handleFontChange}
      />
    </div>

    <!-- Quick Style Presets (size, weight, colors only) -->
    <div class="space-y-1.5">
      <span class="block text-xs font-medium text-ink-secondary">
        {t.presetStyles}
      </span>
      <div class="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onclick={() => applyQuickPreset('heading')}
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
        >
          <Heading1 class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{t.presetHeading}</span>
        </button>
        <button
          type="button"
          onclick={() => applyQuickPreset('subheading')}
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
        >
          <Heading2 class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{t.presetSubheading}</span>
        </button>
        <button
          type="button"
          onclick={() => applyQuickPreset('paragraph')}
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
        >
          <Pilcrow class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{t.presetParagraph}</span>
        </button>
        <button
          type="button"
          onclick={() => applyQuickPreset('callout')}
          class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
        >
          <MessageSquareQuote class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{t.presetCallout}</span>
        </button>
      </div>
    </div>

    <div class="border-t border-line/70"></div>

    <!-- Size, Weight, Width -->
    <div class="space-y-3.5">
      <RangeSlider
        id="{idPrefix}-size"
        label={t.size}
        {size}
        value={block.fontSize}
        displayValue={`${block.fontSize}px`}
        min={12}
        max={120}
        step={1}
        oninput={(v) => onUpdate({ fontSize: v })}
      />

      <WeightSlider
        {locale}
        id="{idPrefix}-weight"
        label={t.weight}
        {size}
        bind:value={
          () => block.fontWeight,
          (v) => onUpdate({ fontWeight: v })
        }
        weights={activeFont.weights}
        defaultWeight={activeFont.defaultWeight}
        variableWeight={activeFont.variable?.weight}
        {weightLabels}
        showLabelInValue={true}
      />

      {#if activeFont.variable?.width}
        <RangeSlider
          id="{idPrefix}-width"
          label={t.width}
          {size}
          value={block.fontWidth}
          displayValue={`${block.fontWidth}%`}
          min={activeFont.variable.width.min}
          max={activeFont.variable.width.max}
          step={0.5}
          oninput={(v) => onUpdate({ fontWidth: v })}
        />
      {/if}
    </div>

    <div class="border-t border-line/70"></div>

    <!-- Italic + Alignment -->
    <div class="flex items-center justify-between gap-2">
      <button
        type="button"
        onclick={() => onUpdate({ italic: !block.italic })}
        aria-pressed={block.italic}
        class="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors {block.italic
          ? 'border-accent-line bg-accent-soft text-accent-ink'
          : 'border-line bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink dark:border-line-strong dark:bg-surface-muted/60'}"
      >
        <Italic class="h-3.5 w-3.5" />
        <span>{t.italic}</span>
      </button>

      <SegmentedToggle
        options={alignOptions}
        value={block.textAlign}
        onchange={(val) => onUpdate({ textAlign: val })}
        size="icon"
        rounded="lg"
        bordered={true}
        ariaLabel={t.align}
      />
    </div>

    <div class="border-t border-line/70"></div>

    <!-- Letter Spacing & Line Height -->
    <div class="space-y-3.5">
      <RangeSlider
        id="{idPrefix}-letter-spacing"
        label={t.letterSpacing}
        {size}
        value={block.letterSpacing}
        displayValue={formatLetterSpacing(block.letterSpacing)}
        min={-0.08}
        max={0.3}
        step={0.01}
        oninput={(v) => onUpdate({ letterSpacing: v })}
      />

      <RangeSlider
        id="{idPrefix}-line-height"
        label={t.lineHeight}
        {size}
        value={block.lineHeight}
        displayValue={block.lineHeight.toFixed(2)}
        min={1.0}
        max={2.5}
        step={0.05}
        oninput={(v) => onUpdate({ lineHeight: v })}
      />
    </div>

    <div class="border-t border-line/70"></div>

    <!-- Colors -->
    <div class="space-y-3.5">
      <ColorPicker
        {locale}
        label={t.textColor}
        value={block.textColor}
        swatches={TEXT_COLOR_SWATCHES}
        defaultPickerHex="#3730a3"
        onchange={(v) => onUpdate({ textColor: v })}
      />

      <ColorPicker
        {locale}
        label={t.bgColor}
        value={block.bgColor}
        swatches={BG_COLOR_SWATCHES}
        defaultPickerHex="#eef2ff"
        onchange={(v) => onUpdate({ bgColor: v })}
      />
    </div>

    <div class="grid grid-cols-2 gap-2 border-t border-line/70 pt-3">
      <button
        type="button"
        onclick={onResetBlock}
        class="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-2.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <RotateCcw class="h-3.5 w-3.5 shrink-0" />
        <span class="truncate">{t.resetBlockStyle}</span>
      </button>

      <button
        type="button"
        onclick={onResetAll}
        disabled={totalBlocks === 0}
        class="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-warning-line bg-warning-soft/60 px-2.5 py-2 text-xs font-medium text-warning-ink transition-colors hover:bg-warning-soft disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ListRestart class="h-3.5 w-3.5 shrink-0" />
        <span class="truncate">{t.resetAll}</span>
      </button>
    </div>
  </div>
{/if}
