<script lang="ts">
import { BookType, Plus, SlidersHorizontal, Trash2 } from '@lucide/svelte';
import { onMount, tick } from 'svelte';
import { type Locale, UI_TEXT } from '../../i18n/ui';
import {
  createPlaygroundFontLoader,
  type PlaygroundFontLoader,
  type PlaygroundFontStatus,
} from '../../lib/playground-font-loader';
import BottomSheet from '../BottomSheet.svelte';
import SegmentedToggle, { type ToggleOption } from '../SegmentedToggle.svelte';
import AddBlockDialog from './AddBlockDialog.svelte';
import BlockStyleInspector from './BlockStyleInspector.svelte';
import PlaygroundBlockItem from './PlaygroundBlockItem.svelte';
import {
  type AddBlockChoice,
  clampWeightForFont,
  clampWidthForFont,
  createBlockId,
  createBlocksFromChoice,
  type PlaygroundBlock,
  type PlaygroundFontItem,
} from './types';
import UsedFontsPanel from './UsedFontsPanel.svelte';

interface Props {
  fonts: PlaygroundFontItem[];
  locale?: Locale;
}

const STORAGE_KEY = 'twf:playground-v2';

let { fonts, locale = 'th' }: Props = $props();

const t = $derived(UI_TEXT[locale].playground);

type InspectorTab = 'style' | 'fonts';
type MobileSheet = null | 'style' | 'fonts';

let blocks = $state<PlaygroundBlock[]>([]);
let selectedBlockId = $state<string | null>(null);
let editingBlockId = $state<string | null>(null);
let showMobileToolbar = $state(true);
let inspectorTab = $state<InspectorTab>('style');
let mobileSheet = $state<MobileSheet>(null);
let addBlockOpen = $state(false);
let insertAfterId = $state<string | null>(null);
let fontStatuses = $state<Record<string, PlaygroundFontStatus>>({});
let storageReady = $state(false);

let fontLoader = $state.raw<PlaygroundFontLoader | null>(null);

const fontByNamespace = $derived(new Map(fonts.map((f) => [f.namespace, f])));

const selectedBlock = $derived(
  blocks.find((b) => b.id === selectedBlockId) ?? null,
);

const selectedBlockFont = $derived(
  selectedBlock
    ? (fontByNamespace.get(selectedBlock.fontNamespace) ?? fonts[0])
    : null,
);

const usedFonts = $derived.by(() => {
  const seen = new Set<string>();
  const result: PlaygroundFontItem[] = [];
  for (const b of blocks) {
    if (seen.has(b.fontNamespace)) continue;
    seen.add(b.fontNamespace);
    const font = fontByNamespace.get(b.fontNamespace);
    if (font) result.push(font);
  }
  return result;
});

const usedNamespaces = $derived(usedFonts.map((font) => font.namespace));

const inspectorTabOptions = $derived<ToggleOption<InspectorTab>[]>([
  { value: 'style', label: t.tabStyle, icon: SlidersHorizontal },
  {
    value: 'fonts',
    label: `${t.tabFonts} (${usedFonts.length})`,
    icon: BookType,
  },
]);

function focusBlockTextarea(id: string) {
  void tick().then(() => {
    const el = document.querySelector<HTMLTextAreaElement>(
      `textarea[data-block-id="${CSS.escape(id)}"]`,
    );
    el?.focus();
  });
}

