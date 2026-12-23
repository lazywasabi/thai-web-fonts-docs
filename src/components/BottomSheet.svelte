<script lang="ts">
import { X } from '@lucide/svelte';
import type { Snippet } from 'svelte';
import { cubicOut } from 'svelte/easing';
import { fade, fly } from 'svelte/transition';
import { type Locale, UI_TEXT } from '../i18n/ui';

interface Props {
  open: boolean;
  onClose: () => void;
  id?: string;
  ariaLabel: string;
  closeAriaLabel?: string;
  backdropAriaLabel?: string;
  variant?: 'modal' | 'floating';
  mobileOnly?: boolean;
  headerClass?: string;
  bodyClass?: string;
  header: Snippet;
  headerActions?: Snippet;
  children: Snippet;
  locale?: Locale;
}

let {
  open,
  onClose,
  id,
  ariaLabel,
  locale = 'th',
  closeAriaLabel = UI_TEXT[locale].common.close,
  backdropAriaLabel = UI_TEXT[locale].common.closeDialog,
  variant = 'modal',
  mobileOnly = variant === 'modal',
  headerClass = '',
  bodyClass = '',
  header,
  headerActions,
  children,
}: Props = $props();

function motionDuration(ms: number) {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 0;
  }
  return ms;
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && open) {
    e.preventDefault();
    onClose();
  }
}
</script>

<svelte:window onkeydown={handleKeydown} />

{#snippet sheetContent()}
  <div
    class="flex items-center justify-between gap-3 border-b border-line px-4 {variant ===
    'modal'
      ? 'py-3'
      : 'py-2.5 sm:px-5'} {headerClass}"
  >
    <div class="flex min-w-0 items-center gap-2">
      {@render header()}
    </div>

    <div class="flex shrink-0 items-center gap-1.5">
      {#if headerActions}
        {@render headerActions()}
      {/if}
      <button
        type="button"
        onclick={onClose}
        aria-label={closeAriaLabel}
        class={variant === 'modal'
          ? 'inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink'
          : 'rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink'}
      >
        <X class="h-4 w-4" />
      </button>
    </div>
  </div>

  <div class={bodyClass}>
    {@render children()}
  </div>
{/snippet}

{#if open}
  {#if variant === 'modal'}
    <button
      type="button"
      aria-label={backdropAriaLabel}
      onclick={onClose}
      transition:fade|global={{ duration: motionDuration(200), easing: cubicOut }}
      class="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] {mobileOnly
        ? 'md:hidden'
        : ''}"
    ></button>

    <div
      {id}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      in:fly|global={{ y: '100%', duration: motionDuration(220), opacity: 1, easing: cubicOut }}
      out:fly|global={{ y: '100%', duration: motionDuration(180), opacity: 1, easing: cubicOut }}
      class="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-line bg-canvas pb-[env(safe-area-inset-bottom,0px)] shadow-2xl {mobileOnly
        ? 'md:hidden'
        : ''}"
    >
      {@render sheetContent()}
    </div>
  {:else}
    <div
      {id}
      role="region"
      aria-label={ariaLabel}
      in:fly|global={{ y: '100%', duration: motionDuration(220), opacity: 1, easing: cubicOut }}
      out:fly|global={{ y: '100%', duration: motionDuration(180), opacity: 1, easing: cubicOut }}
      class="pointer-events-none fixed inset-x-0 bottom-0 z-40 sm:px-6 sm:pb-4 {mobileOnly
        ? 'md:hidden'
        : ''}"
    >
      <div
        class="pointer-events-auto mx-auto w-full max-w-2xl rounded-t-2xl border border-b-0 border-line bg-canvas/95 pb-[env(safe-area-inset-bottom,0px)] shadow-2xl backdrop-blur-md sm:rounded-2xl sm:border sm:pb-0"
      >
        {@render sheetContent()}
      </div>
    </div>
  {/if}
{/if}
