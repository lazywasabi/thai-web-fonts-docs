<script lang="ts">
import { Check, Copy, Search, X } from '@lucide/svelte';

interface Props {
  namespace: string;
  defaultWeight: number;
  previewFontFamily: string;
  active: boolean;
}

let { namespace, defaultWeight, previewFontFamily, active }: Props = $props();

interface GlyphGroup {
  id: string;
  label: string;
  items: number[];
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
    glyphsError =
      err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลอักขระได้';
  } finally {
    glyphsLoading = false;
  }
}

let wasActive = false;
$effect(() => {
  if (active && !wasActive) {
    wasActive = true;
    loadGlyphs();
  } else if (!active) {
    wasActive = false;
  }
});

function getUnicodeCategory(cp: number): string {
  if (cp >= 0x0e00 && cp <= 0x0e7f) return 'thai';
  if ((cp >= 0x0030 && cp <= 0x0039) || (cp >= 0x0e50 && cp <= 0x0e59))
    return 'numbers';
  if ((cp >= 0x0041 && cp <= 0x005a) || (cp >= 0x0061 && cp <= 0x007a))
    return 'latin';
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
  if ((cp >= 0x20a0 && cp <= 0x20cf) || (cp >= 0x2100 && cp <= 0x27bf))
    return 'symbols';
  return 'other';
}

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
</script>

{#if active}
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
          <div
            class="space-y-3"
            style="content-visibility: auto; contain-intrinsic-size: auto 300px;"
          >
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
{/if}
