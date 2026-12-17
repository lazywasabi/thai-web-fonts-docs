<script lang="ts">
import { Check, ChevronDown, Type } from '@lucide/svelte';
import { onMount } from 'svelte';
import { cubicOut } from 'svelte/easing';
import { fly } from 'svelte/transition';
import {
  PREVIEW_PRESETS,
  type PreviewPresetId,
  type PreviewPresetSelection,
} from '../lib/preview-texts';

interface Props {
  value: PreviewPresetSelection;
  onSelect: (presetId: PreviewPresetId) => void;
  variant?: 'button' | 'embedded';
  align?: 'left' | 'right';
}

let { value, onSelect, variant = 'button', align = 'left' }: Props = $props();

let open = $state(false);
let containerEl = $state<HTMLDivElement | null>(null);

const activeLabel = $derived.by(() => {
  if (value === 'custom') return 'กำหนดเอง';
  return PREVIEW_PRESETS.find((p) => p.id === value)?.label ?? 'ภาษาไทย';
});

function selectPreset(presetId: PreviewPresetId) {
  open = false;
  onSelect(presetId);
}

onMount(() => {
  const handlePointerDown = (e: PointerEvent) => {
    const target = e.target as Node | null;
    if (open && target && containerEl && !containerEl.contains(target)) {
      open = false;
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      open = false;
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

<div
  class="relative {variant === 'button'
    ? 'min-w-0 flex-1 max-w-48 sm:w-36 sm:flex-none'
    : 'shrink-0'}"
  bind:this={containerEl}
>
  <button
    type="button"
    onclick={() => (open = !open)}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label="เลือกชุดข้อความตัวอย่าง"
    class={variant === 'embedded'
      ? 'inline-flex items-center gap-1 rounded-l-xl px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink'
      : 'inline-flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink'}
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

  {#if open}
    <div
      role="listbox"
      aria-label="ชุดข้อความตัวอย่าง"
      in:fly={{ y: -6, duration: 150, easing: cubicOut }}
      out:fly={{ y: -4, duration: 120, easing: cubicOut }}
      class="absolute {align === 'right'
        ? 'left-0 sm:left-auto sm:right-0'
        : 'left-0'} z-40 mt-1.5 w-48 rounded-xl border border-line bg-canvas p-1.5 shadow-lg"
    >
      <div class="space-y-0.5">
        {#each PREVIEW_PRESETS as preset}
          {@const active = value === preset.id}
          <button
            type="button"
            role="option"
            aria-selected={active}
            onclick={() => selectPreset(preset.id)}
            class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors {active
              ? 'bg-accent-soft text-accent-ink'
              : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}"
          >
            <span>{preset.label}</span>
            {#if active}
              <Check class="h-3.5 w-3.5 shrink-0" />
            {/if}
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>
