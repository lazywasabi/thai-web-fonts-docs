<script lang="ts">
import { Monitor, Moon, Sun } from '@lucide/svelte';
import { onMount } from 'svelte';
import SegmentedToggle, { type ToggleOption } from './SegmentedToggle.svelte';

type Theme = 'light' | 'dark' | 'system';

const THEME_OPTIONS: ToggleOption<Theme>[] = [
  {
    value: 'light',
    icon: Sun,
    title: 'โหมดสว่าง (Light)',
    ariaLabel: 'โหมดสว่าง',
  },
  {
    value: 'system',
    icon: Monitor,
    title: 'ตามระบบ (System)',
    ariaLabel: 'ตามระบบ',
  },
  {
    value: 'dark',
    icon: Moon,
    title: 'โหมดมืด (Dark)',
    ariaLabel: 'โหมดมืด',
  },
];

let theme = $state<Theme>('system');

function applyTheme(t: Theme) {
  const isDark =
    t === 'dark' ||
    (t === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', isDark);
}

function setTheme(next: Theme) {
  theme = next;
  localStorage.setItem('theme', next);
  applyTheme(next);
  window.dispatchEvent(new CustomEvent('twf-theme-change', { detail: next }));
}

onMount(() => {
  const saved = localStorage.getItem('theme') as Theme | null;
  if (saved === 'light' || saved === 'dark' || saved === 'system') {
    theme = saved;
  } else {
    theme = 'system';
  }
  applyTheme(theme);

  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => {
    if (theme === 'system') applyTheme('system');
  };
  const onThemeSync = (e: Event) => {
    const next = (e as CustomEvent<Theme>).detail;
    if (next && next !== theme) {
      theme = next;
    }
  };
  mq.addEventListener('change', onChange);
  window.addEventListener('twf-theme-change', onThemeSync);
  return () => {
    mq.removeEventListener('change', onChange);
    window.removeEventListener('twf-theme-change', onThemeSync);
  };
});
</script>

<SegmentedToggle
  options={THEME_OPTIONS}
  value={theme}
  onchange={setTheme}
  size="icon"
  bordered
  ariaLabel="ธีมสี"
/>
