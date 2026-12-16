import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { replaceVersionPlaceholders } from '../../lib/fonts';

export async function getStaticPaths() {
  const docs = await getCollection('docs');
  return docs.map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const { entry } = props as {
    entry: Awaited<ReturnType<typeof getCollection<'docs'>>>[number];
  };
  const origin =
    site?.toString().replace(/\/$/, '') ?? 'https://fonts.wayla.app';

  const lines: string[] = [`# ${entry.data.title}`, ''];
  if (entry.data.description) {
    lines.push(`> ${entry.data.description}`, '');
  }
  lines.push(`HTML: ${origin}/docs/${entry.id}/`, '');
  if (entry.body && entry.body.trim().length > 0) {
    lines.push(replaceVersionPlaceholders(entry.body.trim()), '');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};