function openMobileStyleSheet(blockId?: string) {
  const targetId = blockId ?? selectedBlockId;
  if (blockId) selectedBlockId = blockId;
  editingBlockId = null;
  mobileSheet = 'style';
  if (!targetId) return;
  void tick().then(() => {
    const el = document.querySelector<HTMLElement>(
      `[data-block-wrapper="${CSS.escape(targetId)}"]`,
    );
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const visibleBottom = window.innerHeight * 0.45;
    if (rect.top < 72 || rect.bottom > visibleBottom) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
}

function updateBlock(id: string, patch: Partial<PlaygroundBlock>) {
  blocks = blocks.map((b) => (b.id === id ? { ...b, ...patch } : b));
}

function openAddBlockDialog(afterId: string | null = null) {
  insertAfterId = afterId;
  addBlockOpen = true;
}

function handleAddBlockChoice(choice: AddBlockChoice) {
  const afterId = insertAfterId;
  insertAfterId = null;

  const afterIdx = afterId ? blocks.findIndex((b) => b.id === afterId) : -1;
  const inheritedFont =
    afterIdx !== -1
      ? blocks[afterIdx].fontNamespace
      : blocks[blocks.length - 1]?.fontNamespace;

  const added = createBlocksFromChoice(choice, fonts, inheritedFont);
  if (added.length === 0) return;

  if (afterIdx !== -1) {
    const updated = [...blocks];
    updated.splice(afterIdx + 1, 0, ...added);
    blocks = updated;
  } else {
    blocks = [...blocks, ...added];
  }

  selectedBlockId = added[0].id;
  showMobileToolbar = true;
  if (choice === 'blank') {
    editingBlockId = added[0].id;
    focusBlockTextarea(added[0].id);
  }
}

function duplicateBlock(id: string) {
  const idx = blocks.findIndex((b) => b.id === id);
  if (idx === -1) return;
  const copy: PlaygroundBlock = { ...blocks[idx], id: createBlockId() };
  const next = [...blocks];
  next.splice(idx + 1, 0, copy);
  blocks = next;
  selectedBlockId = copy.id;
  showMobileToolbar = true;
}

function deleteBlock(id: string) {
  const idx = blocks.findIndex((b) => b.id === id);
  if (idx === -1) return;
  const next = blocks.filter((b) => b.id !== id);
  blocks = next;
  if (selectedBlockId === id) {
    selectedBlockId = next[Math.min(idx, next.length - 1)]?.id ?? null;
  }
  if (editingBlockId === id) {
    editingBlockId = null;
  }
}

function moveBlock(id: string, delta: -1 | 1) {
  const idx = blocks.findIndex((b) => b.id === id);
  const target = idx + delta;
  if (idx === -1 || target < 0 || target >= blocks.length) return;
  const next = [...blocks];
  const [moved] = next.splice(idx, 1);
  next.splice(target, 0, moved);
  blocks = next;
}

function getDefaultStyleForFont(
  font: PlaygroundFontItem,
): Partial<PlaygroundBlock> {
  return {
    fontSize: 18,
    fontWeight: clampWeightForFont(font.defaultWeight, font),
    fontWidth: clampWidthForFont(100, font),
    italic: false,
    textAlign: 'left',
    letterSpacing: 0,
    lineHeight: 1.6,
    textColor: '',
    bgColor: '',
  };
}

function resetSelectedBlockStyle() {
  if (!selectedBlock) return;
  const font = fontByNamespace.get(selectedBlock.fontNamespace) ?? fonts[0];
  updateBlock(selectedBlock.id, getDefaultStyleForFont(font));
}

function resetAllBlocksStyles() {
  blocks = blocks.map((b) => {
    const font = fontByNamespace.get(b.fontNamespace) ?? fonts[0];
    return {
      ...b,
      ...getDefaultStyleForFont(font),
    };
  });
}

function requestResetAll() {
  if (blocks.length === 0) return;
  if (window.confirm(`${t.confirmTitleReset}\n${t.confirmDescReset}`)) {
    resetAllBlocksStyles();
  }
}

function requestClearAll() {
  if (blocks.length === 0) return;
  if (window.confirm(`${t.confirmTitleClear}\n${t.confirmDescClear}`)) {
    blocks = [];
    selectedBlockId = null;
    editingBlockId = null;
  }
}

// Load fonts lazily whenever blocks change
$effect(() => {
  if (!fontLoader) return;
  for (const b of blocks) {
    const font = fontByNamespace.get(b.fontNamespace);
    if (font) {
      fontLoader.ensureLoaded(font, b.fontWeight, b.italic);
    }
  }
});

// Persist to localStorage
$effect(() => {
  if (!storageReady || typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ blocks }));
  } catch {
    // Ignore storage quota errors
  }
});

onMount(() => {
  fontLoader = createPlaygroundFontLoader((ns, status) => {
    fontStatuses = { ...fontStatuses, [ns]: status };
  });

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'blocks' in parsed &&
        Array.isArray((parsed as { blocks: unknown }).blocks)
      ) {
        const valid: PlaygroundBlock[] = [];
        for (const item of (parsed as { blocks: unknown[] }).blocks) {
          if (
            typeof item === 'object' &&
            item !== null &&
            typeof (item as PlaygroundBlock).id === 'string' &&
            typeof (item as PlaygroundBlock).text === 'string' &&
            typeof (item as PlaygroundBlock).fontNamespace === 'string'
          ) {
            const b = item as PlaygroundBlock;
            const font = fontByNamespace.get(b.fontNamespace) ?? fonts[0];
            valid.push({
              id: b.id,
              text: b.text,
              fontNamespace: font.namespace,
              fontSize: Number.isFinite(b.fontSize)
                ? Math.min(120, Math.max(12, b.fontSize))
                : 18,
              fontWeight: clampWeightForFont(
                Number.isFinite(b.fontWeight)
                  ? b.fontWeight
                  : font.defaultWeight,
                font,
              ),
              fontWidth: clampWidthForFont(
                Number.isFinite(b.fontWidth) ? b.fontWidth : 100,
                font,
              ),
              italic: Boolean(b.italic),
              textAlign:
                b.textAlign === 'center' ||
                b.textAlign === 'right' ||
                b.textAlign === 'justify'
                  ? b.textAlign
                  : 'left',
              letterSpacing: Number.isFinite(b.letterSpacing)
                ? Math.min(0.3, Math.max(-0.08, b.letterSpacing))
                : 0,
              lineHeight: Number.isFinite(b.lineHeight)
                ? Math.min(2.5, Math.max(1.0, b.lineHeight))
                : 1.6,
              textColor: typeof b.textColor === 'string' ? b.textColor : '',
              bgColor: typeof b.bgColor === 'string' ? b.bgColor : '',
            });
          }
        }
        blocks = valid;
        selectedBlockId = valid[0]?.id ?? null;
      }
    }
  } catch {
    // Ignore invalid stored state
  }

  storageReady = true;

  return () => {
    fontLoader?.destroy();
    fontLoader = null;
  };
});
</script>

