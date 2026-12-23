<script lang="ts">
import { type Locale, UI_TEXT } from '../i18n/ui';
import RangeSlider from './RangeSlider.svelte';

interface Props {
  id?: string;
  label?: string;
  value: number;
  weights: number[];
  defaultWeight: number;
  variableWeight?: { min: number; max: number };
  weightLabels?: Record<number, string>;
  showLabelInValue?: boolean;
  size?: 'sm' | 'md';
  onPrefetchStatic?: () => void;
  class?: string;
  locale?: Locale;
}

let {
  id,
  locale = 'th',
  label = UI_TEXT[locale].specimen.weight,
  value = $bindable(),
  weights,
  defaultWeight,
  variableWeight,
  weightLabels = {},
  showLabelInValue = false,
  size = 'md',
  onPrefetchStatic,
  class: className = '',
}: Props = $props();

const hasVarWeight = $derived(Boolean(variableWeight));
const sortedWeights = $derived([...weights].sort((a, b) => a - b));
const staticWeightIndex = $derived.by(() => {
  const idx = sortedWeights.indexOf(value);
  if (idx >= 0) return idx;
  const fallback = sortedWeights.indexOf(defaultWeight);
  return Math.max(fallback, 0);
});

const weightLabel = $derived(!hasVarWeight ? weightLabels[value] : undefined);
const displayValue = $derived(
  showLabelInValue && weightLabel ? `${value} (${weightLabel})` : String(value),
);
const valueTitle = $derived(
  !showLabelInValue && !hasVarWeight
    ? (weightLabel ?? String(value))
    : undefined,
);
</script>

{#if hasVarWeight && variableWeight}
  <RangeSlider
    {id}
    {label}
    bind:value
    {displayValue}
    min={variableWeight.min}
    max={variableWeight.max}
    step={1}
    {size}
    class={className}
  />
{:else}
  <RangeSlider
    {id}
    {label}
    value={staticWeightIndex}
    {displayValue}
    {valueTitle}
    min={0}
    max={Math.max(0, sortedWeights.length - 1)}
    step={1}
    disabled={sortedWeights.length <= 1}
    oninput={(idx) => {
      value = sortedWeights[idx] ?? defaultWeight;
    }}
    onpointerdown={onPrefetchStatic}
    onfocus={onPrefetchStatic}
    {size}
    class={className}
  />
{/if}
