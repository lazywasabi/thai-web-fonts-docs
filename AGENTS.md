# Thai Web Fonts Docs — Agent Guide

Documentation and directory website for **Thai Web Fonts** (`https://fonts.wayla.app`), curating free-to-use Thai web fonts (WOFF2) hosted via jsDelivr CDN or downloadable as `.zip` archives.

## Tech Stack

- **Framework**: Astro (`output: 'static'`, Content Collections with Zod schemas)
- **Markdown**: `@astrojs/markdown-satteri` with `hast-external-links` (adds `target="_blank" rel="noopener noreferrer"` to external links) and Shiki dual light/dark themes
- **Interactive Islands**: Svelte 5
- **Styling**: Tailwind CSS v4 (class-based dark mode via `@custom-variant dark`) — **do not use daisyUI**
- **Icons**: `@lucide/svelte` and `@lucide/astro`
- **Package Manager**: `pnpm` (never `npm`; keep `pnpm-lock.yaml` committed)
- **Linter & Formatter**: Biome (`biome.json`, ignores `dist`, `public`, `src/data/fonts-meta.json`, and `**/*.md`)
- **Font Sync Script**: Node.js with `fontkit` (`pnpm sync:fonts`)

## Commands

```bash
pnpm install              # Install Node dependencies
pnpm dev                  # Start local dev server
pnpm check                # Run Astro + Svelte + TypeScript diagnostics
pnpm lint                 # Run Biome lint + format check
pnpm lint:fix             # Apply safe Biome fixes and formatting
pnpm format               # Format files with Biome
pnpm build                # Build static site to dist/
pnpm preview              # Preview built site locally
pnpm deploy               # Deploy static site to Cloudflare Workers via cf CLI
pnpm sync:fonts           # Regenerate src/data/fonts-meta.json and public/data/glyphs/*.json
pnpm sync:popularity      # Fetch jsDelivr monthly stats to src/data/fonts-popularity.json
```

## Repository Layout

