<script lang="ts">
import { Check, Copy } from '@lucide/svelte';

interface Props {
  value: string;
  label?: string;
  copiedLabel?: string;
  hideLabelOnMobile?: boolean;
  iconFirst?: boolean;
  variant?: 'default' | 'compact' | 'inline' | 'primary';
  ariaLabel?: string;
  title?: string;
  duration?: number;
  class?: string;
}

let {
  value,
  label,
  copiedLabel,
  hideLabelOnMobile = false,
  iconFirst = true,
  variant = 'default',
  ariaLabel,
  title,
  duration = 1500,
  class: className = '',
}: Props = $props();

let copied = $state(false);
let resetTimer: ReturnType<typeof setTimeout> | null = null;

$effect(() => {
  value;
  copied = false;
  if (resetTimer) {
    clearTimeout(resetTimer);
    resetTimer = null;
  }
});

async function handleCopy() {
  try {
    await navigator.clipboard.writeText(value);
    copied = true;
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      copied = false;
      resetTimer = null;
    }, duration);
  } catch {
    // Fallback ignored
  }
}

const activeText = $derived(copied ? (copiedLabel ?? label) : label);

const variantClasses = $derived.by(() => {
  if (variant === 'compact') {
    return 'shrink-0 gap-1 rounded-md border border-line p-1.5 text-[11px] font-medium text-ink-muted hover:bg-surface-muted sm:px-2 sm:py-1';
  }
  if (variant === 'inline') {
    return 'gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-ink transition-colors hover:bg-surface-muted';
  }
  if (variant === 'primary') {
    return 'w-full justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover';
  }
  return 'gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:border-white/15 dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-white/20';
});

const iconSizeClass = $derived(
  variant === 'compact'
    ? 'h-3.5 w-3.5 sm:h-3 sm:w-3'
    : variant === 'primary'
      ? 'h-4 w-4'
      : 'h-3.5 w-3.5',
);
</script>

<button
  type="button"
  onclick={handleCopy}
  aria-label={ariaLabel}
  {title}
  class="inline-flex items-center {variantClasses} {className}"
>
  {#if iconFirst}
    {#if copied}
      <Check class="{iconSizeClass} text-success" />
    {:else}
      <Copy class={iconSizeClass} />
    {/if}
    {#if activeText}
      <span
        class="{hideLabelOnMobile ? 'hidden sm:inline' : ''} {copied && variant === 'default' ? 'text-success' : ''}"
      >
        {activeText}
      </span>
    {/if}
  {:else}
    {#if activeText}
      <span class={hideLabelOnMobile ? 'hidden sm:inline' : ''}>
        {activeText}
      </span>
    {/if}
    {#if copied}
      <Check class="{iconSizeClass} text-success" />
    {:else}
      <Copy class="{iconSizeClass} text-ink-subtle" />
    {/if}
  {/if}
</button>
