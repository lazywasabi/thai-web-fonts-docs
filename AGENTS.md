# Thai Web Fonts Docs — Agent Guide

Documentation and directory website for **Thai Web Fonts** (`https://fonts.wayla.app`), curating 54 free-to-use Thai web fonts (WOFF2) hosted via jsDelivr CDN or downloadable as `.zip` archives.

## Tech Stack

- **Framework**: Astro (`output: 'static'`, Content Collections with Zod schemas)
- **Interactive Islands**: Svelte 5 (`@astrojs/svelte`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, `@tailwindcss/typography`, class-based dark mode via `@custom-variant dark`) — **do not use daisyUI**
- **Icons**: `@lucide/svelte` (Svelte) and `@lucide/astro` (Astro)
- **Package Manager**: `pnpm` (never `npm`; keep `pnpm-lock.yaml` committed)
- **Linter & Formatter**: Biome (`biome.json`)
- **Font Sync Script**: Node.js with `fontkit` (`pnpm sync:fonts` / `node scripts/sync-fonts.mjs`)

## Commands

```bash
pnpm install              # Install Node dependencies
pnpm dev                  # Start local dev server
pnpm check                # Run Astro + TypeScript diagnostics
pnpm lint                 # Run Biome lint + format check
pnpm lint:fix             # Apply safe Biome fixes and formatting
pnpm format               # Format files with Biome
pnpm build                # Build static site to dist/
pnpm preview              # Preview built site locally
pnpm deploy               # Build and deploy static site to Cloudflare Workers via cf CLI
pnpm sync:fonts           # Regenerate src/data/fonts-meta.json and public/data/glyphs/*.json
pnpm sync:popularity      # Fetch jsDelivr monthly stats to src/data/fonts-popularity.json
```

## Repository Layout

- `src/content.config.ts` — Zod schemas for `fonts` and `docs` collections
- `src/content/fonts/*.md` — 54 font metadata entries (and optional custom notes)
- `src/content/docs/*.md` — Documentation pages (`getting-started`, `versioning`, `ai-agent`, `changelog`)
- `src/data/fonts-meta.json` — Machine-generated version numbers (`twfVersion`, `twfVersionMinor`, `twfVersionMajor`) and `.woff2` file lists per namespace
- `src/data/fonts-popularity.json` — Machine-generated monthly jsDelivr popularity scores and ranks per namespace
- `public/data/glyphs/<Namespace>.json` — Machine-generated Unicode codepoints per font (lazy-loaded by the Glyphs tab)
- `src/lib/fonts.ts` — CDN URL builders, weight name mappings, and `fonts-meta.json` helpers
- `src/lib/preview-texts.ts` — Thai provincial mottoes used for random specimen preview text
- `src/lib/clamp-lines.ts` — Svelte action (`clampLines`) for grapheme-aware 3-line text clamping
- `src/components/FontDirectory.svelte` — Home page directory state, URL sync, and lazy `@font-face` loading (subcomponents in `src/components/directory/`)
- `src/components/FontDetailTabs.svelte` — Font detail tab shell, URL sync, and `@font-face` injection (tab panels in `src/components/font-detail/`)
- `src/pages/fonts/[slug].astro` — Static routes for all 54 fonts (`/fonts/<slug>/`)
- `src/pages/fonts/[slug].md.ts` — Static Markdown twins for all 54 fonts (`/fonts/<slug>.md`)
- `src/pages/docs/[...slug].astro` — Documentation routes (`/docs/getting-started/`, `/docs/versioning/`, `/docs/ai-agent/`, `/docs/changelog/`)
- `src/pages/docs/[...slug].md.ts` — Static Markdown twins for documentation pages (`/docs/<slug>.md`)
- `src/pages/fonts.json.ts` — Static JSON catalog of all fonts, weights, CDN URLs, and `.woff2` file lists (`/fonts.json`)
- `src/pages/llms.txt.ts` — Static `llms.txt` index (`/llms.txt`)
- `public/.well-known/agent-skills/` — Agent Skill (`SKILL.md`, mirrored from [`lazywasabi/thai-web-fonts`](https://github.com/lazywasabi/thai-web-fonts/blob/main/skills/thai-web-fonts/SKILL.md)) and `.well-known/agent-skills/index.json` discovery endpoint (update the `sha256` digest in `index.json` whenever `SKILL.md` changes)
- `public/_redirects` — Cloudflare Workers Static Assets 301 redirects (`/fonts` → `/`, `/fonts/` → `/`, `/fonts/noto-sans-thai-ui/` → `/fonts/noto-sans-thai/`)
- `scripts/sync-fonts.mjs` — Syncs `.woff2` file lists from `~/Projects/thai-web-fonts` (or shallow-clones from GitHub into a temporary directory if not present locally) and extracts glyph codepoints
- `scripts/sync-popularity.mjs` — Fetches top 5 jsDelivr versions' monthly `.woff2` stats and writes `src/data/fonts-popularity.json`
- `cloudflare.config.ts` — Cloudflare Workers configuration (`cf` CLI, static assets with `404-page` handling)
- `.github/workflows/deploy.yml` — Builds and deploys static assets to Cloudflare Workers via `cf` CLI

## Project Conventions & Gotchas

- **Committed generated data**: `~/Projects/thai-web-fonts` is a separate local repository and is not checked out in GitHub Actions CI. Always run `pnpm sync:fonts` locally and commit `src/data/fonts-meta.json` and `public/data/glyphs/*.json` whenever fonts or versions change.
- **External fonts (`MiSansThai`)**: Marked `external: true` with `contentPlacement: usage` and custom weights (`150–700`, default `330`). It has no jsDelivr CDN files; preview and glyph extraction pair `MiSansThaiVF.woff2` with `MiSansLatinVF.woff2`, and its usage notes render inside the Usage tab via the `usageExtra` slot.
- **Variable-only fonts**: Fonts with `variable.only: true` (e.g., `GoogleSansThai`, `GoogleSansThaiLoopless`) only show Variable CSS snippets in the Usage tab.
- **Dark mode**: Persisted in `localStorage` (`light` / `dark` / `system`) with an inline `<head>` script in `src/layouts/BaseLayout.astro` to prevent FOUC and `color-scheme: dark` in `src/styles/global.css`.
- **Prose code styling**: Keep `prose-code:before:content-none prose-code:after:content-none` on `.prose` containers so inline `<code>` does not render extra backticks.

## Verification

Before finishing any code or content change, run:

```bash
pnpm check && pnpm lint && pnpm build
```

All must exit with 0 errors.

## Documentation Maintenance

When a change makes any instruction or reference here inaccurate (such as adding/removing scripts, changing collection schemas, or updating build/deploy commands), update `AGENTS.md` in the same change. Keep `AGENTS.md` concise and focused on durable project guidance.