- `src/content.config.ts` — Zod schemas for `fonts`, `fontsEn` (optional English note overrides), and `docs` collections
- `src/content/fonts/*.md` — Font metadata entries (structured `font.license: { text, textEn?, url }`) and optional Thai notes (schema in `src/content.config.ts`)
- `src/content/fonts-en/*.md` — Optional English Markdown note overrides for fonts that have body text
- `src/content/docs/*.md` & `src/content/docs/en/*.md` — Thai (default) and English documentation pages
- `src/i18n/` — UI translation dictionary (`ui.ts`), path helpers (`localizePath`), and centralized author/badge/donate English maps (`metadata.ts`)
- `src/data/fonts-meta.json` — Machine-generated version numbers (`twfVersion`, `twfVersionMinor`, `twfVersionMajor`) and `.woff2` file lists per namespace
- `src/data/fonts-popularity.json` — Machine-generated monthly jsDelivr popularity scores and ranks per namespace
- `public/data/glyphs/<Namespace>.json` — Machine-generated Unicode codepoints per font (lazy-loaded by the Glyphs tab)
- `src/lib/` — CDN URL builders, weight mappings, `fonts-meta.json` helpers, preview/playground font loaders, motion helpers, preview specimen texts, and Svelte actions
- `src/components/pages/` — Shared localized page view components (`HomePage`, `FontDetailPage`, `PlaygroundPage`, `DocPage`, `ChangelogPage`, `NotFoundPage`)
- `src/components/FontDirectory.svelte` — Home page directory state, URL sync, and lazy `@font-face` loading (subcomponents in `src/components/directory/`)
- `src/components/FontDetailTabs.svelte` — Font detail tab shell, URL sync, and `@font-face` injection (tab panels in `src/components/font-detail/`)
- `src/components/playground/` — Multi-font block Playground editor (`FontPlayground.svelte`, style inspector, font picker, used-fonts panel, and block helpers)
- `src/pages/` & `src/pages/en/` — Thin Thai (unprefixed) and English (`/en/`) route wrappers
- `src/pages/fonts/[slug].md.ts` & `src/pages/docs/[...slug].md.ts` — Canonical English-first Markdown routes for AI agents (`/fonts/<slug>.md`, `/docs/<slug>.md`)
- `src/pages/fonts.json.ts` — Static JSON catalog of all fonts, weights, CDN URLs, and `.woff2` file lists (`/fonts.json`)
- `src/pages/llms.txt.ts` — Static English `llms.txt` index (`/llms.txt`)
- `public/.well-known/agent-skills/` — Agent Skill (`SKILL.md`, mirrored from [`lazywasabi/thai-web-fonts`](https://github.com/lazywasabi/thai-web-fonts/blob/main/skills/thai-web-fonts/SKILL.md)) and `index.json` discovery endpoint (update the `sha256` digest in `index.json` whenever `SKILL.md` changes)
- `public/_redirects` & `public/_headers` — Cloudflare Workers Static Assets 301 redirects (including `/en/fonts/:slug.md` and `/en/docs/:slug.md` to canonical `.md` URLs) and custom response headers
- `scripts/sync-fonts.mjs` — Syncs `.woff2` file lists from `~/Projects/thai-web-fonts` (or shallow-clones from GitHub into a temporary directory if not present locally) and extracts glyph codepoints
- `scripts/sync-popularity.mjs` — Fetches top 10 jsDelivr versions' monthly `.woff2` stats (combining static max + per-axis variable max) and writes `src/data/fonts-popularity.json`
- `cloudflare.config.ts` — Cloudflare Workers configuration (`cf` CLI, static assets with `404-page` handling)
- `.github/workflows/deploy.yml` — CI checks (`pnpm check && pnpm lint`, `cf build`, `cf deploy --prebuilt --dry-run`) and deploys on push to `main` unless the commit message contains `[skip deploy]`

## Project Conventions & Gotchas

- **Internationalization (i18n)**: Astro built-in i18n with `defaultLocale: 'th'`, `locales: ['th', 'en']`, `prefixDefaultLocale: false`. Thai pages live at `/`, English pages at `/en/`. Preview specimen text stays Thai by default on both locales.
- **Canonical AI/data endpoints**: `/fonts/<slug>.md`, `/docs/<slug>.md`, `/fonts.json`, and `/llms.txt` are English-first and not duplicated under `/en/`. Both TH and EN HTML pages point their `rel="alternate" type="text/markdown"` link to the single canonical `.md` URL. The interactive `/playground/` page is intentionally excluded from `/llms.txt` and has no `.md` twin.
- **Committed generated data**: `~/Projects/thai-web-fonts` is a separate local repository and is not checked out in GitHub Actions CI. Always run `pnpm sync:fonts` locally and commit `src/data/fonts-meta.json` and `public/data/glyphs/*.json` whenever fonts or versions change.
- **External fonts (`MiSansThai`)**: Marked `external: true` with `contentPlacement: usage` and custom weights (`150–700`, default `330`). It has no jsDelivr CDN files; preview and glyph extraction pair `MiSansThaiVF.woff2` with `MiSansLatinVF.woff2`, and its usage notes render inside the Usage tab via the `usageExtra` slot.
- **Variable-only fonts**: Fonts with `variable.only: true` only show Variable CSS snippets in the Usage tab.
- **Dark mode**: Persisted in `localStorage` (`light` / `dark` / `system`) with an inline `<head>` script in `src/layouts/BaseLayout.astro` to prevent FOUC and `color-scheme: dark` in `src/styles/global.css`.
- **Prose code styling**: Keep `prose-code:before:content-none prose-code:after:content-none` on `.prose` containers so inline `<code>` does not render extra backticks.

## Verification

Before finishing any code or content change, run:

```bash
pnpm check && pnpm lint && pnpm build
```

All must exit with 0 errors.

## Documentation Maintenance

When a change makes any instruction or reference here inaccurate (such as adding/removing scripts, changing collection schemas, or updating build/deploy commands), update `AGENTS.md` in the same change.

- Keep `AGENTS.md` concise and focused on durable project-wide guidance.
- Put detailed or occasionally needed references in focused files under `docs/` instead of cluttering `AGENTS.md`.
- Do not add new `docs/` files by default; create one only when the content is durable enough to maintain.
