import { satteri } from '@astrojs/markdown-satteri';
import sitemap from '@astrojs/sitemap';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { defineHastPlugin } from 'satteri';

const SITE_URL = 'https://fonts.wayla.app';

/** Adds target="_blank" and rel="noopener noreferrer" to external links in Markdown. */
const hastExternalLinks = defineHastPlugin({
  name: 'hast-external-links',
  element: {
    filter: ['a'],
    visit(node, context) {
      const href = node.properties.href;
      if (
        typeof href === 'string' &&
        /^https?:\/\//.test(href) &&
        !href.startsWith(SITE_URL)
      ) {
        context.setProperty(node, 'target', '_blank');
        context.setProperty(node, 'rel', 'noopener noreferrer');
      }
    },
  },
});

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  i18n: {
    defaultLocale: 'th',
    locales: ['th', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    svelte(),
    sitemap({
      i18n: {
        defaultLocale: 'th',
        locales: {
          th: 'th',
          en: 'en',
        },
      },
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
    },
    processor: satteri({
      hastPlugins: [hastExternalLinks],
    }),
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
