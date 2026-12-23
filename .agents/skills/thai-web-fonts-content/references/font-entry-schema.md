# Font Entry Schema & File Templates

Read this reference when writing `src/content/fonts/*.md`, `src/content/fonts-en/*.md`, `src/content/docs/*.md`, or CSS stylesheets in `thai-web-fonts`.

## `src/content/fonts/<slug>.md` Frontmatter Schema

Source of truth: `src/content.config.ts`.

| Field | Required | Allowed values / notes |
| --- | --- | --- |
| `title` | yes | Display name (e.g., `Plaimanas07`) |
| `font.title` | yes | Font family name matching `@font-face` `font-family` |
| `font.titleThai` | yes | Thai name of the font |
| `font.namespace` | yes | Exact folder name under `thai-web-fonts/fonts/` |
| `font.type` | yes | `sans-serif` \| `serif` \| `monospace` \| `cursive` |
| `font.loop` | yes | `looped` \| `loopless` |
| `font.category` | yes | Non-empty array of `body`, `heading`, `display`, `handwriting` |
| `font.author` | yes | Author string (map Thai values in `src/i18n/metadata.ts`) |
| `font.thaifaces` | no | Thaifaces specimen URL |
| `font.website` | no | Official font website URL |
| `font.source` | no | Source repository URL |
| `font.license` | no* | `{ text, textEn?, url }` (*include whenever known) |
| `font.download` | no | Custom download URL (external fonts) |
| `font.external` | no | `true` for fonts not hosted on `lazywasabi/thai-web-fonts` |
| `font.previewUrl` | no | String or non-empty string array of WOFF2 URLs (used by `sync-fonts.mjs` for external fonts) |
| `font.weight.weight` | yes | Array of numeric weights (e.g., `[400, 700]`) |
| `font.weight.default` | no | Default preview weight (e.g., `330` for `MiSansThai`) |
| `font.variable` | no | `{ weight?: { min, max }, width?: { min, max }, only?: boolean }` |
| `contentPlacement` | no | Set `usage` to render body notes inside the Usage tab |
| `badge` | no | `{ text, variant?: 'accent' \| 'success' \| 'warning' \| 'danger' \| 'neutral' }` |
| `donate` | no | `{ text = 'สนับสนุน', link }` |

## Frontmatter Examples

### New static font

```yaml
---
title: Plaimanas07
font:
  title: Plaimanas07
  titleThai: ปลายมนัส07
  namespace: Plaimanas07
  type: serif
  loop: loopless
  category: [display]
  author: Parin Rungpattarathakun, คัดสรร ดีมาก
  website: https://cadsondemak.github.io/Plaimanas07/
  source: https://github.com/cadsondemak/Plaimanas07
  license:
    text: 'SIL Open Font License, Version 1.1'
    url: https://github.com/cadsondemak/Plaimanas07/blob/main/OFL.txt
  weight:
    weight: [400]
badge:
  text: ใหม่
  variant: danger
---
```

### Variable-only font

```yaml
  weight:
    weight: [400, 500, 600, 700]
  variable:
    only: true
    weight:
      min: 400
      max: 700
```

### English body override (`src/content/fonts-en/<slug>.md`)

```markdown
---
---

**Note:** Droid Sans Thai only supports Thai characters. For Latin characters, consider pairing it with [Noto Sans Thai](/en/fonts/noto-sans-thai/).
```

## CSS Stylesheet Templates (`thai-web-fonts`)

### Static CSS: `fonts/<Namespace>/<Namespace>.css`

Normal weights only (no italics):

```css
@font-face {
  font-family: 'Font Display Name';
  src: url('<Namespace>-Regular.woff2') format('woff2');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}
```

### Variable CSS: `fonts/<Namespace>/var/<Namespace>[wght].css`

```css
@font-face {
  font-family: 'Font Display Name';
  src: url('<Namespace>[wght].woff2') format('woff2');
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
}
```

## `README.md` Entry Template (`thai-web-fonts`)

Add alphabetically under `## รายชื่อฟอนต์`:

```markdown
### [Font Title](https://fonts.wayla.app/fonts/<slug>/)

สัญญาอนุญาต: [License Text](<license-url>)  
เว็บไซต์: <website-url>  
ซอร์สโค้ด: <source-url>
```

(Note the two trailing spaces for Markdown line breaks; omit `เว็บไซต์` or `ซอร์สโค้ด` if unavailable.)

## Docs Frontmatter (`src/content/docs/*.md` & `src/content/docs/en/*.md`)

```yaml
---
title: Page Title
description: Concise SEO and summary description in the same language.
toc: true
order: 300
---
```
