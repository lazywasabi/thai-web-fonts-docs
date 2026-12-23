import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const fonts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/fonts' }),
  schema: z.object({
    title: z.string(),
    font: z.object({
      title: z.string(),
      titleThai: z.string(),
      namespace: z.string(),
      type: z.enum(['sans-serif', 'serif', 'monospace', 'cursive']),
      loop: z.enum(['looped', 'loopless']),
      category: z
        .array(z.enum(['body', 'heading', 'display', 'handwriting']))
        .min(1),
      author: z.string(),
      thaifaces: z.string().optional(),
      website: z.string().optional(),
      source: z.string().optional(),
      license: z
        .object({
          text: z.string(),
          textEn: z.string().optional(),
          url: z.string(),
        })
        .optional(),
      download: z.string().optional(),
      external: z.boolean().optional(),
      previewUrl: z.union([z.string(), z.array(z.string()).min(1)]).optional(),
      weight: z.object({
        weight: z.array(z.number()),
        default: z.number().optional(),
      }),
      variable: z
        .object({
          weight: z
            .object({
              min: z.number(),
              max: z.number(),
            })
            .optional(),
          width: z
            .object({
              min: z.number(),
              max: z.number(),
            })
            .optional(),
          only: z.boolean().optional(),
        })
        .optional(),
    }),
    contentPlacement: z.string().optional(),
    badge: z
      .object({
        text: z.string(),
        variant: z
          .enum(['accent', 'success', 'warning', 'danger', 'neutral'])
          .optional(),
      })
      .optional(),
    donate: z
      .object({
        text: z.string().default('สนับสนุน'),
        link: z.string(),
      })
      .optional(),
  }),
});

const fontsEn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/fonts-en' }),
  schema: z.object({}),
});

const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    toc: z.boolean().optional(),
    order: z.number().optional(),
  }),
});

export const collections = { fonts, fontsEn, docs };
