<script lang="ts">
import { Check, ChevronDown, Type } from '@lucide/svelte';
import { type Locale, UI_TEXT } from '../i18n/ui';
import {
  PREVIEW_PRESETS,
  type PreviewPresetSelection,
} from '../lib/preview-texts';
import Dropdown from './Dropdown.svelte';

interface Props {
  value: PreviewPresetSelection;
  onSelect: (presetId: PreviewPresetSelection) => void;
  variant?: 'button' | 'embedded';
  align?: 'left' | 'right';
  open?: boolean;
  locale?: Locale;
}

let {
  value,
  onSelect,
  variant = 'button',
  align = 'left',
  open = $bindable(false),
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].presets);

const activeLabel = $derived.by(() => {
  if (value === 'custom') return t.custom;
  return t[value] ?? t.thai;
});

function selectPreset(presetId: PreviewPresetSelection) {
  open = false;
  onSelect(presetId);
}
</script>

<Dropdown
  bind:open
  {align}
  panelRole="listbox"
  panelLabel={t.label}
  panelClass="w-48 p-1.5"
  class={variant === 'button'
    ? 'min-w-0 flex-1 max-w-48 sm:w-36 sm:flex-none'
    : 'shrink-0'}
>
  {#snippet trigger({ open, toggle })}
    <button
      type="button"
      onclick={toggle}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-label={t.selectAriaLabel}
      class={variant === 'embedded'
        ? 'inline-flex items-center gap-1 rounded-l-xl px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink'
        : 'inline-flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:border-line-strong dark:bg-surface-muted dark:hover:bg-surface-emphasis'}
    >
      {#if variant === 'button'}
        <span class="inline-flex min-w-0 items-center gap-1.5">
          <Type class="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
          <span class="truncate">{activeLabel}</span>
        </span>
      {:else}
        <span>{activeLabel}</span>
      {/if}
      <ChevronDown class="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform {open ? 'rotate-180' : ''}" />
    </button>
  {/snippet}

  <div class="space-y-0.5">
    {#each PREVIEW_PRESETS as preset}
      {const active = $derived(value === preset.id)}
      <button
        type="button"
        role="option"
        aria-selected={active}
        onclick={() => selectPreset(preset.id)}
        class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors {active
          ? 'bg-accent-soft text-accent-ink'
          : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}"
      >
        <span>{t[preset.id]}</span>
        {#if active}
          <Check class="h-3.5 w-3.5 shrink-0" />
        {/if}
      </button>
    {/each}
  </div>

  <div class="mt-1 border-t border-line-subtle pt-1">
    <button
      type="button"
      role="option"
      aria-selected={value === 'custom'}
      onclick={() => selectPreset('custom')}
      class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors {value ===
      'custom'
        ? 'bg-accent-soft text-accent-ink'
        : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}"
    >
      <span>{t.custom}</span>
      {#if value === 'custom'}
        <Check class="h-3.5 w-3.5 shrink-0" />
      {/if}
    </button>
  </div>
</Dropdown>
