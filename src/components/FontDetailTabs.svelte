<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import {
    Eye,
    Grid3x3,
    Code2,
    Copy,
    Check,
    ExternalLink,
    Search,
    RotateCcw,
    Shuffle,
    Sparkles,
    X,
  } from '@lucide/svelte';
  import CodeBlock from './CodeBlock.svelte';
  import {
    PREVIEW_MOTTOES,
    getPreviewPresetText,
    getRandomMotto,
    isPresetRandomizable,
    type PreviewPresetId,
    type PreviewPresetSelection,
  } from '../lib/preview-texts';
  import PreviewPresetDropdown from './PreviewPresetDropdown.svelte';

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

  // --- Tab 1: Specimen State ---
  const DEFAULT_SPECIMEN = PREVIEW_MOTTOES[0];

  let selectedPreset = $state<PreviewPresetSelection>('thai');
  let specimenText = $state(DEFAULT_SPECIMEN);

  const canShufflePreset = $derived(isPresetRandomizable(selectedPreset));

  function handlePresetSelect(presetId: PreviewPresetId) {
    selectedPreset = presetId;
    specimenText = getPreviewPresetText(presetId, specimenText);
  }

  function handleShuffleSpecimen() {
    if (selectedPreset === 'custom' || !isPresetRandomizable(selectedPreset)) return;
    specimenText = getPreviewPresetText(selectedPreset, specimenText);
  }
  let specimenSize = $state(42);
  let specimenWeight = $state(defaultWeight);
  let specimenWidth = $state(100);

  const hasVarWeight = Boolean(variable?.weight);
  const hasVarWidth = Boolean(variable?.width);
  const sortedWeights = $derived([...weights].sort((a, b) => a - b));
  const staticWeightIndex = $derived.by(() => {
    const idx = sortedWeights.indexOf(specimenWeight);
    return idx >= 0 ? idx : 0;
  });
  const singleLineSpecimen = $derived(
    specimenText.replace(/[\r\n]+/g, ' ').trim() || DEFAULT_SPECIMEN,
  );
  const previewFontFamily = $derived(
    external && namespace === 'MiSansThai'
      ? `'TWF-Detail-${namespace}', 'TWF-Detail-MiSansLatin', sans-serif`
      : `'TWF-Detail-${namespace}', sans-serif`,
  );

  // Inject @font-face for live specimen & waterfall
  onMount(() => {
    const initialTab = getTabFromUrl();
    if (initialTab !== activeTab) {
      activeTab = initialTab;
      if (initialTab === 'glyphs') {
        loadGlyphs();
      }
    }

    const handlePopState = () => {
      const nextTab = getTabFromUrl();
      activeTab = nextTab;
      if (nextTab === 'glyphs') {
        loadGlyphs();
      }
    };
    window.addEventListener('popstate', handlePopState);

    specimenText = getRandomMotto();
    const style = document.createElement('style');
    if (external && namespace === 'MiSansThai') {
      style.textContent = `
@font-face {
  font-family: 'TWF-Detail-MiSansThai';
  src: url('https://thaiwebfonts-files.pages.dev/fonts/MiSansThaiVF.woff2') format('woff2');
  font-style: normal;
  font-weight: 150 700;
  font-display: swap;
}
@font-face {
  font-family: 'TWF-Detail-MiSansLatin';
  src: url('https://thaiwebfonts-files.pages.dev/fonts/MiSansLatinVF.woff2') format('woff2');
  font-style: normal;
  font-weight: 150 700;
  font-display: swap;
}`;
    } else if (variable?.weight) {
      const axes = variable.width ? 'wdth,wght' : 'wght';
      const stretch = variable.width
        ? `font-stretch: ${variable.width.min}% ${variable.width.max}%;`
        : '';
      style.textContent = `@font-face {
  font-family: 'TWF-Detail-${namespace}';
  src: url('${cdnBase}/${namespace}/var/${namespace}[${axes}].woff2') format('woff2');
  font-style: normal;
  ${stretch}
  font-weight: ${variable.weight.min} ${variable.weight.max};
  font-display: swap;
}`;
    } else {
      style.textContent = weights
        .map((w) => {
          const wName = weightLabels[w] ?? String(w);
          const candidate = `${namespace}-${wName}.woff2`;
          const file = files.includes(candidate) ? candidate : files[0] ?? candidate;
          return `@font-face {
  font-family: 'TWF-Detail-${namespace}';
  src: url('${cdnBase}/${namespace}/${file}') format('woff2');
  font-style: normal;
  font-weight: ${w};
  font-display: swap;
}`;
        })
        .join('\n');
    }
    document.head.appendChild(style);
    return () => {
      style.remove();
      window.removeEventListener('popstate', handlePopState);
    };
  });

  // --- Tab 2: Glyphs State ---
  let glyphsLoading = $state(false);
  let glyphsError = $state<string | null>(null);
  let codepoints = $state<number[] | null>(null);
  let glyphSearch = $state('');
  let selectedGlyph = $state<number | null>(null);
  let glyphCopied = $state(false);

  async function loadGlyphs() {
    if (codepoints !== null || glyphsLoading) return;
    glyphsLoading = true;
    glyphsError = null;
    try {
      const res = await fetch(`/data/glyphs/${namespace}.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { codepoints: number[] };
      codepoints = data.codepoints;
    } catch (err) {
      glyphsError = err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลอักขระได้';
    } finally {
      glyphsLoading = false;
    }
  }

  function switchTab(tab: MainTab) {
    if (tab === activeTab) return;
    activeTab = tab;
    if (tab === 'glyphs') {
      loadGlyphs();
    }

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

  interface GlyphGroup {
    id: string;
    label: string;
    items: number[];
  }

  function getUnicodeCategory(cp: number): string {
    if (cp >= 0x0e00 && cp <= 0x0e7f) return 'thai';
    if ((cp >= 0x0030 && cp <= 0x0039) || (cp >= 0x0e50 && cp <= 0x0e59)) return 'numbers';
    if ((cp >= 0x0041 && cp <= 0x005a) || (cp >= 0x0061 && cp <= 0x007a)) return 'latin';
    if (cp >= 0x00c0 && cp <= 0x024f) return 'latin-ext';
    if (
      (cp >= 0x0021 && cp <= 0x002f) ||
      (cp >= 0x003a && cp <= 0x0040) ||
      (cp >= 0x005b && cp <= 0x0060) ||
      (cp >= 0x007b && cp <= 0x007e) ||
      (cp >= 0x2000 && cp <= 0x206f)
    ) {
      return 'punctuation';
    }
    if ((cp >= 0x20a0 && cp <= 0x20cf) || (cp >= 0x2100 && cp <= 0x27bf)) return 'symbols';
    return 'other';
  }

  const GROUP_META: { id: string; label: string }[] = [
    { id: 'thai', label: 'อักษรไทย (Thai)' },
    { id: 'latin', label: 'ละตินพื้นฐาน (Basic Latin)' },
    { id: 'numbers', label: 'ตัวเลข (Numbers)' },
    { id: 'punctuation', label: 'เครื่องหมายวรรคตอน (Punctuation)' },
    { id: 'latin-ext', label: 'ละตินเพิ่มเติม (Latin Extended)' },
    { id: 'symbols', label: 'สัญลักษณ์ (Symbols)' },
    { id: 'other', label: 'อื่น ๆ (Other)' },
  ];

  const groupedGlyphs = $derived.by((): GlyphGroup[] => {
    if (!codepoints) return [];
    const q = glyphSearch.trim().toLowerCase().replace(/^u\+/, '');

    const filtered = codepoints.filter((cp) => {
      // Skip control characters and space
      if (cp < 0x0021 || (cp >= 0x007f && cp <= 0x009f)) return false;
      if (!q) return true;
      const ch = String.fromCodePoint(cp).toLowerCase();
      const hex = cp.toString(16).toLowerCase().padStart(4, '0');
      return ch.includes(q) || hex.includes(q);
    });

    const buckets: Record<string, number[]> = {};
    for (const cp of filtered) {
      const cat = getUnicodeCategory(cp);
      if (!buckets[cat]) buckets[cat] = [];
      buckets[cat].push(cp);
    }

    return GROUP_META.filter((g) => buckets[g.id]?.length).map((g) => ({
      id: g.id,
      label: g.label,
      items: buckets[g.id],
    }));
  });

  function formatHex(cp: number): string {
    return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
  }

  async function copyGlyphChar(cp: number) {
    try {
      await navigator.clipboard.writeText(String.fromCodePoint(cp));
      glyphCopied = true;
      setTimeout(() => (glyphCopied = false), 1500);
    } catch {
      // ignored
    }
  }

  // --- Tab 3: Usage State ---
  const hasVariable = Boolean(variable?.weight);
  const isVariableOnly = Boolean(variable?.only);
  let usageMode = $state<'variable' | 'static'>(hasVariable ? 'variable' : 'static');
  let snippetTab = $state<'link' | 'font-face' | 'import'>('link');
  let copiedFile = $state<string | null>(null);

  const activeSnippetCode = $derived.by(() => {
    const cssUrl = usageMode === 'variable' ? variableCssUrl : staticCssUrl;
    if (snippetTab === 'link') {
      return `<link href="${cssUrl}" rel="stylesheet" />`;
    }
    if (snippetTab === 'import') {
      return `@import '${cssUrl}';`;
    }
    return usageMode === 'variable' ? variableFontFaceCss : staticFontFaceCss;
  });

  const fontFamilySnippet = $derived(`font-family: '${title}', sans-serif;`);

  async function copyFileUrl(file: string) {
    const url = `${cdnBase}/${namespace}/${file}`;
    try {
      await navigator.clipboard.writeText(url);
      copiedFile = file;
      setTimeout(() => {
        if (copiedFile === file) copiedFile = null;
      }, 1500);
    } catch {
      // ignored
    }
  }

  const waterfallSizes = [48, 36, 24, 18, 14];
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
  {#if activeTab === 'specimen'}
    <div class="space-y-8">
      <!-- Controls -->
      <div
        class="flex flex-col gap-5 rounded-2xl border border-line bg-surface-subtle/70 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8"
      >
        <div
          class="grid flex-1 gap-5 sm:grid-cols-2 {hasVarWidth
            ? 'lg:grid-cols-3'
            : 'lg:grid-cols-2'}"
        >
          <!-- Font Size -->
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <label
                for="spec-size"
                class="text-sm font-medium text-ink-secondary"
              >
                ขนาด
              </label>
              <span class="font-mono text-sm font-medium tabular-nums text-ink">
                {specimenSize}px
              </span>
            </div>
            <input
              id="spec-size"
              type="range"
              min="12"
              max="120"
              step="1"
              bind:value={specimenSize}
              class="block h-1.5 w-full cursor-pointer accent-primary"
            />
          </div>

          <!-- Weight -->
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <label
                for="spec-weight"
                class="text-sm font-medium text-ink-secondary"
              >
                น้ำหนัก
              </label>
              <span
                title={!hasVarWeight ? (weightLabels[specimenWeight] ?? String(specimenWeight)) : undefined}
                class="font-mono text-sm font-medium tabular-nums text-ink"
              >
                {specimenWeight}
              </span>
            </div>
            {#if hasVarWeight && variable?.weight}
              <input
                id="spec-weight"
                type="range"
                min={variable.weight.min}
                max={variable.weight.max}
                step="1"
                bind:value={specimenWeight}
                class="block h-1.5 w-full cursor-pointer accent-primary"
              />
            {:else}
              <input
                id="spec-weight"
                type="range"
                min="0"
                max={Math.max(0, sortedWeights.length - 1)}
                step="1"
                disabled={sortedWeights.length <= 1}
                value={staticWeightIndex}
                oninput={(e) => {
                  const idx = Number((e.currentTarget as HTMLInputElement).value);
                  specimenWeight = sortedWeights[idx] ?? defaultWeight;
                }}
                class="block h-1.5 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
              />
            {/if}
          </div>

          <!-- Variable Width (if supported) -->
          {#if hasVarWidth && variable?.width}
            <div class="space-y-2 sm:col-span-2 lg:col-span-1">
              <div class="flex items-center justify-between gap-2">
                <label
                  for="spec-width"
                  class="text-sm font-medium text-ink-secondary"
                >
                  ความกว้าง
                </label>
                <span class="font-mono text-sm font-medium tabular-nums text-ink">
                  {specimenWidth}%
                </span>
              </div>
              <input
                id="spec-width"
                type="range"
                min={variable.width.min}
                max={variable.width.max}
                step="0.5"
                bind:value={specimenWidth}
                class="block h-1.5 w-full cursor-pointer accent-primary"
              />
            </div>
          {/if}
        </div>

        <div class="flex w-full items-center justify-end gap-2 lg:w-auto lg:shrink-0">
          <PreviewPresetDropdown
            value={selectedPreset}
            onSelect={handlePresetSelect}
            variant="button"
            align="right"
          />
          <button
            type="button"
            onclick={handleShuffleSpecimen}
            disabled={!canShufflePreset}
            title={canShufflePreset ? 'สุ่มข้อความตัวอย่าง' : 'ชุดข้อความนี้ไม่สามารถสุ่มได้'}
            class="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface disabled:hover:text-ink-secondary"
          >
            <Shuffle class="h-3.5 w-3.5 shrink-0" />
            <span>สุ่ม</span>
          </button>
          <button
            type="button"
            onclick={() => {
              specimenSize = 42;
              specimenWeight = defaultWeight;
              specimenWidth = 100;
            }}
            class="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <RotateCcw class="h-3.5 w-3.5 shrink-0" />
            <span>รีเซ็ต</span>
          </button>
        </div>
      </div>

      <!-- Editable Specimen Box -->
      <div class="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <textarea
          bind:value={specimenText}
          oninput={() => (selectedPreset = 'custom')}
          rows="4"
          aria-label="ทดลองพิมพ์ข้อความ"
          class="min-h-48 max-h-[40rem] w-full resize-y bg-transparent text-ink placeholder-ink-subtle focus:outline-none"
          style="font-family: {previewFontFamily}; font-size: {specimenSize}px; font-weight: {specimenWeight}; font-stretch: {hasVarWidth ? `${specimenWidth}%` : 'normal'}; line-height: 1.45;"
        ></textarea>
      </div>

      <!-- Waterfall & Weights -->
      <div class="space-y-4">
        <h3 class="text-base font-semibold text-ink">
          เปรียบเทียบขนาด
        </h3>
        <div class="divide-y divide-line rounded-2xl border border-line bg-surface">
          {#each waterfallSizes as sz}
            <div class="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6">
              <span class="w-14 shrink-0 font-mono text-xs text-ink-subtle">{sz}px</span>
              <p
                class="min-w-0 flex-1 truncate text-ink"
                style="font-family: {previewFontFamily}; font-size: {sz}px; font-weight: {specimenWeight}; font-stretch: {hasVarWidth ? `${specimenWidth}%` : 'normal'}; line-height: 1.4;"
              >
                {singleLineSpecimen}
              </p>
            </div>
          {/each}
        </div>
      </div>

      {#if weights.length > 1}
        <div class="space-y-4">
          <h3 class="text-base font-semibold text-ink">
            เปรียบเทียบน้ำหนัก ({weights.length} น้ำหนัก)
          </h3>
          <div class="divide-y divide-line rounded-2xl border border-line bg-surface">
            {#each weights as w}
              <div class="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6">
                <span class="w-32 shrink-0 text-xs font-medium text-ink-muted">
                  {weightLabels[w] ?? w} ({w})
                </span>
                <p
                  class="min-w-0 flex-1 truncate text-2xl text-ink"
                  style="font-family: {previewFontFamily}; font-weight: {w}; font-stretch: {hasVarWidth ? `${specimenWidth}%` : 'normal'}; line-height: 1.4;"
                >
                  {singleLineSpecimen}
                </p>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>

  <!-- Tab 2: Glyphs -->
  {:else if activeTab === 'glyphs'}
    <div class="space-y-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="relative max-w-sm flex-1">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
          />
          <input
            type="search"
            bind:value={glyphSearch}
            placeholder="ค้นหาอักขระหรือรหัส (เช่น ก, 0E01, U+0E01)..."
            class="w-full rounded-xl border border-line bg-surface py-2 pr-3.5 pl-10 text-sm text-ink placeholder-ink-subtle focus:border-line-strong focus:outline-none"
          />
        </div>
        {#if codepoints}
          <span class="text-xs text-ink-muted">
            รองรับทั้งหมด <strong class="text-ink">{codepoints.length}</strong> อักขระ
          </span>
        {/if}
      </div>

      {#if glyphsLoading}
        <div class="py-12 text-center text-sm text-ink-muted">
          กำลังโหลดตารางอักขระ...
        </div>
      {:else if glyphsError}
        <div class="rounded-xl border border-danger-line bg-danger-soft p-4 text-sm text-danger-ink">
          เกิดข้อผิดพลาด: {glyphsError}
        </div>
      {:else if groupedGlyphs.length === 0}
        <div class="py-12 text-center text-sm text-ink-muted">
          ไม่พบอักขระที่ตรงกับคำค้นหา
        </div>
      {:else}
        <div class="space-y-8">
          {#each groupedGlyphs as group}
            <div class="space-y-3">
              <h3 class="text-sm font-semibold text-ink-secondary">
                {group.label}
                <span class="ml-1.5 font-normal text-ink-subtle">({group.items.length})</span>
              </h3>
              <div class="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12">
                {#each group.items as cp}
                  <button
                    type="button"
                    onclick={() => (selectedGlyph = cp)}
                    title={formatHex(cp)}
                    class="flex aspect-square flex-col items-center justify-center rounded-xl border transition-colors {selectedGlyph ===
                    cp
                      ? 'border-accent bg-accent-soft text-accent-ink'
                      : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-subtle'}"
                  >
                    <span
                      class="text-2xl leading-none"
                      style="font-family: {previewFontFamily}; font-weight: {defaultWeight};"
                    >
                      {String.fromCodePoint(cp)}
                    </span>
                    <span class="mt-1 font-mono text-[10px] text-ink-subtle">
                      {cp.toString(16).toUpperCase().padStart(4, '0')}
                    </span>
                  </button>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      {/if}

      {#if selectedGlyph !== null}
        <div
          class="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-2xl border border-accent-line bg-accent-soft/95 p-3 shadow-lg backdrop-blur-md sm:gap-4 sm:p-4"
        >
          <div class="flex min-w-0 items-center gap-3 sm:gap-4">
            <div
              class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-3xl text-ink sm:h-16 sm:w-16 sm:text-4xl"
              style="font-family: {previewFontFamily}; font-weight: {defaultWeight};"
            >
              {String.fromCodePoint(selectedGlyph)}
            </div>
            <div class="min-w-0 space-y-0.5 text-sm">
              <div class="font-mono font-semibold text-ink">
                {formatHex(selectedGlyph)}
              </div>
              <div class="truncate font-mono text-xs text-ink-muted">
                HTML: &amp;#{selectedGlyph}; / &amp;#x{selectedGlyph.toString(16).toUpperCase()};
              </div>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onclick={() => selectedGlyph !== null && copyGlyphChar(selectedGlyph)}
              aria-label={glyphCopied ? 'คัดลอกแล้ว' : 'คัดลอกตัวอักษร'}
              title={glyphCopied ? 'คัดลอกแล้ว' : 'คัดลอกตัวอักษร'}
              class="inline-flex items-center gap-1.5 rounded-lg bg-primary p-2 text-xs font-medium text-on-primary hover:bg-primary-hover sm:px-3 sm:py-1.5"
            >
              {#if glyphCopied}
                <Check class="h-4 w-4 text-success sm:h-3.5 sm:w-3.5" />
                <span class="hidden sm:inline">คัดลอกแล้ว</span>
              {:else}
                <Copy class="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span class="hidden sm:inline">คัดลอกตัวอักษร</span>
              {/if}
            </button>
            <button
              type="button"
              onclick={() => (selectedGlyph = null)}
              aria-label="ปิดรายละเอียดอักขระ"
              class="rounded-lg p-2 text-ink-muted hover:bg-surface-emphasis/70 sm:p-1.5"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
        </div>
      {/if}
    </div>

  <!-- Tab 3: Usage -->
  {:else if activeTab === 'usage'}
    {#if external}
      <div class="space-y-6">
        <div
          class="rounded-2xl border border-warning-line bg-warning-soft/70 p-5 text-sm text-warning-ink"
        >
          ฟอนต์นี้ไม่มีลิงก์ CDN ใน Thai Web Fonts เนื่องจากข้อจำกัดของสัญญาอนุญาต กรุณาดาวน์โหลดไฟล์ฟอนต์โดยตรงจากปุ่มดาวน์โหลดด้านบน
        </div>
        {@render usageExtra?.()}
      </div>
    {:else}
      <div class="space-y-6">
        <!-- Variable / Static Switcher -->
        {#if hasVariable}
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2 text-sm text-ink-muted">
              <Sparkles class="h-4 w-4 text-accent" />
              <span>
                ฟอนต์นี้รองรับ <strong class="font-semibold text-ink">Variable Fonts</strong>
                ({hasVarWidth ? 'ปรับน้ำหนักและความกว้างได้' : 'ปรับน้ำหนักได้'})
              </span>
            </div>

            {#if !isVariableOnly}
              <div class="inline-flex rounded-lg bg-surface-muted p-1">
                <button
                  type="button"
                  onclick={() => (usageMode = 'variable')}
                  class="rounded-md px-3 py-1 text-xs font-medium transition-colors {usageMode ===
                  'variable'
                    ? 'bg-canvas text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'}"
                >
                  Variable
                </button>
                <button
                  type="button"
                  onclick={() => (usageMode = 'static')}
                  class="rounded-md px-3 py-1 text-xs font-medium transition-colors {usageMode ===
                  'static'
                    ? 'bg-canvas text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'}"
                >
                  Static
                </button>
              </div>
            {/if}
          </div>
        {/if}

        <!-- Code Snippet Tabs -->
        <div class="space-y-3">
          <div class="flex w-fit items-center gap-1 rounded-xl bg-surface-muted p-1">
            <button
              type="button"
              onclick={() => (snippetTab = 'link')}
              class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors {snippetTab ===
              'link'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              &lt;link&gt;
            </button>
            <button
              type="button"
              onclick={() => (snippetTab = 'font-face')}
              class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors {snippetTab ===
              'font-face'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              @font-face
            </button>
            <button
              type="button"
              onclick={() => (snippetTab = 'import')}
              class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors {snippetTab ===
              'import'
                ? 'bg-canvas text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'}"
            >
              @import
            </button>
          </div>

          <CodeBlock code={activeSnippetCode} />
        </div>

        <!-- font-family CSS -->
        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-ink">ใช้ CSS ด้านล่างนี้เพื่อกำหนดฟอนต์</h3>
          <CodeBlock code={fontFamilySnippet} />
        </div>

        <!-- Available .woff2 Files -->
        {#if files.length > 0}
          <div class="overflow-hidden rounded-2xl border border-line bg-surface">
            <div
              class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3"
            >
              <h3 class="text-sm font-semibold text-ink">
                รายชื่อไฟล์ WOFF2 ทั้งหมด
                <span class="ml-1 font-normal text-ink-muted">({files.length} ไฟล์)</span>
              </h3>
              <div class="flex flex-wrap items-center gap-2">
                <a
                  href={`https://github.com/lazywasabi/thai-web-fonts/tree/main/fonts/${namespace}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
                >
                  <span>GitHub</span>
                  <ExternalLink class="h-3 w-3 opacity-60" />
                </a>
                <a
                  href={`${cdnBase}/${namespace}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
                >
                  <span>jsDelivr</span>
                  <ExternalLink class="h-3 w-3 opacity-60" />
                </a>
              </div>
            </div>

            <div class="max-h-80 divide-y divide-line-subtle overflow-y-auto">
              {#each files as file}
                <div class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                  <a
                    href={`${cdnBase}/${namespace}/${file}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="truncate font-mono text-ink-secondary hover:text-accent hover:underline"
                  >
                    {file}
                  </a>
                  <button
                    type="button"
                    onclick={() => copyFileUrl(file)}
                    class="inline-flex shrink-0 items-center gap-1 rounded-md border border-line px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-surface-muted"
                  >
                    {#if copiedFile === file}
                      <Check class="h-3 w-3 text-success" />
                      <span>คัดลอกแล้ว</span>
                    {:else}
                      <Copy class="h-3 w-3" />
                      <span>คัดลอก URL</span>
                    {/if}
                  </button>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    {/if}
  {/if}
</div>
