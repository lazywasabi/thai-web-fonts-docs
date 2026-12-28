<script lang="ts">
import { fromAction } from 'svelte/attachments';
import { type Locale, localizePath, UI_TEXT } from '../../i18n/ui';
import { clampLines } from '../../lib/clamp-lines';
import type { PreviewFontStatus } from '../../lib/preview-font-loader';
import {
  BADGE_VARIANT_CLASSES,
  type DirectoryFontItem,
  type ViewMode,
} from './types';

interface Props {
  font: DirectoryFontItem;
  viewMode: ViewMode;
  previewText: string;
  fontSize: number;
  fontStatus: PreviewFontStatus;
  observeCard: (
    node: HTMLElement,
    item: DirectoryFontItem,
  ) => { destroy: () => void };
  locale?: Locale;
}

let {
  font,
  viewMode,
  previewText,
  fontSize,
  fontStatus,
  observeCard,
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].directory);
const fontHref = $derived(localizePath(locale, `/fonts/${font.slug}/`));
const isFontReady = $derived(
  font.previewUrls.length === 0 || fontStatus === 'loaded',
);
const isFontError = $derived(
  font.previewUrls.length > 0 && fontStatus === 'error',
);
const skeletonPulseClass = $derived(isFontError ? '' : 'animate-pulse');
</script>

{#if viewMode === 'grid'}
  <a
    href={fontHref}
    {@attach fromAction(observeCard, () => font)}
    class="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 transition-all hover:border-line-strong hover:shadow-md"
    style="content-visibility: auto; contain-intrinsic-size: auto 220px;"
  >
    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <h2
          class="text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-accent"
        >
          {font.title}
        </h2>
        {#if font.badge}
          <span
            class="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium {BADGE_VARIANT_CLASSES[font.badge.variant ?? 'accent']}"
          >
            {font.badge.text}
          </span>
        {/if}
      </div>
      <p class="mt-0.5 truncate text-sm text-ink-muted">
        {font.titleThai}
      </p>
    </div>

    {#if previewText && isFontReady}
      <div
        {@attach fromAction(clampLines, () => ({
          text: previewText,
          size: fontSize,
        }))}
        class="mt-3 min-h-[3.5rem] overflow-hidden break-words line-clamp-3 py-[0.35em] text-ink"
        style="font-family: 'TWF-Preview-{font.namespace}', sans-serif; font-size: {fontSize}px; font-weight: {font.defaultWeight}; line-height: 1.75;"
      >
        {previewText}
      </div>
    {:else}
      <div
        aria-hidden="true"
        class="mt-3 py-[0.35em]"
        style="font-size: {fontSize}px; line-height: 1.75; min-height: calc(3 * 1.75em + 0.7em);"
      >
        <div class="flex h-[1.8em] items-center">
          <div class="h-[0.65em] w-full rounded-md bg-surface-muted {skeletonPulseClass}"></div>
        </div>
        <div class="flex h-[1.8em] items-center">
          <div class="h-[0.65em] w-11/12 rounded-md bg-surface-muted {skeletonPulseClass}"></div>
        </div>
        <div class="flex h-[1.8em] items-center">
          <div class="h-[0.65em] w-3/4 rounded-md bg-surface-muted {skeletonPulseClass}"></div>
        </div>
      </div>
    {/if}

    <div class="mt-auto flex items-center justify-between gap-2 pt-4">
      <p class="min-w-0 truncate text-xs text-ink-muted">
        {t.by} {font.author}
      </p>

      <div class="flex shrink-0 items-center gap-1.5">
        {#if font.isVariable}
          <span
            class="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-ink"
          >
            Variable
          </span>
        {/if}
        <span
          class="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
        >
          {t.weights(font.weightsCount)}
        </span>
      </div>
    </div>
  </a>
{:else}
  <a
    href={fontHref}
    {@attach fromAction(observeCard, () => font)}
    class="group flex flex-col gap-1.5 overflow-hidden rounded-2xl border border-line bg-surface px-5 py-4 transition-all hover:border-line-strong hover:shadow-md sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:items-baseline sm:gap-x-2.5 sm:gap-y-2"
    style="content-visibility: auto; contain-intrinsic-size: auto 110px;"
  >
    <div class="flex min-w-0 items-center justify-between gap-2 sm:col-start-1 sm:row-start-1 sm:justify-start">
      <div class="flex min-w-0 items-baseline gap-2 sm:gap-2.5">
        <h2
          class="shrink-0 text-base font-semibold leading-snug text-ink transition-colors group-hover:text-accent sm:text-lg"
        >
          {font.title}
        </h2>
        <span class="min-w-0 truncate text-sm text-ink-muted">{font.titleThai}</span>
      </div>
      {#if font.badge}
        <span
          class="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium sm:hidden {BADGE_VARIANT_CLASSES[font.badge.variant ?? 'accent']}"
        >
          {font.badge.text}
        </span>
      {/if}
    </div>

    <div class="hidden sm:col-start-2 sm:row-start-1 sm:flex sm:min-w-0 sm:items-baseline sm:justify-between sm:gap-2">
      <span class="min-w-0 truncate text-xs text-ink-subtle">
        {t.by} {font.author}
      </span>

      <div class="flex shrink-0 items-center gap-1.5">
        {#if font.badge}
          <span
            class="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium {BADGE_VARIANT_CLASSES[font.badge.variant ?? 'accent']}"
          >
            {font.badge.text}
          </span>
        {/if}
        {#if font.isVariable}
          <span
            class="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-ink"
          >
            Variable
          </span>
        {/if}
        <span
          class="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
        >
          {t.weights(font.weightsCount)}
        </span>
      </div>
    </div>

    {#if previewText && isFontReady}
      <div
        class="truncate py-[0.25em] text-ink sm:col-span-2 sm:row-start-2"
        style="font-family: 'TWF-Preview-{font.namespace}', sans-serif; font-size: {fontSize}px; font-weight: {font.defaultWeight}; line-height: 1.7;"
      >
        {previewText}
      </div>
    {:else}
      <div
        aria-hidden="true"
        class="py-[0.25em] sm:col-span-2 sm:row-start-2"
        style="font-size: {fontSize}px; line-height: 1.7; min-height: calc(1.7em + 0.5em);"
      >
        <div class="flex h-[1.7em] items-center">
          <div class="h-[0.65em] w-2/3 max-w-md rounded-md bg-surface-muted {skeletonPulseClass}"></div>
        </div>
      </div>
    {/if}
  </a>
{/if}
