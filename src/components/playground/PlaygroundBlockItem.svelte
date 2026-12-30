<script lang="ts">
import {
  ArrowDown,
  ArrowUp,
  Copy,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
} from '@lucide/svelte';
import { type Locale, UI_TEXT } from '../../i18n/ui';
import type { PlaygroundFontStatus } from '../../lib/playground-font-loader';
import {
  getPlaygroundFontFamily,
  type PlaygroundBlock,
  type PlaygroundFontItem,
} from './types';

interface Props {
  block: PlaygroundBlock;
  font: PlaygroundFontItem;
  index: number;
  total: number;
  isSelected?: boolean;
  isEditing?: boolean;
  isEditMode?: boolean;
  showMobileToolbar?: boolean;
  fontStatus: PlaygroundFontStatus;
  onSelect: () => void;
  onStartEdit: () => void;
  onEndEdit: () => void;
  onOpenMobileStyle: () => void;
  onTextChange: (text: string) => void;
  onAddAfter: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  locale?: Locale;
}

let {
  block,
  font,
  index,
  total,
  isSelected = false,
  isEditing = false,
  isEditMode = false,
  showMobileToolbar = true,
  fontStatus,
  onSelect,
  onStartEdit,
  onEndEdit,
  onOpenMobileStyle,
  onTextChange,
  onAddAfter,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
  locale = 'th',
}: Props = $props();

const t = $derived(UI_TEXT[locale].playground);

let textareaEl = $state<HTMLTextAreaElement | null>(null);

const fontFamily = $derived(getPlaygroundFontFamily(block.fontNamespace));
const hasVarWidth = $derived(Boolean(font.variable?.width));
const hasBg = $derived(block.bgColor.trim() !== '');
const isEmpty = $derived(block.text.length === 0);

function syncHeight(el: HTMLTextAreaElement) {
  el.style.height = '0px';
  el.style.height = `${Math.max(el.scrollHeight, 28)}px`;
}

function handleEditClick(e: MouseEvent) {
  e.stopPropagation();
  if (isEditing) {
    onEndEdit();
    textareaEl?.blur();
    if (e.detail > 0) (e.currentTarget as HTMLButtonElement).blur();
    return;
  }
  onStartEdit();
  if (!textareaEl) return;
  textareaEl.focus();
  const len = textareaEl.value.length;
  textareaEl.setSelectionRange(len, len);
}

function blurIfPointer(e: MouseEvent) {
  if (e.detail > 0) {
    (e.currentTarget as HTMLButtonElement).blur();
  }
}

$effect(() => {
  const el = textareaEl;
  if (!el) return;
  void block.text;
  void block.fontSize;
  void block.fontWeight;
  void block.fontWidth;
  void block.italic;
  void block.letterSpacing;
  void block.lineHeight;
  void block.fontNamespace;
  void block.bgColor;
  void fontStatus;
  syncHeight(el);
});

$effect(() => {
  const el = textareaEl;
  if (!el) return;
  let lastWidth = el.clientWidth;
  const ro = new ResizeObserver(() => {
    const w = el.clientWidth;
    if (w === 0 || w === lastWidth) return;
    lastWidth = w;
    syncHeight(el);
  });
  ro.observe(el);

  let cancelled = false;
  document.fonts?.ready.then(() => {
    if (!cancelled) syncHeight(el);
  });

  return () => {
    cancelled = true;
    ro.disconnect();
  };
});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  data-block-wrapper={block.id}
  onclick={onSelect}
  class="group relative scroll-mt-24 rounded-xl transition-[background-color,box-shadow] duration-150 hover:bg-surface-subtle/50 hover:ring-1 hover:ring-accent/30 focus-within:ring-1 focus-within:ring-accent/30 {isSelected &&
  showMobileToolbar
    ? 'max-lg:ring-1 max-lg:ring-accent/30'
    : ''}"
