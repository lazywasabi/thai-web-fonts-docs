---
title: Getting Started
description: Quick guide to using free Thai web fonts via jsDelivr CDN with WOFF2 files, @font-face rules, and ready-to-use CSS links.
toc: true
order: 100
---

Thai Web Fonts curates Thai fonts that are free for commercial use as ready-to-use web fonts, offering an additional option alongside [Google Fonts](https://fonts.google.com/) and [Fontsource](https://fontsource.org/). All font files are hosted on [GitHub](https://github.com/lazywasabi/thai-web-fonts).

## CDN

Use [jsDelivr](https://www.jsdelivr.com/) to serve fonts via CDN.

Font file URL format:

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/FontNamespace/FileName.woff2
```

All fonts are served in WOFF2 format. Check the available file list on each font's detail page or on [jsDelivr](https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/). (You can also pin `@{{TWF_VERSION_MAJOR}}` to a minor or patch version—see [Versioning](/en/docs/versioning/) for details.)

Example:

```css
@font-face {
  font-family: 'Noto Sans Thai';
  src: url('https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai-Regular.woff2') format('woff2');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}
```

## CSS

Each font page provides ready-to-use CSS snippets covering all normal (non-italic) weights, which suits most projects. You can embed the stylesheet with `<link>` or copy the `@font-face` / `@import` snippet directly.

Even though the stylesheet declares every weight, browsers only download the font files that are actually used on the page, so it won't hurt performance.

If you need additional styles such as italic (when supported by a font), you can write custom `@font-face` rules using the full file list shown on the font's detail page.

Stylesheet URL format:

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/FontNamespace/FontNamespace.css
```

Example:

```html
<link href="https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.css" rel="stylesheet" />
```

### Variable Fonts

Many fonts support [**Variable Fonts**](/en/?variable=1) (and some are variable-only), bundling all weights into a single file for fine-grained control and fewer network requests. Variable files live under the `var/` directory, for example:

```html
<link href="https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/var/NotoSansThai[wght].css" rel="stylesheet" />
```

You can inspect and copy the variable CSS snippet from the **Usage** tab on any supported font's page.

### Minifying or Combining CSS

jsDelivr can automatically minify CSS files when you add `.min` before `.css`:

- [Regular CSS example](https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.css)
- [Minified CSS example](https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.min.css)

You can also combine multiple CSS files into one request—see the [jsDelivr documentation](https://www.jsdelivr.com/documentation#id-combine-multiple-files).

- [Example combining Noto Sans Thai and Noto Sans Thai Looped](https://cdn.jsdelivr.net/combine/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.css,gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThaiLooped/NotoSansThaiLooped.css)

## Downloading Fonts

Download font archives using the download button on each font's detail page. In addition to WOFF2, most archives include TTF or OTF files for desktop installation and other non-web uses.

Due to license terms, some fonts cannot be downloaded directly and will link to the author's official download page instead.
