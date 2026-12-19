import fontsMeta from '../data/fonts-meta.json';
import fontsPopularity from '../data/fonts-popularity.json';

export const TWF_VERSION = fontsMeta.twfVersion;
export const TWF_VERSION_MINOR = fontsMeta.twfVersionMinor;
export const TWF_VERSION_MAJOR = fontsMeta.twfVersionMajor;

export function replaceVersionPlaceholders(value: string): string {
  return value
    .replaceAll('{{TWF_VERSION}}', TWF_VERSION)
    .replaceAll('%7B%7BTWF_VERSION%7D%7D', TWF_VERSION)
    .replaceAll('{{TWF_VERSION_MINOR}}', TWF_VERSION_MINOR)
    .replaceAll('%7B%7BTWF_VERSION_MINOR%7D%7D', TWF_VERSION_MINOR)
    .replaceAll('{{TWF_VERSION_MAJOR}}', TWF_VERSION_MAJOR)
    .replaceAll('%7B%7BTWF_VERSION_MAJOR%7D%7D', TWF_VERSION_MAJOR);
}

export const CDN_BASE = `https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@${TWF_VERSION_MAJOR}/fonts`;

export const WEIGHT_NAMES: Record<number, string> = {
  100: 'Thin',
  200: 'ExtraLight',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'ExtraBold',
  850: 'Heavy',
  900: 'Black',
};

export const MISANS_WEIGHT_NAMES: Record<number, string> = {
  150: 'Thin',
  200: 'ExtraLight',
  250: 'Light',
  305: 'Normal',
  330: 'Regular',
  380: 'Medium',
  450: 'DemiBold',
  520: 'SemiBold',
  630: 'Bold',
  700: 'Heavy',
};

export function getWeightName(weight: number, namespace?: string): string {
  if (namespace === 'MiSansThai') {
    return MISANS_WEIGHT_NAMES[weight] ?? String(weight);
  }
  return WEIGHT_NAMES[weight] ?? String(weight);
}

export function getFontFiles(namespace: string): string[] {
  const entry = (fontsMeta.fonts as Record<string, { files: string[] }>)[
    namespace
  ];
  return entry?.files ?? [];
}

export function getFontPopularityScore(namespace: string): number {
  const entry = (
    fontsPopularity.fonts as Record<
      string,
      { score: number; rank: number | null }
    >
  )[namespace];
  return entry?.score ?? 0;
}

export function getPreviewWoff2Urls(
  namespace: string,
  external?: boolean,
  previewUrl?: string | string[],
): string[] {
  if (previewUrl) {
    return Array.isArray(previewUrl) ? previewUrl : [previewUrl];
  }
  if (external) {
    return [];
  }
  const files = getFontFiles(namespace);
  const preferred = [
    `${namespace}-Regular.woff2`,
    `${namespace}.woff2`,
    `var/${namespace}[wght].woff2`,
    `var/${namespace}[wdth,wght].woff2`,
  ];
  for (const p of preferred) {
    if (files.includes(p)) {
      return [`${CDN_BASE}/${namespace}/${p}`];
    }
  }
  if (files.length > 0) {
    return [`${CDN_BASE}/${namespace}/${files[0]}`];
  }
  return [`${CDN_BASE}/${namespace}/${namespace}-Regular.woff2`];
}

export function getDownloadUrl(
  namespace: string,
  customDownload?: string,
): string {
  if (customDownload) return customDownload;
  return `https://thaiwebfonts-files.wayla.app/archives/${namespace}.zip`;
}

export function getStaticCssUrl(namespace: string): string {
  return `${CDN_BASE}/${namespace}/${namespace}.css`;
}

export function getVariableCssUrl(
  namespace: string,
  hasWidth: boolean,
): string {
  const axes = hasWidth ? 'wdth,wght' : 'wght';
  return `${CDN_BASE}/${namespace}/var/${namespace}[${axes}].css`;
}

export function parseMarkdownLink(
  md?: string,
): { label: string; url: string } | null {
  if (!md) return null;
  const match = md.match(/^\[(.+?)\]\((.+?)\)$/);
  if (match) return { label: match[1], url: match[2] };
  return { label: md, url: md };
}

export function getStaticFontFaceCss(
  title: string,
  namespace: string,
  weights: number[],
  options?: {
    fontFamily?: string;
    resolveFile?: (weight: number) => string;
  },
): string {
  const fontFamily = options?.fontFamily ?? title;
  return weights
    .map((w) => {
      const weightName = WEIGHT_NAMES[w] ?? String(w);
      const fileName = options?.resolveFile
        ? options.resolveFile(w)
        : `${namespace}-${weightName}.woff2`;
      return `@font-face {
  font-family: '${fontFamily}';
  src: url('${CDN_BASE}/${namespace}/${fileName}') format('woff2');
  font-style: normal;
  font-weight: ${w};
  font-display: swap;
}`;
    })
    .join('\n\n');
}

export function getVariableFontFaceCss(
  title: string,
  namespace: string,
  variable: {
    weight?: { min: number; max: number };
    width?: { min: number; max: number };
  },
  options?: {
    fontFamily?: string;
  },
): string {
  const fontFamily = options?.fontFamily ?? title;
  const hasWidth = Boolean(variable.width);
  const axes = hasWidth ? 'wdth,wght' : 'wght';
  const stretchLine =
    hasWidth && variable.width
      ? `\n  font-stretch: ${variable.width.min}% ${variable.width.max}%;`
      : '';
  const weightLine = variable.weight
    ? `\n  font-weight: ${variable.weight.min} ${variable.weight.max};`
    : '';

  return `@font-face {
  font-family: '${fontFamily}';
  src: url('${CDN_BASE}/${namespace}/var/${namespace}[${axes}].woff2') format('woff2');
  font-style: normal;${stretchLine}${weightLine}
  font-display: swap;
}`;
}

export function getFontCdnFileUrl(namespace: string, file: string): string {
  return `${CDN_BASE}/${namespace}/${file}`;
}

export const TYPE_LABELS: Record<string, string> = {
  'sans-serif': 'Sans-serif',
  serif: 'Serif',
  monospace: 'Monospace',
  cursive: 'Cursive',
};

export const CATEGORY_LABELS: Record<string, string> = {
  body: 'เนื้อหา',
  heading: 'หัวเรื่อง',
  display: 'ดิสเพลย์',
  handwriting: 'ลายมือ',
};
