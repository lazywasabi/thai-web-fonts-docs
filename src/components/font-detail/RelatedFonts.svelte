<script lang="ts">
import { ArrowRight } from '@lucide/svelte';
import { onMount } from 'svelte';
import { type Locale, localizePath, UI_TEXT } from '../../i18n/ui';
import {
  getLivePreviewText,
  loadStoredPreview,
  onLivePreviewChange,
  PREVIEW_THAI,
} from '../../lib/preview-texts';
import type { AuthorFontsSection } from '../../lib/related-fonts';
import FontCard from '../directory/FontCard.svelte';
import type { DirectoryFontItem, FontCategory } from '../directory/types';

interface Props {
  locale?: Locale;
  fontType: DirectoryFontItem['type'];
  fontLoop: DirectoryFontItem['loop'];
  fontCategories: FontCategory[];
  sameAuthorSections: AuthorFontsSection[];
  similar: DirectoryFontItem[];
}

let {
  locale = 'th',
  fontType,
  fontLoop,
  fontCategories,
  sameAuthorSections,
  similar,
}: Props = $props();

const t = $derived(UI_TEXT[locale].fontDetail);
const homeUrl = $derived(localizePath(locale, '/'));
const similarFilterUrl = $derived.by(() => {
  const params = new URLSearchParams();
  params.set('type', fontType);
  params.set('loop', fontLoop);
  if (fontCategories.length > 0 && fontCategories.length < 4) {
    params.set('category', fontCategories.join(','));
  }
  return `${homeUrl}?${params.toString()}`;
});

const DEFAULT_PREVIEW_TEXT = PREVIEW_THAI[0];
const CARD_FONT_SIZE = 30;

let previewText = $state('');
let initialized = $state(false);

const effectivePreviewText = $derived(
  !initialized ? '' : previewText.trim() || DEFAULT_PREVIEW_TEXT,
);

const injectedStyles = new Set<string>();
const observedCards = new WeakMap<Element, DirectoryFontItem>();
let cardObserver: IntersectionObserver | null = null;
let fontLoadTicks = $state<Record<string, number>>({});

function loadFontFace(item: DirectoryFontItem) {
  if (injectedStyles.has(item.namespace) || item.previewUrls.length === 0) {
    return;
  }
  injectedStyles.add(item.namespace);

  const style = document.createElement('style');
  const weightDecl = item.isVariable
    ? '100 900'
    : String(item.defaultWeight || 400);
  style.textContent = [...item.previewUrls]
    .reverse()
    .map(
      (url) => `@font-face {
  font-family: 'TWF-Preview-${item.namespace}';
  src: url('${url}') format('woff2');
  font-style: normal;
  font-weight: ${weightDecl};
  font-display: swap;
}`,
    )
    .join('\n');
  document.head.appendChild(style);
}

function getCardObserver(): IntersectionObserver {
  if (!cardObserver) {
    cardObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const item = observedCards.get(entry.target);
          if (item) {
            loadFontFace(item);
            observedCards.delete(entry.target);
          }
          cardObserver?.unobserve(entry.target);
        }
      },
      { rootMargin: '200px 0px' },
    );
  }
  return cardObserver;
}

function observeCard(node: HTMLElement, item: DirectoryFontItem) {
  if (injectedStyles.has(item.namespace)) {
    return { destroy() {} };
  }
  observedCards.set(node, item);
  getCardObserver().observe(node);
  return {
    destroy() {
      observedCards.delete(node);
      cardObserver?.unobserve(node);
    },
  };
}

onMount(() => {
  const live = getLivePreviewText();
  if (live !== null) {
    previewText = live;
  } else {
    const stored = loadStoredPreview();
    previewText = stored?.text?.replace(/[\r\n]+/g, ' ').trim() ?? '';
  }
  initialized = true;

  const unsubscribePreview = onLivePreviewChange((nextText) => {
    previewText = nextText;
  });

  const handleFontLoad = (event: FontFaceSetLoadEvent) => {
    const next = { ...fontLoadTicks };
    let changed = false;
    for (const face of event.fontfaces) {
      const family = face.family.replace(/^['"]|['"]$/g, '');
      if (family.startsWith('TWF-Preview-')) {
        const ns = family.slice('TWF-Preview-'.length);
        next[ns] = (next[ns] ?? 0) + 1;
        changed = true;
      }
    }
    if (changed) {
      fontLoadTicks = next;
    }
  };

  document.fonts?.addEventListener('loadingdone', handleFontLoad);
  return () => {
    unsubscribePreview();
    cardObserver?.disconnect();
    cardObserver = null;
    document.fonts?.removeEventListener('loadingdone', handleFontLoad);
  };
});
</script>

{#if sameAuthorSections.length > 0 || similar.length > 0}
  <aside
    class="border-t border-line/80 bg-surface-subtle/35 py-10 sm:py-12"
  >
    <div class="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
      {#each sameAuthorSections as section (section.authorName)}
        <section class="space-y-4">
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 class="text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {t.moreFromAuthor(section.authorName)}
            </h2>
            {#if section.total > section.fonts.length + 1}
              <a
                href={`${homeUrl}?q=${encodeURIComponent(section.authorName)}`}
                rel="nofollow"
                class="group inline-flex items-center gap-1 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <span>{t.viewAllByAuthor(section.total)}</span>
                <ArrowRight
                  class="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                />
              </a>
            {/if}
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {#each section.fonts as font (font.slug)}
              <FontCard
                {locale}
                {font}
                viewMode="grid"
                previewText={effectivePreviewText}
                fontSize={CARD_FONT_SIZE}
                fontLoadTick={fontLoadTicks[font.namespace] ?? 0}
                {observeCard}
              />
            {/each}
          </div>
        </section>
      {/each}

      {#if similar.length > 0}
        <section class="space-y-4">
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 class="text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {t.similarFonts}
            </h2>
            <a
              href={similarFilterUrl}
              rel="nofollow"
              class="group inline-flex items-center gap-1 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <span>{t.viewAll}</span>
              <ArrowRight
                class="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </a>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {#each similar as font (font.slug)}
              <FontCard
                {locale}
                {font}
                viewMode="grid"
                previewText={effectivePreviewText}
                fontSize={CARD_FONT_SIZE}
                fontLoadTick={fontLoadTicks[font.namespace] ?? 0}
                {observeCard}
              />
            {/each}
          </div>
        </section>
      {/if}
    </div>
  </aside>
{/if}
