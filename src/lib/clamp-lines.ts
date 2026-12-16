const graphemeSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('th', { granularity: 'grapheme' })
    : null;

function getGraphemeOffsets(text: string): number[] {
  const offsets = [0];
  if (graphemeSegmenter) {
    for (const seg of graphemeSegmenter.segment(text)) {
      offsets.push(seg.index + seg.segment.length);
    }
  } else {
    for (const ch of text) {
      offsets.push(offsets[offsets.length - 1] + ch.length);
    }
  }
  return offsets;
}

function countRangeLines(rects: DOMRectList, fontSizePx: number): number {
  let lines = 0;
  let lastTop = -Infinity;
  const threshold = Math.max(4, fontSizePx * 0.5);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r.height === 0 || r.width === 0) continue;
    if (r.top - lastTop > threshold) {
      lines++;
      lastTop = r.top;
    }
  }
  return lines;
}

export interface ClampLinesParams {
  text: string;
  size: number;
  tick: number;
}

/**
 * Svelte action that clamps text to at most 3 visual lines along grapheme
 * boundaries, appending an ellipsis when truncated.
 */
export function clampLines(node: HTMLElement, params: ClampLinesParams) {
  let current = params;
  let rafId = 0;
  let lastWidth = -1;

  const applyClamp = () => {
    rafId = 0;
    const fullText = current.text;
    if (!fullText) {
      node.textContent = '';
      return;
    }

    node.textContent = fullText;
    const textNode = node.firstChild;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;

    const range = document.createRange();
    range.selectNodeContents(textNode);
    if (countRangeLines(range.getClientRects(), current.size) <= 3) {
      return;
    }

    const offsets = getGraphemeOffsets(fullText);
    let lo = 0;
    let hi = offsets.length - 1;

    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      range.setStart(textNode, 0);
      range.setEnd(textNode, offsets[mid]);
      if (countRangeLines(range.getClientRects(), current.size) <= 3) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }

    while (lo > 0) {
      const prefix = fullText.slice(0, offsets[lo]).trimEnd();
      const candidate = prefix ? `${prefix}…` : '…';
      node.textContent = candidate;
      const nextText = node.firstChild;
      if (!nextText || nextText.nodeType !== Node.TEXT_NODE) break;
      range.selectNodeContents(nextText);
      if (countRangeLines(range.getClientRects(), current.size) <= 3) {
        break;
      }
      lo--;
    }
  };

  const schedule = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(applyClamp);
  };

  const resizeObserver = new ResizeObserver((entries) => {
    const width = entries[0]?.contentRect.width ?? 0;
    if (Math.abs(width - lastWidth) > 0.5) {
      lastWidth = width;
      schedule();
    }
  });
  resizeObserver.observe(node);
  schedule();

  return {
    update(next: ClampLinesParams) {
      if (
        next.text === current.text &&
        next.size === current.size &&
        next.tick === current.tick
      ) {
        return;
      }
      current = next;
      schedule();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    },
  };
}
