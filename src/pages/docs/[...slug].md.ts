import { type CollectionEntry, getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { replaceVersionPlaceholders } from '../../lib/fonts';

export async function getStaticPaths() {
  const docs = await getCollection('docs');
  const enDocs = docs.filter((entry) => entry.id.startsWith('en/'));
  return enDocs.map((entry) => ({
    params: { slug: entry.id.replace(/^en\//, '') },
    props: { entry },
  }));
}

export const GET: APIRoute = async ({ props, params, site }) => {
  const { entry } = props as { entry: CollectionEntry<'docs'> };
  const slug = params.slug ?? entry.id.replace(/^en\//, '');
  const origin =
    site?.toString().replace(/\/$/, '') ?? 'https://fonts.wayla.app';

  const lines: string[] = [`# ${entry.data.title}`, ''];
  if (entry.data.description) {
    lines.push(`> ${entry.data.description}`, '');
  }
  lines.push(
    `HTML (EN): ${origin}/en/docs/${slug}/`,
    `HTML (TH): ${origin}/docs/${slug}/`,
    '',
  );
  if (entry.body && entry.body.trim().length > 0) {
    lines.push(replaceVersionPlaceholders(entry.body.trim()), '');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};