>
  <!-- Subtle left selection bar flush with editor edge (zero layout shift) -->
  <span
    aria-hidden="true"
    class="pointer-events-none absolute top-1 bottom-1 -left-3 w-[3px] rounded-r-full bg-accent transition-opacity duration-150 sm:-left-5 lg:-left-7 {isSelected
      ? 'opacity-80'
      : 'opacity-0'}"
  ></span>

  <!-- Floating overlay toolbar (takes zero vertical space when hidden) -->
  <div
    class="pointer-events-none absolute right-0 bottom-full z-20 mb-1 flex items-center gap-1 rounded-lg border border-line bg-canvas/95 px-1.5 py-0.5 opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-150 after:absolute after:inset-x-0 after:-bottom-1.5 after:h-1.5 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 {isSelected &&
    showMobileToolbar
      ? 'max-lg:pointer-events-auto max-lg:opacity-100'
      : ''}"
  >
    <!-- Font info pill -->
    <button
      type="button"
      onclick={(e) => {
        e.stopPropagation();
        onOpenMobileStyle();
        blurIfPointer(e);
      }}
      class="inline-flex max-w-44 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
    >
      <span class="truncate">{font.title}</span>
      <span class="hidden text-ink-subtle sm:inline">·</span>
      <span class="hidden shrink-0 font-mono text-[10px] text-ink-muted sm:inline">
        {block.fontSize}px
      </span>
      {#if fontStatus === 'loading'}
        <LoaderCircle
          class="h-3 w-3 shrink-0 animate-spin text-accent"
          aria-label={t.loadingFont}
        />
      {/if}
    </button>

    <span class="h-3.5 w-px bg-line" aria-hidden="true"></span>

    <!-- Action buttons -->
    <button
      type="button"
      onmousedown={(e) => {
        if (isEditing) e.preventDefault();
      }}
      onclick={handleEditClick}
      aria-pressed={isEditing}
      aria-label={t.editBlock}
      title={t.editBlock}
      class="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink lg:hidden {isEditing
        ? 'bg-surface-muted text-accent'
        : ''}"
    >
      <Pencil class="h-3.5 w-3.5" />
    </button>

    <button
      type="button"
      onclick={(e) => {
        e.stopPropagation();
        onAddAfter();
        blurIfPointer(e);
      }}
      aria-label={t.addBlockAfter}
      title={t.addBlockAfter}
      class="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
    >
      <Plus class="h-3.5 w-3.5" />
    </button>

    <button
      type="button"
      onclick={(e) => {
        e.stopPropagation();
        onMoveUp();
        blurIfPointer(e);
      }}
      disabled={index === 0}
      aria-label={t.moveUp}
      title={t.moveUp}
      class="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
    >
      <ArrowUp class="h-3.5 w-3.5" />
    </button>

    <button
      type="button"
      onclick={(e) => {
        e.stopPropagation();
        onMoveDown();
        blurIfPointer(e);
      }}
      disabled={index === total - 1}
      aria-label={t.moveDown}
      title={t.moveDown}
      class="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
    >
      <ArrowDown class="h-3.5 w-3.5" />
    </button>

    <button
      type="button"
      onclick={(e) => {
        e.stopPropagation();
        onDuplicate();
        blurIfPointer(e);
      }}
      aria-label={t.duplicate}
      title={t.duplicate}
      class="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
    >
      <Copy class="h-3.5 w-3.5" />
    </button>

    <button
      type="button"
      onclick={(e) => {
        e.stopPropagation();
        onDelete();
        blurIfPointer(e);
      }}
      aria-label={t.deleteBlock}
      title={t.deleteBlock}
      class="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger-ink"
    >
      <Trash2 class="h-3.5 w-3.5" />
    </button>
  </div>

  <!-- Editable block surface (tight natural spacing) -->
  <div
    class="transition-[background-color,padding,border-color] duration-150 {hasBg
      ? 'rounded-xl px-4 py-3 sm:px-5 sm:py-3.5'
      : isEmpty
        ? 'rounded-xl border border-dashed border-line-strong/80 bg-surface-subtle/40 px-3 py-2.5 sm:px-4 sm:py-3'
        : 'px-2 py-1'}"
    style={hasBg ? `background-color: ${block.bgColor};` : ''}
  >
    <textarea
      bind:this={textareaEl}
      data-block-id={block.id}
      value={block.text}
      onfocus={() => {
        if (isEditMode) {
          onStartEdit();
        } else {
          onSelect();
        }
      }}
      onblur={(e) => {
        const next = e.relatedTarget;
        if (
          next instanceof HTMLTextAreaElement &&
          next.hasAttribute('data-block-id')
        ) {
          return;
        }
        if (isEditing) onEndEdit();
      }}
      oninput={(e) => onTextChange((e.currentTarget as HTMLTextAreaElement).value)}
      rows="1"
      spellcheck={false}
      aria-label={t.blockIndex(index + 1)}
      placeholder={t.blockPlaceholder}
      class="block w-full resize-none overflow-hidden bg-transparent focus:outline-none {isEditMode
        ? ''
        : 'max-lg:pointer-events-none'} {block.textColor
        ? 'placeholder:opacity-50'
        : 'text-ink placeholder-ink-subtle'}"
      style="font-family: {fontFamily}; font-size: {block.fontSize}px; font-weight: {block.fontWeight}; font-stretch: {hasVarWidth
        ? `${block.fontWidth}%`
        : 'normal'}; font-style: {block.italic
        ? 'italic'
        : 'normal'}; text-align: {block.textAlign}; letter-spacing: {block.letterSpacing}em; line-height: {block.lineHeight};{block.textColor
        ? ` color: ${block.textColor};`
        : ''}"
    ></textarea>
  </div>
</div>
