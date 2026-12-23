<script lang="ts">
import { type Locale, UI_TEXT } from '../i18n/ui';
import CopyButton from './CopyButton.svelte';

interface Props {
  code: string;
  label?: string;
  lang?: 'html' | 'css' | 'auto';
  locale?: Locale;
}

interface Token {
  text: string;
  cls?: string;
}

let {
  code,
  locale = 'th',
  label = UI_TEXT[locale].common.copyCode,
  lang = 'auto',
}: Props = $props();
const t = $derived(UI_TEXT[locale].common);

function tokenizeHtml(input: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(<\/?|\/?>)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|([a-zA-Z_:][\w:.-]*)(?=\s*=)|(=)/g;
  let lastIndex = 0;

  // Track if we just saw `<` or `</` so the next identifier is a tag name
  for (const match of input.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      const between = input.slice(lastIndex, idx);
      // Check if between starts right after `<` or `</`
      if (
        tokens.length > 0 &&
        (tokens[tokens.length - 1].text === '<' ||
          tokens[tokens.length - 1].text === '</')
      ) {
        const tagMatch = between.match(/^([a-zA-Z][\w:-]*)([\s\S]*)$/);
        if (tagMatch) {
          tokens.push({
            text: tagMatch[1],
            cls: 'text-rose-600 dark:text-rose-400',
          });
          if (tagMatch[2]) tokens.push({ text: tagMatch[2] });
        } else {
          tokens.push({ text: between });
        }
      } else {
        tokens.push({ text: between });
      }
    }

    if (match[1]) {
      tokens.push({ text: match[1], cls: 'text-zinc-500 dark:text-zinc-400' });
    } else if (match[2]) {
      tokens.push({
        text: match[2],
        cls: 'text-emerald-700 dark:text-emerald-300',
      });
    } else if (match[3]) {
      tokens.push({ text: match[3], cls: 'text-sky-700 dark:text-sky-300' });
    } else if (match[4]) {
      tokens.push({ text: match[4], cls: 'text-zinc-500 dark:text-zinc-400' });
    }
    lastIndex = idx + match[0].length;
  }

  if (lastIndex < input.length) {
    tokens.push({ text: input.slice(lastIndex) });
  }
  return tokens;
}

function tokenizeCss(input: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(@[a-zA-Z-]+)|([a-zA-Z-]+(?=\s*:))|(\b(?:url|format|local)\b(?=\s*\())|([{}();:,])|(\b\d+(?:\.\d+)?(?:px|em|rem|%)?\b)/g;
  let lastIndex = 0;

  for (const match of input.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ text: input.slice(lastIndex, idx) });
    }

    if (match[1]) {
      tokens.push({ text: match[1], cls: 'text-zinc-500 italic' });
    } else if (match[2]) {
      tokens.push({
        text: match[2],
        cls: 'text-emerald-700 dark:text-emerald-300',
      });
    } else if (match[3]) {
      tokens.push({
        text: match[3],
        cls: 'text-purple-600 dark:text-purple-400',
      });
    } else if (match[4]) {
      tokens.push({ text: match[4], cls: 'text-sky-700 dark:text-sky-300' });
    } else if (match[5]) {
      tokens.push({ text: match[5], cls: 'text-sky-700 dark:text-sky-300' });
    } else if (match[6]) {
      tokens.push({ text: match[6], cls: 'text-zinc-500 dark:text-zinc-400' });
    } else if (match[7]) {
      tokens.push({
        text: match[7],
        cls: 'text-amber-700 dark:text-amber-300',
      });
    }
    lastIndex = idx + match[0].length;
  }

  if (lastIndex < input.length) {
    tokens.push({ text: input.slice(lastIndex) });
  }
  return tokens;
}

const resolvedLang = $derived(
  lang === 'auto' ? (code.trimStart().startsWith('<') ? 'html' : 'css') : lang,
);

const tokens = $derived(
  resolvedLang === 'html' ? tokenizeHtml(code) : tokenizeCss(code),
);
</script>

<div class="overflow-hidden rounded-xl border border-line bg-surface text-[#24292e] dark:bg-[#24292e] dark:text-[#e1e4e8]">
  <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-3 py-1.5 dark:border-white/10 dark:bg-black/20">
    <span class="font-mono text-xs text-ink-muted dark:text-zinc-400">{resolvedLang}</span>
    <CopyButton
      value={code}
      label={t.copy}
      copiedLabel={t.copied}
      ariaLabel={label}
      duration={1800}
    />
  </div>
  <pre class="overflow-x-auto p-4 text-sm leading-relaxed"><code>{#each tokens as token}{#if token.cls}<span class={token.cls}>{token.text}</span>{:else}{token.text}{/if}{/each}</code></pre>
</div>
