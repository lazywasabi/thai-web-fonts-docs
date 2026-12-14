import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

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
      author: z.string(),
      thaifaces: z.string().optional(),
      website: z.string().optional(),
      source: z.string().optional(),
      license: z.string().optional(),
      download: z.string().optional(),
      external: z.boolean().optional(),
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
  }),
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

export const collections = { fonts, docs };