<div
  class="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8 lg:pb-12 {mobileSheet === 'style'
    ? 'max-lg:pb-[50dvh]'
    : ''}"
>
  <!-- Main Workspace Grid -->
  <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
    <!-- Left: Notion-like Block Canvas -->
    <div class="rounded-2xl border border-line bg-surface shadow-xs">
      <div class="space-y-1.5 px-3 pt-5 pb-4 sm:px-5 sm:pt-6 lg:px-7">
        {#if blocks.length === 0}
          <div class="flex flex-col items-center justify-center py-16 text-center sm:py-20">
            <p class="text-base font-semibold text-ink">{t.emptyCanvasTitle}</p>
            <p class="mt-1 text-sm text-ink-muted">{t.emptyCanvasSubtitle}</p>
            <button
              type="button"
              onclick={() => openAddBlockDialog(null)}
              class="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              <Plus class="h-4 w-4" />
              <span>{t.addBlock}</span>
            </button>
          </div>
        {:else}
          {#each blocks as block, i (block.id)}
            {const blockFont = $derived(fontByNamespace.get(block.fontNamespace) ?? fonts[0])}
            <PlaygroundBlockItem
              {locale}
              {block}
              font={blockFont}
              index={i}
              total={blocks.length}
              isSelected={block.id === selectedBlockId}
              isEditing={block.id === editingBlockId}
              isEditMode={editingBlockId !== null}
              showMobileToolbar={showMobileToolbar}
              fontStatus={fontStatuses[block.fontNamespace] ?? 'idle'}
              onSelect={() => {
                if (selectedBlockId === block.id) {
                  if (editingBlockId !== block.id) {
                    showMobileToolbar = !showMobileToolbar;
                  }
                } else {
                  selectedBlockId = block.id;
                  showMobileToolbar = true;
                }
              }}
              onStartEdit={() => {
                selectedBlockId = block.id;
                editingBlockId = block.id;
                showMobileToolbar = true;
                if (mobileSheet === 'style') mobileSheet = null;
              }}
              onEndEdit={() => {
                if (editingBlockId === block.id) editingBlockId = null;
              }}
              onOpenMobileStyle={() => {
                selectedBlockId = block.id;
                showMobileToolbar = true;
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  openMobileStyleSheet(block.id);
                } else {
                  inspectorTab = 'style';
                }
              }}
              onTextChange={(text) => updateBlock(block.id, { text })}
              onAddAfter={() => openAddBlockDialog(block.id)}
              onMoveUp={() => moveBlock(block.id, -1)}
              onMoveDown={() => moveBlock(block.id, 1)}
              onDuplicate={() => duplicateBlock(block.id)}
              onDelete={() => deleteBlock(block.id)}
            />
          {/each}
        {/if}
      </div>

      <!-- Add Block & Clear Footer Bar -->
      {#if blocks.length > 0}
        <div
          class="flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-line bg-surface-subtle/60 px-3.5 py-2.5 sm:px-5"
        >
          <button
            type="button"
            onclick={() => openAddBlockDialog(null)}
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong bg-surface px-4 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-ink-subtle hover:bg-surface-muted hover:text-ink sm:flex-initial"
          >
            <Plus class="h-3.5 w-3.5" />
            <span>{t.addBlock}</span>
          </button>

          <button
            type="button"
            onclick={requestClearAll}
            class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:border-danger-line hover:bg-danger-soft hover:text-danger-ink"
          >
            <Trash2 class="h-3.5 w-3.5" />
            <span>{t.clearAll}</span>
          </button>
        </div>
      {/if}
    </div>

    <!-- Right: Desktop Sticky Inspector Panel (lg+) -->
    <aside
      class="sticky top-20 hidden max-h-[calc(100svh-6.5rem)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs lg:flex"
    >
      <div class="border-b border-line bg-surface-subtle/70 p-3">
        <SegmentedToggle
          options={inspectorTabOptions}
          bind:value={inspectorTab}
          size="sm"
          rounded="lg"
          bordered={true}
          class="grid h-9 w-full grid-cols-2"
          ariaLabel={t.tabStyle}
        />
      </div>

      <div
        class="flex-1 overflow-y-auto p-4 [scrollbar-color:var(--color-line-strong)_transparent] [scrollbar-width:thin]"
      >
        {#if inspectorTab === 'style'}
          <BlockStyleInspector
            {locale}
            block={selectedBlock}
            {fonts}
            {usedNamespaces}
            totalBlocks={blocks.length}
            onUpdate={(patch) => {
              if (selectedBlock) updateBlock(selectedBlock.id, patch);
            }}
            onResetBlock={resetSelectedBlockStyle}
            onResetAll={requestResetAll}
            size="sm"
            idPrefix="desktop-inspector"
          />
        {:else}
          <UsedFontsPanel {locale} {usedFonts} />
        {/if}
      </div>
    </aside>
  </div>
</div>

<!-- Mobile Sticky Bottom Bar (< lg) -->
<div
  class="sticky bottom-0 z-30 border-t border-line bg-canvas/95 px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md lg:hidden"
>
  <div class="mx-auto flex max-w-xl items-center gap-2">
    <button
      type="button"
      onclick={() => openMobileStyleSheet()}
      disabled={!selectedBlock}
      class="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted disabled:opacity-40"
    >
      <SlidersHorizontal class="h-3.5 w-3.5 shrink-0 text-ink" />
      <span class="truncate">{t.mobileStyleButton}</span>
    </button>

    <button
      type="button"
      onclick={() => (mobileSheet = 'fonts')}
      class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-hover"
    >
      <BookType class="h-3.5 w-3.5 shrink-0" />
      <span>{t.mobileFontsButton}</span>
      <span
        class="rounded-full bg-on-primary/20 px-1.5 py-0.5 text-[10px] leading-none font-bold"
      >
        {usedFonts.length}
      </span>
    </button>

    <button
      type="button"
      onclick={() => openAddBlockDialog(null)}
      aria-label={t.addBlock}
      title={t.addBlock}
      class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
    >
      <Plus class="h-4 w-4" />
    </button>
  </div>
</div>

<!-- Mobile Style Bottom Sheet (< lg, floating so preview stays crisp and scrollable) -->
<div class="lg:hidden">
  <BottomSheet
    {locale}
    open={mobileSheet === 'style'}
    onClose={() => (mobileSheet = null)}
    mobileOnly={false}
    id="playground-style-sheet"
    variant="floating"
    ariaLabel={t.tabStyle}
    closeAriaLabel={t.closeSheet}
    bodyClass="max-h-[42dvh] overflow-y-auto px-5 pt-4 pb-6"
  >
    {#snippet header()}
      <SlidersHorizontal class="h-4 w-4 shrink-0 text-ink" />
      <span class="shrink-0 text-sm font-semibold text-ink">{t.tabStyle}</span>
      {#if selectedBlockFont}
        <span
          class="truncate rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
        >
          {selectedBlockFont.title}
        </span>
      {/if}
    {/snippet}

    <BlockStyleInspector
      {locale}
      block={selectedBlock}
      {fonts}
      {usedNamespaces}
      totalBlocks={blocks.length}
      onUpdate={(patch) => {
        if (selectedBlock) updateBlock(selectedBlock.id, patch);
      }}
      onResetBlock={resetSelectedBlockStyle}
      onResetAll={requestResetAll}
      size="md"
      idPrefix="mobile-inspector"
    />
  </BottomSheet>
</div>

<!-- Mobile Font Info Bottom Sheet (< lg) -->
<BottomSheet
  {locale}
  open={mobileSheet === 'fonts'}
  onClose={() => (mobileSheet = null)}
  mobileOnly={false}
  id="playground-fonts-sheet"
  variant="modal"
  ariaLabel={t.tabFonts}
  backdropAriaLabel={t.closeSheet}
  bodyClass="max-h-[75vh] overflow-y-auto px-5 pt-4 pb-8"
>
  {#snippet header()}
    <BookType class="h-4 w-4 text-ink" />
    <span class="text-sm font-semibold text-ink">{t.mobileFontsButton}</span>
  {/snippet}

  <UsedFontsPanel {locale} {usedFonts} />
</BottomSheet>

<!-- Add Block Dialog -->
<AddBlockDialog
  {locale}
  open={addBlockOpen}
  onClose={() => {
    addBlockOpen = false;
    insertAfterId = null;
  }}
  onSelect={handleAddBlockChoice}
/>
