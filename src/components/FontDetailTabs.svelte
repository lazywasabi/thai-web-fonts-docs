<script lang="ts">
import { CaseSensitive, Code2, Eye } from '@lucide/svelte';
import { onMount, type Snippet, tick } from 'svelte';
import GlyphsTab from './font-detail/GlyphsTab.svelte';
import SpecimenTab from './font-detail/SpecimenTab.svelte';
import UsageTab from './font-detail/UsageTab.svelte';

export interface FontDetailProps {
  title: string;
  namespace: string;
  weights: number[];
  defaultWeight: number;
  variable?: {
    weight?: { min: number; max: number };
    width?: { min: number; max: number };
    only?: boolean;
  };
  external?: boolean;
  files: string[];
  cdnBase: string;
  staticCssUrl: string;
  variableCssUrl: string;
  staticFontFaceCss: string;
  variableFontFaceCss: string;
  weightLabels: Record<number, string>;
  usageExtra?: Snippet;
}

let {
  title,
  namespace,
  weights,
  defaultWeight,
  variable,
  external = false,
  files,
  cdnBase,
  staticCssUrl,
  variableCssUrl,
  staticFontFaceCss,
  variableFontFaceCss,
  weightLabels,
  usageExtra,
}: FontDetailProps = $props();

type MainTab = 'specimen' | 'glyphs' | 'usage';
let activeTab = $state<MainTab>('specimen');
let tabsRoot = $state<HTMLDivElement | null>(null);

function getTabFromUrl(): MainTab {
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (tab === 'glyphs' || tab === 'usage') return tab;
  return 'specimen';
}

function switchTab(tab: MainTab, options: { scrollToTop?: boolean } = {}) {
  if (tab === activeTab) return;
  activeTab = tab;

  const params = new URLSearchParams(window.location.search);
  if (tab === 'specimen') {
    params.delete('tab');
  } else {
    params.set('tab', tab);
  }
  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl !== currentUrl) {
    window.history.replaceState(null, '', nextUrl);
  }

  if (options.scrollToTop !== false && tabsRoot) {
    const rect = tabsRoot.getBoundingClientRect();
    if (rect.top < 64) {
      void tick().then(() => {
        tabsRoot?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }
}

const previewFontFamily = $derived(
  external && namespace === 'MiSansThai'
    ? `'TWF-Detail-${namespace}', 'TWF-Detail-MiSansLatin', sans-serif`
    : `'TWF-Detail-${namespace}', sans-serif`,
);

// Sync active tab with URL (?tab=...)
onMount(() => {
  const initialTab = getTabFromUrl();
  if (initialTab !== activeTab) {
    activeTab = initialTab;
  }

  const handlePopState = () => {
    activeTab = getTabFromUrl();
  };
  const handleOpenUsage = async () => {
    switchTab('usage', { scrollToTop: false });
    await tick();
    tabsRoot?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  window.addEventListener('popstate', handlePopState);
  window.addEventListener('twf:open-usage', handleOpenUsage);

  return () => {
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('twf:open-usage', handleOpenUsage);
  };
});
</script>

<div bind:this={tabsRoot} class="scroll-mt-14 md:scroll-mt-16">
  <!-- Full-Bleed Sticky Main Tabs Bar (docks seamlessly under Navbar) -->
  <div
    role="tablist"
    aria-label="มุมมองข้อมูลฟอนต์"
    class="sticky top-14 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-md md:top-16"
  >
    <div class="mx-auto flex max-w-7xl flex-nowrap items-center gap-1 px-4 sm:gap-2 sm:px-6 lg:px-8">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'specimen'}
        onclick={() => switchTab('specimen')}
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-3 text-sm font-medium transition-colors sm:px-4 {activeTab ===
        'specimen'
          ? 'border-primary text-ink'
          : 'border-transparent text-ink-muted hover:text-ink'}"
      >
        <Eye class="h-4 w-4 shrink-0" />
        <span>ตัวอย่าง</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'glyphs'}
        onclick={() => switchTab('glyphs')}
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-3 text-sm font-medium transition-colors sm:px-4 {activeTab ===
        'glyphs'
          ? 'border-primary text-ink'
          : 'border-transparent text-ink-muted hover:text-ink'}"
      >
        <CaseSensitive class="h-4 w-4 shrink-0" />
        <span>อักขระ</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'usage'}
        onclick={() => switchTab('usage')}
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-3 text-sm font-medium transition-colors sm:px-4 {activeTab ===
        'usage'
          ? 'border-primary text-ink'
          : 'border-transparent text-ink-muted hover:text-ink'}"
      >
        <Code2 class="h-4 w-4 shrink-0" />
        <span>การใช้งาน</span>
      </button>
    </div>
  </div>

  <div class="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pb-10 lg:px-8">
    <!-- Tab 1: Specimen -->
  <div class:hidden={activeTab !== 'specimen'}>
    <SpecimenTab
      {weights}
      {defaultWeight}
      {variable}
      {weightLabels}
      {previewFontFamily}
    />
  </div>

  <!-- Tab 2: Glyphs -->
  <GlyphsTab
    {namespace}
    {weights}
    {defaultWeight}
    {variable}
    {weightLabels}
    {previewFontFamily}
    active={activeTab === 'glyphs'}
  />

    <!-- Tab 3: Usage -->
    <div class:hidden={activeTab !== 'usage'}>
      <UsageTab
        {title}
        {namespace}
        {variable}
        {external}
        {files}
        {cdnBase}
        {staticCssUrl}
        {variableCssUrl}
        {staticFontFaceCss}
        {variableFontFaceCss}
        {usageExtra}
      />
    </div>
  </div>
</div>
