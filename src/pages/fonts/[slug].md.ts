import { type CollectionEntry, getCollection, getEntry } from 'astro:content';
import type { APIRoute } from 'astro';
import {
  getLocalizedAuthor,
  getLocalizedLicenseText,
} from '../../i18n/metadata';
import { getCategoryLabel } from '../../i18n/ui';
import {
  getDownloadUrl,
  getFontCdnFileUrl,
  getFontFiles,
  getStaticCssUrl,
  getStaticFontFaceCss,
  getVariableCssUrl,
  getVariableFontFaceCss,
  TYPE_LABELS,
} from '../../lib/fonts';

export async function getStaticPaths() {
  const fonts = await getCollection('fonts');
  return fonts.map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const { entry } = props as { entry: CollectionEntry<'fonts'> };
  const origin =
    site?.toString().replace(/\/$/, '') ?? 'https://fonts.wayla.app';
  const f = entry.data.font;
  const files = getFontFiles(f.namespace);
  const downloadUrl = getDownloadUrl(f.namespace, f.download);
  const hasVarWidth = Boolean(f.variable?.width);
  const typeLabel = TYPE_LABELS[f.type] ?? f.type;
  const loopLabel = f.loop === 'looped' ? 'Looped' : 'Loopless';
  const categoryLabel = f.category
    .map((c) => getCategoryLabel(c, 'en'))
    .join(', ');
  const authorEn = getLocalizedAuthor(f.author, 'en');
  const hasEntryBody = Boolean(entry.body && entry.body.trim().length > 0);
  const enNoteEntry = hasEntryBody
    ? await getEntry('fontsEn', entry.id)
    : undefined;
  const noteBody =
    enNoteEntry?.body && enNoteEntry.body.trim().length > 0
      ? enNoteEntry.body.trim()
      : entry.body?.trim();

  const lines: string[] = [
    `# ${f.title} (${f.titleThai})`,
    '',
    `- **Slug:** \`${entry.id}\``,
    `- **Namespace:** \`${f.namespace}\``,
    `- **Type:** ${typeLabel}`,
    `- **Loop:** ${loopLabel}`,
    `- **Category:** ${categoryLabel}`,
    `- **Author:** ${authorEn}${authorEn !== f.author ? ` (${f.author})` : ''}`,
    `- **Weights:** ${f.weight.weight.join(', ')} (default: ${f.weight.default ?? 400})`,
    `- **Variable Font:** ${
      f.variable
        ? `Yes (${[
            f.variable.weight
              ? `wght: ${f.variable.weight.min}–${f.variable.weight.max}`
              : null,
            f.variable.width
              ? `wdth: ${f.variable.width.min}–${f.variable.width.max}`
              : null,
            f.variable.only ? 'variable-only' : null,
          ]
            .filter(Boolean)
            .join(', ')})`
        : 'No'
    }`,
    `- **External:** ${f.external ? 'Yes (no jsDelivr CDN link)' : 'No'}`,
    `- **Download:** ${downloadUrl}`,
    `- **HTML Page (TH):** ${origin}/fonts/${entry.id}/`,
    `- **HTML Page (EN):** ${origin}/en/fonts/${entry.id}/`,
  ];

  if (f.license) {
    lines.push(
      `- **License:** [${getLocalizedLicenseText(f.license, 'en')}](${f.license.url})`,
    );
  }
  if (f.website) lines.push(`- **Website:** ${f.website}`);
  if (f.source) lines.push(`- **Source:** ${f.source}`);
  if (f.thaifaces) lines.push(`- **ThaiFaces:** ${f.thaifaces}`);

  lines.push('', '## Usage', '');

  if (f.external) {
    lines.push(
      'This font is externally hosted and has no jsDelivr CDN link.',
      '',
    );
  } else {
    if (!f.variable?.only) {
      const staticCssUrl = getStaticCssUrl(f.namespace);
      const staticFontFaceCss = getStaticFontFaceCss(
        f.title,
        f.namespace,
        f.weight.weight,
      );
      lines.push(
        '### Static CSS (CDN)',
        '',
        '```html',
        `<link rel="stylesheet" href="${staticCssUrl}">`,
        '```',
        '',
        '### Static `@font-face`',
        '',
        '```css',
        staticFontFaceCss,
        '```',
        '',
      );
    }

    if (f.variable) {
      const variableCssUrl = getVariableCssUrl(f.namespace, hasVarWidth);
      const variableFontFaceCss = getVariableFontFaceCss(
        f.title,
        f.namespace,
        f.variable,
      );
      lines.push(
        '### Variable CSS (CDN)',
        '',
        '```html',
        `<link rel="stylesheet" href="${variableCssUrl}">`,
        '```',
        '',
        '### Variable `@font-face`',
        '',
        '```css',
        variableFontFaceCss,
        '```',
        '',
      );
    }

    lines.push(
      '### CSS `font-family`',
      '',
      '```css',
      `body {`,
      `  font-family: '${f.title}', sans-serif;`,
      `}`,
      '```',
      '',
    );
  }

  if (noteBody) {
    lines.push('## Notes', '', noteBody, '');
  }

  if (files.length > 0) {
    lines.push('## Files', '');
    for (const file of files) {
      if (f.external) {
        lines.push(`- \`${file}\``);
      } else {
        lines.push(`- \`${file}\` — ${getFontCdnFileUrl(f.namespace, file)}`);
      }
    }
    lines.push('');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};
