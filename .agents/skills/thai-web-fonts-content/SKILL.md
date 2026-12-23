---
name: thai-web-fonts-content
description: Use this skill when adding or updating fonts, CSS font stylesheets, font metadata, documentation pages, changelogs, or release versions across thai-web-fonts and thai-web-fonts-docs (fonts.wayla.app), even when the user only mentions a new font, a doc edit, or a version bump.
---

# Thai Web Fonts Content & Release Workflow

Maintain content consistently across the two paired repositories:
- Main font repo: `thai-web-fonts` (WOFF2 files, CSS stylesheets, `LICENSE.txt`, `README.md`, upstream `skills/thai-web-fonts/SKILL.md`)
- Docs/directory site: `thai-web-fonts-docs` (Astro site, metadata, glyphs, i18n, docs, public `.well-known` skill mirror)

For exact Zod schemas, frontmatter examples, and CSS templates, read [references/font-entry-schema.md](references/font-entry-schema.md).

## 1. Adding or Updating a Font

### Main repo (`thai-web-fonts`)

Skip steps 1–4 for external fonts (`external: true`, e.g., `MiSansThai`).

1. **Verify font files & naming** in `fonts/<Namespace>/` (and `fonts/<Namespace>/var/` for variable fonts):
   - Static: `<Namespace>-<Weight>.woff2` (and `<Namespace>-<Weight>Italic.woff2` if provided).
   - Variable: `var/<Namespace>[wght].woff2` (and `var/<Namespace>-Italic[wght].woff2` if provided).
   - Match existing sibling fonts for PascalCase/hyphen naming and folder name.
2. **Create/update static CSS** at `fonts/<Namespace>/<Namespace>.css`:
   - Include `@font-face` rules for all **normal** weights (exclude italics), with `font-display: swap;`.
   - Set `font-family` to the font's display `title` (e.g., `'Inter Thai Looped'`).
   - Skip for variable-only fonts (`variable.only: true`).
3. **Create/update variable CSS** at `fonts/<Namespace>/var/<Namespace>[wght].css` when variable `.woff2` files exist (`font-weight: <min> <max>;`, `font-display: swap;`).
4. **Add/verify `fonts/<Namespace>/LICENSE.txt`** matching the upstream font license.
5. **Update `README.md`** in alphabetical order under `## รายชื่อฟอนต์` with link to `https://fonts.wayla.app/fonts/<slug>/`, license link, and website/source links if available.

### Docs repo (`thai-web-fonts-docs`)

6. **Create/update `src/content/fonts/<slug>.md`**:
   - Follow the schema in [references/font-entry-schema.md](references/font-entry-schema.md).
   - **Never guess** missing required or factual metadata (`titleThai`, `type`, `loop`, `category`, `author`, `license`, `weight`, `variable`, upstream URLs). Ask the user before writing.
   - For **new** fonts, add `badge: { text: ใหม่, variant: danger }`.
   - Do **not** add legacy `menu` frontmatter.
   - For **external fonts** (`external: true`), also set `previewUrl` (string or YAML list) and `contentPlacement: usage` if notes belong in the Usage tab.
7. **Add English body override** when `src/content/fonts/<slug>.md` has body text:
   - Create `src/content/fonts-en/<slug>.md` with empty frontmatter (`---\n---`) and the English translation.
   - Use `/en/fonts/<slug>/` for internal font links inside the English note.
8. **Update `src/i18n/metadata.ts`** if any Thai value is not yet mapped:
   - `font.author` → `AUTHOR_EN_MAP`
   - `badge.text` → `BADGE_EN_MAP`
   - `donate.text` → `DONATE_EN_MAP`
   - For license text in English, set `font.license.textEn` directly in frontmatter.
9. **Sync generated metadata and glyphs**:
   - Run `pnpm sync:fonts` in `thai-web-fonts-docs` to update `src/data/fonts-meta.json` and `public/data/glyphs/<Namespace>.json`.
   - Commit both generated files (CI does not check out the local `thai-web-fonts` repo).

## 2. Adding or Updating Documentation Pages

1. **Keep TH and EN in sync**:
   - Thai (default): `src/content/docs/<slug>.md`
   - English: `src/content/docs/en/<slug>.md`
2. **Fill frontmatter** on both files:
   - Required: `title`
   - Required by convention: `description` (localized)
   - Optional: `toc: true|false`, `order: <number>`
3. **Use locale-correct internal links**:
   - TH: `/fonts/<slug>/`, `/docs/<slug>/`
   - EN: `/en/fonts/<slug>/`, `/en/docs/<slug>/`
   - Keep canonical `.md` endpoint links unprefixed (`/fonts/<slug>.md`, `/docs/<slug>.md`) on both locales.
4. Ask the user if factual details are missing or ambiguous.

## 3. Bumping Version & Releasing

When releasing a new `thai-web-fonts` version (`X.Y.Z`):

1. **Update version constants** in `thai-web-fonts-docs/scripts/sync-fonts.mjs`:
   - `TWF_VERSION = 'X.Y.Z'`
   - `TWF_VERSION_MINOR = 'X.Y'`
   - `TWF_VERSION_MAJOR = 'X'`
2. **Regenerate metadata** with `pnpm sync:fonts` in `thai-web-fonts-docs` so `src/data/fonts-meta.json` records the new `twfVersion`, `twfVersionMinor`, and `twfVersionMajor`.
3. **Update version references in both `SKILL.md` files** (keep them byte-identical):
   - `thai-web-fonts/skills/thai-web-fonts/SKILL.md`
   - `thai-web-fonts-docs/public/.well-known/agent-skills/thai-web-fonts/SKILL.md`
   Update the `@<major>`, `@<minor>`, and `@<patch>` version pinning lines (and any other version mentions).
4. **Update the `sha256` digest** in `thai-web-fonts-docs/public/.well-known/agent-skills/index.json`:
   ```bash
   sha256sum public/.well-known/agent-skills/thai-web-fonts/SKILL.md
   ```
   Copy the hex hash into `"digest": "sha256:<hex>"`.
5. **Update both changelogs** with `## vX.Y.Z (YYYY-MM-DD)` at the top:
   - `src/content/docs/changelog.md` (Thai, `/fonts/<slug>/` links)
   - `src/content/docs/en/changelog.md` (English, `/en/fonts/<slug>/` links)
   - **If release notes, upstream versions, or release date are unknown, ask the user.**
6. **Verify sync and build** before finishing:
   ```bash
   diff -u ../thai-web-fonts/skills/thai-web-fonts/SKILL.md public/.well-known/agent-skills/thai-web-fonts/SKILL.md
   pnpm check && pnpm lint && pnpm build
   ```
   All commands must exit with 0 errors.
7. **Git tag / release reminder**: Remind the user to tag and push `vX.Y.Z` on `lazywasabi/thai-web-fonts` so jsDelivr serves `@X`, `@X.Y`, and `@X.Y.Z`. Only create tags or push if explicitly asked.
