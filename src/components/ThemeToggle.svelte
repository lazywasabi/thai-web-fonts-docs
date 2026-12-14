<script lang="ts">
  import { onMount } from 'svelte';
  import { Sun, Moon, Monitor } from '@lucide/svelte';

  type Theme = 'light' | 'dark' | 'system';

  let theme = $state<Theme>('system');

  function applyTheme(t: Theme) {
    const isDark =
      t === 'dark' ||
      (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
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

<div
  class="inline-flex items-center rounded-lg border border-line bg-surface-muted p-0.5"
  role="group"
  aria-label="ธีมสี"
>
  <button
    type="button"
    onclick={() => setTheme('light')}
    title="โหมดสว่าง (Light)"
    aria-label="โหมดสว่าง"
    aria-pressed={theme === 'light'}
    class="rounded-md p-1.5 transition-colors {theme === 'light'
      ? 'bg-canvas text-ink shadow-xs'
      : 'text-ink-muted hover:text-ink'}"
  >
    <Sun class="h-4 w-4" />
  </button>
  <button
    type="button"
    onclick={() => setTheme('system')}
    title="ตามระบบ (System)"
    aria-label="ตามระบบ"
    aria-pressed={theme === 'system'}
    class="rounded-md p-1.5 transition-colors {theme === 'system'
      ? 'bg-canvas text-ink shadow-xs'
      : 'text-ink-muted hover:text-ink'}"
  >
    <Monitor class="h-4 w-4" />
  </button>
  <button
    type="button"
    onclick={() => setTheme('dark')}
    title="โหมดมืด (Dark)"
    aria-label="โหมดมืด"
    aria-pressed={theme === 'dark'}
    class="rounded-md p-1.5 transition-colors {theme === 'dark'
      ? 'bg-canvas text-ink shadow-xs'
      : 'text-ink-muted hover:text-ink'}"
  >
    <Moon class="h-4 w-4" />
  </button>
</div>
