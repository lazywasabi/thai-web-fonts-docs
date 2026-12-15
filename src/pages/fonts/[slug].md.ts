import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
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

function parseMarkdownLink(md?: string): { label: string; url: string } | null {
  if (!md) return null;
  const match = md.match(/^\[(.+?)\]\((.+?)\)$/);
  if (match) return { label: match[1], url: match[2] };
  return { label: md, url: md };
}

export const GET: APIRoute = async ({ props, site }) => {
  const { entry } = props as {
    entry: Awaited<ReturnType<typeof getCollection<'fonts'>>>[number];
  };
  const origin =
    site?.toString().replace(/\/$/, '') ?? 'https://fonts.wayla.app';
  const f = entry.data.font;
  const files = getFontFiles(f.namespace);
  const downloadUrl = getDownloadUrl(f.namespace, f.download);
  const licenseLink = parseMarkdownLink(f.license);
  const hasVarWidth = Boolean(f.variable?.width);
  const typeLabel = TYPE_LABELS[f.type] ?? f.type;
  const loopLabel = f.loop === 'looped' ? 'Looped (มีหัว)' : 'Loopless (ไม่มีหัว)';

  const lines: string[] = [
    `# ${f.title} (${f.titleThai})`,
    '',
    `- **Slug:** \`${entry.id}\``,
    `- **Namespace:** \`${f.namespace}\``,
    `- **Type:** ${typeLabel}`,
    `- **Loop:** ${loopLabel}`,
    `- **Author:** ${f.author}`,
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
    `- **External:** ${f.external ? 'Yes (not hosted on Thai Web Fonts jsDelivr CDN)' : 'No'}`,
    `- **Download:** ${downloadUrl}`,
    `- **HTML Page:** ${origin}/fonts/${entry.id}/`,
  ];

  if (licenseLink) {
    lines.push(`- **License:** [${licenseLink.label}](${licenseLink.url})`);
  }
  if (f.website) lines.push(`- **Website:** ${f.website}`);
  if (f.source) lines.push(`- **Source:** ${f.source}`);
  if (f.thaifaces) lines.push(`- **ThaiFaces:** ${f.thaifaces}`);

  lines.push('', '## Usage', '');

  if (f.external) {
    lines.push(
      'This font is externally hosted and does not use the Thai Web Fonts jsDelivr CDN.',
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

  if (entry.body && entry.body.trim().length > 0) {
    lines.push('## Notes', '', entry.body.trim(), '');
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
