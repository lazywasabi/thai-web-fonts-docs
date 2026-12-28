export interface PreviewFontItem {
  namespace: string;
  previewUrls: string[];
  isVariable: boolean;
  defaultWeight: number;
}

export type PreviewFontStatus = 'loading' | 'loaded' | 'error';

export interface PreviewFontLoaderOptions {
  root?: Element | null;
  rootMargin?: string;
}

export interface PreviewFontLoader {
  load: (item: PreviewFontItem) => void;
  observeCard: (
    node: HTMLElement,
    item: PreviewFontItem,
  ) => { destroy: () => void };
  destroy: () => void;
}

export function createPreviewFontLoader(
  onStatusChange: (namespace: string, status: PreviewFontStatus) => void,
  options?: PreviewFontLoaderOptions,
): PreviewFontLoader {
  const startedNamespaces = new Set<string>();
  const observedCards = new WeakMap<Element, PreviewFontItem>();
  let cardObserver: IntersectionObserver | null = null;
  let destroyed = false;

  function load(item: PreviewFontItem) {
    if (startedNamespaces.has(item.namespace)) return;
    startedNamespaces.add(item.namespace);

    if (item.previewUrls.length === 0) {
      onStatusChange(item.namespace, 'loaded');
      return;
    }

    const family = `TWF-Preview-${item.namespace}`;
    const weightDecl = item.isVariable
      ? '100 900'
      : String(item.defaultWeight || 400);

    // Fallback for environments without the CSS Font Loading API
    if (typeof FontFace === 'undefined' || !document.fonts) {
      const style = document.createElement('style');
      style.textContent = [...item.previewUrls]
        .reverse()
        .map(
          (url) => `@font-face {
  font-family: '${family}';
  src: url('${url}') format('woff2');
  font-style: normal;
  font-weight: ${weightDecl};
  font-display: swap;
}`,
        )
        .join('\n');
      document.head.appendChild(style);
      onStatusChange(item.namespace, 'loaded');
      return;
    }

    // Reverse so previewUrls[0] is added last and takes highest matching priority
    const faces = [...item.previewUrls].reverse().map(
      (url) =>
        new FontFace(family, `url('${url}') format('woff2')`, {
          style: 'normal',
          weight: weightDecl,
          display: 'swap',
        }),
    );

    void Promise.allSettled(faces.map((face) => face.load())).then(
      (results) => {
        if (destroyed) return;
        let hasLoaded = false;
        for (const result of results) {
          if (result.status === 'fulfilled') {
            document.fonts.add(result.value);
            hasLoaded = true;
          }
        }
        onStatusChange(item.namespace, hasLoaded ? 'loaded' : 'error');
      },
    );
  }

  function getCardObserver(): IntersectionObserver {
    if (!cardObserver) {
      cardObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const item = observedCards.get(entry.target);
            if (item) {
              load(item);
              observedCards.delete(entry.target);
            }
            cardObserver?.unobserve(entry.target);
          }
        },
        {
          root: options?.root ?? null,
          rootMargin: options?.rootMargin ?? '200px 0px',
        },
      );
    }
    return cardObserver;
  }

  function observeCard(node: HTMLElement, item: PreviewFontItem) {
    if (startedNamespaces.has(item.namespace)) {
      return { destroy() {} };
    }
    observedCards.set(node, item);
    getCardObserver().observe(node);
    return {
      destroy() {
        observedCards.delete(node);
        cardObserver?.unobserve(node);
      },
    };
  }

  function destroy() {
    destroyed = true;
    cardObserver?.disconnect();
    cardObserver = null;
  }

  return { load, observeCard, destroy };
}
