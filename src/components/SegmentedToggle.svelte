<script module lang="ts">
import type { Component } from 'svelte';

export interface ToggleOption<T extends string> {
  value: T;
  label?: string;
  icon?: Component<{ class?: string }>;
  title?: string;
  ariaLabel?: string;
}
</script>

<script lang="ts" generics="T extends string">

interface Props {
  options: ToggleOption<T>[];
  value: T;
  onchange?: (value: T) => void;
  ariaLabel?: string;
  size?: 'xs' | 'sm' | 'icon';
  rounded?: 'lg' | 'xl';
  bordered?: boolean;
  class?: string;
}

let {
  options,
  value = $bindable(),
  onchange,
  ariaLabel,
  size = 'xs',
  rounded = 'xl',
  bordered = false,
  class: className = '',
}: Props = $props();

let containerEl = $state<HTMLDivElement | null>(null);
let buttonEls = $state<(HTMLButtonElement | null)[]>([]);
let indicatorStyle = $state<{ left: number; width: number }>({
  left: 0,
  width: 0,
});
let ready = $state(false);

function updateIndicator() {
  const activeIndex = options.findIndex((opt) => opt.value === value);
  const activeBtn = buttonEls[activeIndex];
  if (!activeBtn || activeBtn.offsetWidth === 0) return;

  indicatorStyle = {
    left: activeBtn.offsetLeft,
    width: activeBtn.offsetWidth,
  };

  if (!ready) {
    requestAnimationFrame(() => {
      ready = true;
    });
  }
}

$effect(() => {
  // Track value and options changes
  value;
  options;
  updateIndicator();
});

$effect(() => {
  if (!containerEl) return;
  const observer = new ResizeObserver(() => {
    updateIndicator();
  });
  observer.observe(containerEl);
  return () => observer.disconnect();
});
</script>

<div
  bind:this={containerEl}
  class="relative inline-flex items-center bg-surface-muted {size === 'icon' ||
  rounded === 'lg'
    ? 'rounded-lg'
    : 'rounded-xl'} {bordered
    ? 'border border-line p-0.5'
    : 'gap-1 p-1'} {className}"
  role="group"
  aria-label={ariaLabel}
>
  {#if indicatorStyle.width > 0}
    <div
      aria-hidden="true"
      class="pointer-events-none absolute left-0 bg-canvas shadow-sm {size ===
        'icon' || rounded === 'lg'
        ? 'rounded-md'
        : bordered
          ? 'rounded-[9px]'
          : 'rounded-lg'} {bordered
        ? 'top-0.5 bottom-0.5'
        : 'top-1 bottom-1'} {ready
        ? 'transition-[transform,width] duration-200 ease-out motion-reduce:transition-none'
        : ''}"
      style="width: {indicatorStyle.width}px; transform: translateX({indicatorStyle.left}px);"
    ></div>
  {/if}

  {#each options as option, i (option.value)}
    {const isActive = $derived(value === option.value)}
    {const Icon = $derived(option.icon)}
    <button
      bind:this={buttonEls[i]}
      type="button"
      onclick={() => {
        value = option.value;
        onchange?.(option.value);
      }}
      aria-pressed={isActive}
      aria-label={option.ariaLabel}
      title={option.title}
      class="relative z-10 inline-flex items-center font-medium transition-colors {size ===
      'icon'
        ? 'rounded-md p-1.5'
        : size === 'sm'
          ? `gap-1.5 px-2.5 py-1 text-sm ${rounded === 'lg' ? 'rounded-md' : 'rounded-lg'}`
          : `gap-1.5 px-3 py-1.5 text-xs ${rounded === 'lg' ? 'rounded-md' : 'rounded-lg'}`} {isActive
        ? 'text-ink'
        : 'text-ink-muted hover:text-ink'}"
    >
      {#if Icon}
        <Icon class={size === 'icon' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
      {/if}
      {#if option.label}
        <span>{option.label}</span>
      {/if}
    </button>
  {/each}
</div>
