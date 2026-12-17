<script lang="ts">
interface Props {
  id?: string;
  label: string;
  value?: number;
  displayValue?: string;
  valueTitle?: string;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  size?: 'sm' | 'md';
  oninput?: (value: number) => void;
  onpointerdown?: () => void;
  onfocus?: () => void;
  class?: string;
}

let {
  id,
  label,
  value = $bindable(0),
  displayValue,
  valueTitle,
  min,
  max,
  step = 1,
  disabled = false,
  size = 'md',
  oninput,
  onpointerdown,
  onfocus,
  class: className = '',
}: Props = $props();

const generatedId = $props.id();
const inputId = $derived(id ?? generatedId);
const shownValue = $derived(displayValue ?? String(value));

function handleInput(e: Event) {
  const next = Number((e.currentTarget as HTMLInputElement).value);
  value = next;
  oninput?.(next);
}
</script>

<div class="{size === 'sm' ? 'space-y-1.5' : 'space-y-2'} {className}">
  <div class="flex items-center justify-between gap-2">
    <label
      for={inputId}
      class="{size === 'sm' ? 'text-xs' : 'text-sm'} font-medium text-ink-secondary"
    >
      {label}
    </label>
    <span
      title={valueTitle}
      class="font-mono {size === 'sm' ? 'text-xs' : 'text-sm'} font-medium tabular-nums text-ink"
    >
      {shownValue}
    </span>
  </div>
  <input
    id={inputId}
    type="range"
    {min}
    {max}
    {step}
    {disabled}
    {value}
    oninput={handleInput}
    {onpointerdown}
    {onfocus}
    class="block h-1.5 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
  />
</div>
