<script lang="ts">
import { Code2, Eye, Grid3x3 } from '@lucide/svelte';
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

function getTabFromUrl(): MainTab {
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (tab === 'glyphs' || tab === 'usage') return tab;
  return 'specimen';
}

function switchTab(tab: MainTab) {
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
    window.history.pushState(null, '', nextUrl);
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
    switchTab('usage');
    await tick();
    document
      .getElementById('usage-code')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  window.addEventListener('popstate', handlePopState);
  window.addEventListener('twf:open-usage', handleOpenUsage);

  return () => {
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('twf:open-usage', handleOpenUsage);
  };
});
</script>

<div class="space-y-6">
  <!-- Main Tabs Bar -->
  <div class="flex flex-wrap items-center gap-2 border-b border-line">
    <button
      type="button"
      onclick={() => switchTab('specimen')}
      class="inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors {activeTab ===
      'specimen'
        ? 'border-primary text-ink'
        : 'border-transparent text-ink-muted hover:text-ink'}"
    >
      <Eye class="h-4 w-4" />
      <span>ตัวอย่าง</span>
    </button>

    <button
      type="button"
      onclick={() => switchTab('glyphs')}
      class="inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors {activeTab ===
      'glyphs'
        ? 'border-primary text-ink'
        : 'border-transparent text-ink-muted hover:text-ink'}"
    >
      <Grid3x3 class="h-4 w-4" />
      <span>อักขระ</span>
    </button>

    <button
      type="button"
      onclick={() => switchTab('usage')}
      class="inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors {activeTab ===
      'usage'
        ? 'border-primary text-ink'
        : 'border-transparent text-ink-muted hover:text-ink'}"
    >
      <Code2 class="h-4 w-4" />
      <span>การใช้งาน</span>
    </button>
  </div>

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
