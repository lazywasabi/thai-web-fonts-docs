<script lang="ts">
import { onMount, type Snippet } from 'svelte';
import { cubicOut } from 'svelte/easing';
import { fly } from 'svelte/transition';

interface Props {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: 'left' | 'right';
  panelRole?: 'listbox' | 'dialog' | 'menu';
  panelLabel?: string;
  panelClass?: string;
  class?: string;
  trigger: Snippet<[{ open: boolean; toggle: () => void }]>;
  children: Snippet<[{ close: () => void }]>;
}

let {
  open = $bindable(false),
  onOpenChange,
  align = 'left',
  panelRole = 'dialog',
  panelLabel,
  panelClass = 'w-48 p-1.5',
  class: className = '',
  trigger,
  children,
}: Props = $props();

let containerEl = $state<HTMLDivElement | null>(null);

function setOpen(next: boolean) {
  if (open === next) return;
  open = next;
  onOpenChange?.(next);
}

function toggle() {
  setOpen(!open);
}

function close() {
  setOpen(false);
}

onMount(() => {
  const handlePointerDown = (e: PointerEvent) => {
    const target = e.target as Node | null;
    if (open && target && containerEl && !containerEl.contains(target)) {
      close();
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      close();
    }
  };

  window.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('keydown', handleKeyDown);
  return () => {
    window.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('keydown', handleKeyDown);
  };
});
</script>

<div class="relative {className}" bind:this={containerEl}>
  {@render trigger({ open, toggle })}

  {#if open}
    <div
      role={panelRole}
      aria-label={panelLabel}
      in:fly={{ y: -6, duration: 150, easing: cubicOut }}
      out:fly={{ y: -4, duration: 120, easing: cubicOut }}
      class="absolute {align === 'right'
        ? 'left-0 sm:left-auto sm:right-0'
        : 'left-0'} z-40 mt-1.5 rounded-xl border border-line bg-canvas shadow-lg {panelClass}"
    >
      {@render children({ close })}
    </div>
  {/if}
</div>
