import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import {
  CDN_BASE,
  getFontPopularityScore,
  TWF_VERSION,
  TWF_VERSION_MAJOR,
} from '../lib/fonts';

export const GET: APIRoute = async ({ site }) => {
  const origin =
    site?.toString().replace(/\/$/, '') ?? 'https://fonts.wayla.app';
  const fonts = await getCollection('fonts');
  const docs = (await getCollection('docs'))
    .filter((entry) => entry.id.startsWith('en/'))
    .sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99));

  const sortedFonts = [...fonts].sort((a, b) => {
    const diff =
      getFontPopularityScore(b.data.font.namespace) -
      getFontPopularityScore(a.data.font.namespace);
    if (diff !== 0) return diff;
    return a.data.font.title.localeCompare(b.data.font.title);
  });

  const lines: string[] = [
    '# Thai Web Fonts',
    '',
    `> Curated directory of ${fonts.length} free-to-use Thai web fonts (WOFF2) hosted on jsDelivr CDN (v${TWF_VERSION}) and downloadable as .zip archives.`,
    '',
    '## Machine-Readable Endpoints',
    '',
    `- [Font Catalog JSON](${origin}/fonts.json): Complete metadata, weights, variable axes, CSS URLs, and .woff2 file lists for all ${fonts.length} fonts.`,
    `- [Agent Skill Discovery](${origin}/.well-known/agent-skills/index.json): Agent Skills v0.2.0 discovery index for \`thai-web-fonts\`.`,
    `- [Agent Skill (SKILL.md)](${origin}/.well-known/agent-skills/thai-web-fonts/SKILL.md): Instructions for selecting and integrating Thai Web Fonts.`,
    '',
    '## CDN Convention',
    '',
    `- Base URL (major v${TWF_VERSION_MAJOR}): \`${CDN_BASE}/<Namespace>/\``,
    `- Static CSS: \`${CDN_BASE}/<Namespace>/<Namespace>.css\``,
    `- Variable CSS: \`${CDN_BASE}/<Namespace>/var/<Namespace>[wght].css\` (or \`[wdth,wght].css\`)`,
    '- Note: Fonts with `external: true` (e.g. `MiSansThai`) are not on jsDelivr CDN; check their individual `.md` page.',
    '',
    '## Documentation',
    '',
    ...docs.map((doc) => {
      const slug = doc.id.replace(/^en\//, '');
      return `- [${doc.data.title}](${origin}/docs/${slug}.md)${doc.data.description ? `: ${doc.data.description}` : ''}`;
    }),
    '',
    '## Fonts (Markdown Twins)',
    '',
    `All ${fonts.length} fonts sorted by popularity:`,
    '',
    ...sortedFonts.map(
      (entry) =>
        `- [${entry.data.font.title} (${entry.data.font.titleThai})](${origin}/fonts/${entry.id}.md): ${entry.data.font.type}, ${entry.data.font.loop}, ${entry.data.font.category.join('/')}${entry.data.font.variable ? ', variable' : ''}`,
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
