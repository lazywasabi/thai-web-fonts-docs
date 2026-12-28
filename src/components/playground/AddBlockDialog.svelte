<script lang="ts">
import {
  Letters,
  Plus,
  RectangleHorizontal,
  SquarePen,
  SquareText,
  Type,
  X,
} from '@lucide/svelte';
import { cubicOut } from 'svelte/easing';
import { fade, fly, scale } from 'svelte/transition';
import { type Locale, UI_TEXT } from '../../i18n/ui';
import { motionDuration } from '../../lib/motion';
import type { AddBlockChoice } from './types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (choice: AddBlockChoice) => void;
  locale?: Locale;
}

let { open, onClose, onSelect, locale = 'th' }: Props = $props();

const t = $derived(UI_TEXT[locale].playground);

const sampleOptions = $derived<{ choice: AddBlockChoice; label: string }[]>([
  { choice: 'thShort', label: t.sampleThShort },
  { choice: 'thLong', label: t.sampleThLong },
  { choice: 'enShort', label: t.sampleEnShort },
  { choice: 'enLong', label: t.sampleEnLong },
]);

function handlePick(choice: AddBlockChoice) {
  onSelect(choice);
  onClose();
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && open) {
    e.preventDefault();
    onClose();
  }
}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div
    class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="add-block-dialog-title"
  >
    <button
      type="button"
      aria-label={t.closeSheet}
      onclick={onClose}
      transition:fade|global={{ duration: motionDuration(160), easing: cubicOut }}
      class="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
    ></button>

    <div
      in:fly|global={{ y: 24, duration: motionDuration(200), opacity: 0.4, easing: cubicOut }}
      out:scale|global={{ duration: motionDuration(140), start: 0.97, easing: cubicOut }}
      class="relative z-10 w-full rounded-t-2xl border border-line bg-canvas pb-[env(safe-area-inset-bottom,0px)] shadow-2xl sm:max-w-lg sm:rounded-2xl sm:pb-0"
    >
      <!-- Header -->
      <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div class="flex items-center gap-2">
          <Plus class="h-4 w-4 text-ink" />
          <h2 id="add-block-dialog-title" class="text-sm font-semibold text-ink">
            {t.addBlockDialogTitle}
          </h2>
        </div>
        <button
          type="button"
          onclick={onClose}
          aria-label={t.closeSheet}
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- Body -->
      <div class="max-h-[75vh] space-y-5 overflow-y-auto px-4 pt-4 pb-5 sm:px-5 sm:pb-5">
        <!-- Quick Sets -->
        <div class="space-y-2">
          <p class="text-xs font-medium text-ink-muted">
            {t.addBlockQuickSets}
          </p>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              onclick={() => handlePick('article')}
              class="flex items-start gap-2.5 rounded-xl border border-line bg-surface p-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-muted sm:gap-3 sm:p-3"
            >
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink sm:h-9 sm:w-9"
              >
                <SquareText class="h-4 w-4" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-ink">{t.addBlockArticle}</p>
                <p class="mt-0.5 text-xs leading-snug text-ink-muted">
                  {t.addBlockArticleDesc}
                </p>
              </div>
            </button>

            <button
              type="button"
              onclick={() => handlePick('articleEn')}
              class="flex items-start gap-2.5 rounded-xl border border-line bg-surface p-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-muted sm:gap-3 sm:p-3"
            >
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink sm:h-9 sm:w-9"
              >
                <SquareText class="h-4 w-4" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-ink">{t.addBlockArticleEn}</p>
                <p class="mt-0.5 text-xs leading-snug text-ink-muted">
                  {t.addBlockArticleEnDesc}
                </p>
              </div>
            </button>

            <button
              type="button"
              onclick={() => handlePick('compare')}
              class="flex items-start gap-2.5 rounded-xl border border-line bg-surface p-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-muted sm:gap-3 sm:p-3"
            >
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink sm:h-9 sm:w-9"
              >
                <Letters class="h-4 w-4" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-ink">{t.addBlockCompare}</p>
                <p class="mt-0.5 text-xs leading-snug text-ink-muted">
                  {t.addBlockCompareDesc}
                </p>
              </div>
            </button>

            <button
              type="button"
              onclick={() => handlePick('banner')}
              class="flex items-start gap-2.5 rounded-xl border border-line bg-surface p-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-muted sm:gap-3 sm:p-3"
            >
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink sm:h-9 sm:w-9"
              >
                <RectangleHorizontal class="h-4 w-4" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-ink">{t.addBlockBanner}</p>
                <p class="mt-0.5 text-xs leading-snug text-ink-muted">
                  {t.addBlockBannerDesc}
                </p>
              </div>
            </button>
          </div>
        </div>

        <!-- Text Blocks -->
        <div class="space-y-2">
          <p class="text-xs font-medium text-ink-muted">
            {t.addBlockTextSection}
          </p>

          <button
            type="button"
            onclick={() => handlePick('blank')}
            class="flex w-full items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface p-3 text-left transition-colors hover:border-ink-subtle hover:bg-surface-muted"
          >
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary"
            >
              <SquarePen class="h-4 w-4" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-semibold text-ink">{t.addBlockBlank}</p>
              <p class="mt-0.5 text-xs text-ink-muted">{t.addBlockBlankDesc}</p>
            </div>
          </button>

          <div class="grid grid-cols-2 gap-2">
            {#each sampleOptions as opt (opt.choice)}
              <button
                type="button"
                onclick={() => handlePick(opt.choice)}
                class="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-left text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
              >
                <Type class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span class="truncate">{opt.label}</span>
              </button>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}
