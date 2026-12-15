import type { CloudflareConfig } from 'cf/config';

export default {
  worker: {
    name: 'thai-web-fonts-docs',
    compatibilityDate: '2026-12-08',
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: '404-page',
    },
  },
} satisfies CloudflareConfig;
