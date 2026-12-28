<script lang="ts">
import { ChevronRight } from '@lucide/svelte';
import { type Locale, localizePath, UI_TEXT } from '../../i18n/ui';
import CodeBlock from '../CodeBlock.svelte';
import type { PlaygroundFontItem } from './types';

interface Props {
  usedFonts: PlaygroundFontItem[];
  locale?: Locale;
}

let { usedFonts, locale = 'th' }: Props = $props();

const t = $derived(UI_TEXT[locale].playground);

const cdnFonts = $derived(usedFonts.filter((font) => !font.external));
const externalFonts = $derived(
  usedFonts.filter((font) => Boolean(font.external)),
);

const linkCode = $derived.by(() => {
  return cdnFonts
    .map((font) => {
      const href = font.variable?.weight
        ? font.variableCssUrl
        : font.staticCssUrl;
      return `<link href="${href}" rel="stylesheet" />`;
    })
    .join('\n');
});

const fontFamilyCode = $derived.by(() => {
  return usedFonts
    .map(
      (font) =>
        `/* ${font.title} */\nfont-family: '${font.title}', ${font.type};`,
    )
    .join('\n\n');
});
</script>

<div class="space-y-5">
  <!-- Font Info List -->
  <div class="space-y-2.5">
    <div class="flex items-center justify-between gap-2">
      <h3 class="text-xs font-semibold tracking-wide text-ink-secondary uppercase">
        {t.usedFontsHeading}
      </h3>
      <span
        class="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
      >
        {t.usedFontsCount(usedFonts.length)}
      </span>
    </div>

    {#if usedFonts.length === 0}
      <div
        class="rounded-xl border border-dashed border-line p-4 text-center text-xs text-ink-muted"
      >
        {t.emptyCanvasTitle}
      </div>
    {:else}
      <ul class="space-y-1.5">
        {#each usedFonts as font (font.namespace)}
          <li>
            <a
              href={localizePath(locale, `/fonts/${font.slug}/`)}
              title={`${t.viewFont}: ${font.title}`}
              class="group flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle/70 px-3 py-2 transition-colors hover:border-line-strong hover:bg-surface-muted"
            >
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="truncate text-sm font-semibold text-ink">
                    {font.title}
                  </span>
                  {#if font.variable}
                    <span
                      class="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent-ink"
                    >
                      Variable
                    </span>
                  {/if}
                </div>
                <div class="truncate text-xs text-ink-muted">
                  {font.titleThai}
                </div>
              </div>

              <ChevronRight
                class="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-colors group-hover:text-ink"
              />
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <!-- External Font Notices -->
  {#if externalFonts.length > 0}
    <div class="space-y-1.5">
      {#each externalFonts as font (font.namespace)}
        <div
          class="rounded-xl border border-warning-line bg-warning-soft/70 px-3 py-2 text-xs text-warning-ink"
        >
          {t.externalFontNote(font.title)}
        </div>
      {/each}
    </div>
  {/if}

  <!-- Web Embed Code Block -->
  <div class="space-y-2">
    <h3 class="text-xs font-semibold tracking-wide text-ink-secondary uppercase">
      {t.linkCodeHeading}
    </h3>

    {#if linkCode}
      <CodeBlock {locale} code={linkCode} lang="html" />
    {:else}
      <div
        class="rounded-xl border border-dashed border-line p-4 text-center text-xs text-ink-muted"
      >
        {t.linkCodeEmpty}
      </div>
    {/if}
  </div>

  <!-- CSS font-family reference -->
  {#if fontFamilyCode}
    <div class="space-y-2">
      <h3 class="text-xs font-semibold tracking-wide text-ink-secondary uppercase">
        {t.fontFamilyHeading}
      </h3>
      <CodeBlock {locale} code={fontFamilyCode} lang="css" />
    </div>
  {/if}
</div>
