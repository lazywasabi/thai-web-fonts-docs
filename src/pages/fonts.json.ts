import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import {
  CDN_BASE,
  getDownloadUrl,
  getFontFiles,
  getFontPopularityScore,
  getStaticCssUrl,
  getVariableCssUrl,
  TWF_VERSION,
  TWF_VERSION_MAJOR,
  TWF_VERSION_MINOR,
} from '../lib/fonts';

function parseMarkdownLink(
  md?: string,
): { label: string; url: string } | string | null {
  if (!md) return null;
  const match = md.match(/^\[(.+?)\]\((.+?)\)$/);
  if (match) return { label: match[1], url: match[2] };
  return md;
}

export const GET: APIRoute = async ({ site }) => {
  const origin =
    site?.toString().replace(/\/$/, '') ?? 'https://fonts.wayla.app';
  const fontEntries = await getCollection('fonts');

  const fonts = fontEntries
    .map((entry) => {
      const f = entry.data.font;
      const files = getFontFiles(f.namespace);
      const hasVarWidth = Boolean(f.variable?.width);

      return {
        slug: entry.id,
        url: `${origin}/fonts/${entry.id}/`,
        markdownUrl: `${origin}/fonts/${entry.id}.md`,
        title: f.title,
        titleThai: f.titleThai,
        namespace: f.namespace,
        type: f.type,
        loop: f.loop,
        author: f.author,
        license: parseMarkdownLink(f.license),
        website: f.website ?? null,
        source: f.source ?? null,
        thaifaces: f.thaifaces ?? null,
        external: Boolean(f.external),
        weights: f.weight.weight,
        defaultWeight: f.weight.default ?? 400,
        variable: f.variable ?? null,
        downloadUrl: getDownloadUrl(f.namespace, f.download),
        css: f.external
          ? null
          : {
              static: f.variable?.only ? null : getStaticCssUrl(f.namespace),
              variable: f.variable
                ? getVariableCssUrl(f.namespace, hasVarWidth)
                : null,
            },
        files,
        popularityScore: getFontPopularityScore(f.namespace),
      };
    })
    .sort((a, b) => {
      if (b.popularityScore !== a.popularityScore) {
        return b.popularityScore - a.popularityScore;
      }
      return a.title.localeCompare(b.title);
    });

  const payload = {
    name: 'Thai Web Fonts',
    site: origin,
    version: {
      full: TWF_VERSION,
      minor: TWF_VERSION_MINOR,
      major: TWF_VERSION_MAJOR,
    },
    cdnBase: CDN_BASE,
    count: fonts.length,
    fonts,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
