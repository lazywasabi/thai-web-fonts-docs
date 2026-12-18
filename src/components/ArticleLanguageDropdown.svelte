<script lang="ts">
import { Check, ChevronDown, Languages } from '@lucide/svelte';
import {
  ARTICLE_LANGUAGE_OPTIONS,
  type ArticleLanguage,
} from '../lib/preview-texts';
import Dropdown from './Dropdown.svelte';

interface Props {
  value: ArticleLanguage;
  onSelect: (lang: ArticleLanguage) => void;
  align?: 'left' | 'right';
}

let { value, onSelect, align = 'left' }: Props = $props();

let open = $state(false);

const activeLabel = $derived(
  ARTICLE_LANGUAGE_OPTIONS.find((opt) => opt.id === value)?.label ?? 'ภาษาไทย',
);

function selectLanguage(lang: ArticleLanguage) {
  open = false;
  onSelect(lang);
}
</script>

<Dropdown
  bind:open
  {align}
  panelRole="listbox"
  panelLabel="ภาษาของบทความ"
  panelClass="w-44 p-1.5"
  class="min-w-0 sm:w-36"
>
  {#snippet trigger({ open, toggle })}
    <button
      type="button"
      onclick={toggle}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-label="เลือกภาษาของบทความ"
      class="inline-flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:border-line-strong dark:bg-surface-muted dark:hover:bg-surface-emphasis"
    >
      <span class="inline-flex min-w-0 items-center gap-1.5">
        <Languages class="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
        <span class="truncate">{activeLabel}</span>
      </span>
      <ChevronDown
        class="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform {open
          ? 'rotate-180'
          : ''}"
      />
    </button>
  {/snippet}

  <div class="space-y-0.5">
    {#each ARTICLE_LANGUAGE_OPTIONS as opt}
      {@const active = value === opt.id}
      <button
        type="button"
        role="option"
        aria-selected={active}
        onclick={() => selectLanguage(opt.id)}
        class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-medium transition-colors {active
          ? 'bg-accent-soft text-accent-ink'
          : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'}"
      >
        <span>{opt.label}</span>
        {#if active}
          <Check class="h-3.5 w-3.5 shrink-0" />
        {/if}
      </button>
    {/each}
  </div>
</Dropdown>
