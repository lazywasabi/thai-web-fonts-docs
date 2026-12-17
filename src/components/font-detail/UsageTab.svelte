<script lang="ts">
import { Check, Copy, ExternalLink, Sparkles } from '@lucide/svelte';
import type { Snippet } from 'svelte';
import CodeBlock from '../CodeBlock.svelte';

interface Props {
  title: string;
  namespace: string;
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
  usageExtra?: Snippet;
}

let {
  title,
  namespace,
  variable,
  external = false,
  files,
  cdnBase,
  staticCssUrl,
  variableCssUrl,
  staticFontFaceCss,
  variableFontFaceCss,
  usageExtra,
}: Props = $props();

const hasVariable = $derived(Boolean(variable?.weight));
const hasVarWidth = $derived(Boolean(variable?.width));
const isVariableOnly = $derived(Boolean(variable?.only));

let usageMode = $state<'variable' | 'static'>(
  variable?.weight ? 'variable' : 'static',
);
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
</script>

{#if external}
  <div id="usage-code" class="scroll-mt-20 space-y-6">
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
    <div id="usage-code" class="scroll-mt-20 space-y-3">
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
                aria-label={`คัดลอก URL ของ ${file}`}
                title="คัดลอก URL"
                class="inline-flex shrink-0 items-center gap-1 rounded-md border border-line p-1.5 text-[11px] font-medium text-ink-muted hover:bg-surface-muted sm:px-2 sm:py-1"
              >
                {#if copiedFile === file}
                  <Check class="h-3.5 w-3.5 text-success sm:h-3 sm:w-3" />
                  <span class="hidden sm:inline">คัดลอกแล้ว</span>
                {:else}
                  <Copy class="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                  <span class="hidden sm:inline">คัดลอก URL</span>
                {/if}
              </button>
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </div>
{/if}
