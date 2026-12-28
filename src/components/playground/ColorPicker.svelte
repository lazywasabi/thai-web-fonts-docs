<script lang="ts">
import { Pipette } from '@lucide/svelte';
import { type Locale, UI_TEXT } from '../../i18n/ui';
import type { ColorSwatch } from './types';

interface Props {
  label: string;
  value: string;
  swatches: ColorSwatch[];
  defaultPickerHex?: string;
  onchange: (value: string) => void;
  locale?: Locale;
}

let {
  label,
  value,
  swatches,
  defaultPickerHex = '#4f46e5',
  onchange,
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].playground);
const isCustom = $derived(
  value !== '' &&
    !swatches.some((s) => s.value.toLowerCase() === value.toLowerCase()),
);
</script>

<div class="space-y-2">
  <div class="flex items-center justify-between gap-2">
    <span class="text-xs font-medium text-ink-secondary">{label}</span>
    <span class="font-mono text-[11px] text-ink-muted uppercase">
      {value || t.colorDefault}
    </span>
  </div>

  <div class="flex flex-wrap items-center gap-1.5">
    {#each swatches as swatch (swatch.value)}
      {const active = $derived(value.toLowerCase() === swatch.value.toLowerCase())}
      {const swatchLabel = $derived(swatch.value
        ? locale === 'th'
          ? swatch.labelTh
          : swatch.label
        : t.colorDefault)}
      <button
        type="button"
        onclick={() => onchange(swatch.value)}
        title={swatchLabel}
        aria-label={`${label}: ${swatchLabel}`}
        aria-pressed={active}
        class="relative h-6 w-6 rounded-full border transition-transform hover:scale-110 {active
          ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface'
          : 'border-line-strong'}"
        style={swatch.value ? `background-color: ${swatch.value};` : ''}
      >
        {#if !swatch.value}
          <span
            aria-hidden="true"
            class="absolute inset-0 overflow-hidden rounded-full bg-surface-subtle"
          >
            <span
              class="absolute top-1/2 left-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-rose-500/80"
            ></span>
          </span>
        {/if}
      </button>
    {/each}

    <!-- Custom color picker -->
    <label
      title={t.colorCustom}
      class="relative inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-dashed border-line-strong bg-surface-subtle text-ink-muted transition-transform hover:scale-110 hover:text-ink {isCustom
        ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface'
        : ''}"
      style={isCustom ? `background-color: ${value};` : ''}
    >
      <Pipette
        class="h-3 w-3 {isCustom
          ? 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]'
          : ''}"
      />
      <input
        type="color"
        aria-label={t.colorCustom}
        value={value || defaultPickerHex}
        oninput={(e) => onchange((e.currentTarget as HTMLInputElement).value)}
        class="sr-only"
      />
    </label>
  </div>
</div>
