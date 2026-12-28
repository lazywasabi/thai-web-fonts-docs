import {
  getPlaygroundFontFamily,
  type PlaygroundFontItem,
} from '../components/playground/types';
import { CDN_BASE, WEIGHT_NAMES } from './fonts';

export type PlaygroundFontStatus = 'idle' | 'loading' | 'loaded' | 'error';

function buildFontFaceRules(font: PlaygroundFontItem): string {
  const family = `TWF-Play-${font.namespace}`;

  if (font.external) {
    if (font.previewUrls.length === 0) return '';
    const weightRange = font.variable?.weight
      ? `${font.variable.weight.min} ${font.variable.weight.max}`
      : String(font.defaultWeight);
    return [...font.previewUrls]
      .reverse()
      .map(
        (url) => `@font-face {
  font-family: '${family}';
  src: url('${url}') format('woff2');
  font-style: normal;
  font-weight: ${weightRange};
  font-display: swap;
}`,
      )
      .join('\n');
  }

  if (font.variable?.weight) {
    const hasWidth = Boolean(font.variable.width);
    const axes = hasWidth ? 'wdth,wght' : 'wght';
    const stretchLine =
      hasWidth && font.variable.width
        ? `\n  font-stretch: ${font.variable.width.min}% ${font.variable.width.max}%;`
        : '';
    const weightLine = `\n  font-weight: ${font.variable.weight.min} ${font.variable.weight.max};`;

    const rules: string[] = [
      `@font-face {
  font-family: '${family}';
  src: url('${CDN_BASE}/${font.namespace}/var/${font.namespace}[${axes}].woff2') format('woff2');
  font-style: normal;${stretchLine}${weightLine}
  font-display: swap;
}`,
    ];

    const italicVarFile = font.files.find(
      (f) => f.startsWith('var/') && /italic/i.test(f),
    );
    if (italicVarFile) {
      rules.push(`@font-face {
  font-family: '${family}';
  src: url('${CDN_BASE}/${font.namespace}/${italicVarFile}') format('woff2');
  font-style: italic;${stretchLine}${weightLine}
  font-display: swap;
}`);
    }

    return rules.join('\n');
  }

  const rules: string[] = [];

  for (const w of font.weights) {
    const wName = WEIGHT_NAMES[w] ?? String(w);
    const normalCandidate = `${font.namespace}-${wName}.woff2`;
    const normalFile = font.files.includes(normalCandidate)
      ? normalCandidate
      : (font.files.find(
          (f) => !/italic|oblique/i.test(f) && !f.startsWith('var/'),
        ) ??
        font.files[0] ??
        normalCandidate);

    rules.push(`@font-face {
  font-family: '${family}';
  src: url('${CDN_BASE}/${font.namespace}/${normalFile}') format('woff2');
  font-style: normal;
  font-weight: ${w};
  font-display: swap;
}`);

    const italicCandidates =
      w === 400
        ? [
            `${font.namespace}-Italic.woff2`,
            `${font.namespace}-RegularItalic.woff2`,
            `${font.namespace}-Oblique.woff2`,
          ]
        : [
            `${font.namespace}-${wName}Italic.woff2`,
            `${font.namespace}-${wName}Oblique.woff2`,
          ];
    const italicFile = italicCandidates.find((c) => font.files.includes(c));
    if (italicFile) {
      rules.push(`@font-face {
  font-family: '${family}';
  src: url('${CDN_BASE}/${font.namespace}/${italicFile}') format('woff2');
  font-style: italic;
  font-weight: ${w};
  font-display: swap;
}`);
    }
  }

  return rules.join('\n');
}

export interface PlaygroundFontLoader {
  ensureLoaded: (
    font: PlaygroundFontItem,
    weight?: number,
    italic?: boolean,
  ) => void;
  destroy: () => void;
}

export function createPlaygroundFontLoader(
  onStatusChange: (namespace: string, status: PlaygroundFontStatus) => void,
): PlaygroundFontLoader {
  const injectedNamespaces = new Set<string>();
  const styleElements: HTMLStyleElement[] = [];
  const loadedKeys = new Set<string>();
  let destroyed = false;

  function ensureLoaded(
    font: PlaygroundFontItem,
    weight?: number,
    italic = false,
  ) {
    if (typeof document === 'undefined') return;

    const ns = font.namespace;
    if (!injectedNamespaces.has(ns)) {
      injectedNamespaces.add(ns);
      const css = buildFontFaceRules(font);
      if (css) {
        const style = document.createElement('style');
        style.dataset.twfPlay = ns;
        style.textContent = css;
        document.head.appendChild(style);
        styleElements.push(style);
      }
    }

    const targetWeight = weight ?? font.defaultWeight;
    const key = `${ns}:${targetWeight}:${italic ? 'i' : 'n'}`;
    if (loadedKeys.has(key)) return;
    loadedKeys.add(key);

    if (!document.fonts?.load) {
      onStatusChange(ns, 'loaded');
      return;
    }

    onStatusChange(ns, 'loading');
    const fontStyle = italic ? 'italic' : 'normal';
    const family = getPlaygroundFontFamily(ns);
    document.fonts
      .load(`${fontStyle} ${targetWeight} 16px ${family}`)
      .then(() => {
        if (!destroyed) onStatusChange(ns, 'loaded');
      })
      .catch(() => {
        if (!destroyed) onStatusChange(ns, 'error');
      });
  }

  function destroy() {
    destroyed = true;
    for (const el of styleElements) {
      el.remove();
    }
    styleElements.length = 0;
  }

  return { ensureLoaded, destroy };
}
