---
title: Versioning
description: How Thai Web Fonts uses Semver-style version tags so your jsDelivr CDN URLs stay stable and predictable.
toc: true
order: 200
---

Sample URLs and `@font-face` snippets on this site always include a version tag. Avoid removing the version or using `latest`, because pinned URLs keep working even if file layouts change in the future.

Versioning follows a [semver](https://semver.org/)-like convention, so you can safely reference the major version tag without worrying about broken links.

- **Major:** Incremented for breaking URL changes such as renaming files or removing fonts.
- **Minor:** Incremented for file updates that keep URLs compatible but may change rendering, such as adding new fonts or updating a font release.
- **Patch:** Changes that do not affect rendering, such as metadata updates or non-visual fixes.

<div class="not-prose my-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent-line bg-accent-soft/60 px-4 py-3.5">
  <div class="flex items-center gap-3">
    <span class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent-ink">
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </svg>
    </span>
    <div>
      <div class="text-xs font-medium text-ink-muted">Current version</div>
      <div class="text-base font-bold text-ink">v{{TWF_VERSION}}</div>
    </div>
  </div>
  <a
    href="/en/docs/changelog/"
    class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-accent-line bg-surface px-3 py-1.5 text-xs font-medium text-accent-ink transition-colors hover:bg-accent-soft"
  >
    View changelog →
  </a>
</div>

For most websites, using the major version alone is recommended—you receive the latest font updates while guaranteeing URL stability:

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/FontNamespace/FileName.woff2
```

If you want to prevent visual glyph changes when an upstream font is updated (which [has happened before](/en/docs/changelog/#v740-2024-09-06)), pin to the minor version:

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MINOR}}/fonts/FontNamespace/FileName.woff2
```

If you need files locked 100% immutably (and benefit from permanent CDN caching on jsDelivr), specify the full 3-part version:

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION}}/fonts/FontNamespace/FileName.woff2
```

Learn more about GitHub version selectors in the [jsDelivr documentation](https://www.jsdelivr.com/documentation#id-github), and browse release history in the [changelog](/en/docs/changelog/).
