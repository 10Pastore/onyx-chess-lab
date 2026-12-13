/** Geometry of a guided tour: where its card goes next to the element it points at. */

export type Rect = { top: number; left: number; width: number; height: number };
export type Size = { width: number; height: number };

/** Space between the highlighted element and the card. */
const GAP = 14;
/** The card never gets closer than this to the window's edges. */
const MARGIN = 12;

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Where the card goes: below the target if it fits, else above, to its right or to its left;
 * centred in the window when there is no target. When nothing fits (a target taller than the
 * window, say), it stays inside the window, at its bottom.
 */
export function placeCard(
    target: Rect | null,
    card: Size,
    viewport: Size,
): { top: number; left: number } {
    const maxLeft = viewport.width - card.width - MARGIN;
    const maxTop = viewport.height - card.height - MARGIN;
    if (!target) {
        return {
            top: clamp((viewport.height - card.height) / 2, MARGIN, maxTop),
            left: clamp((viewport.width - card.width) / 2, MARGIN, maxLeft),
        };
    }
    const centredLeft = clamp(target.left + target.width / 2 - card.width / 2, MARGIN, maxLeft);
    const centredTop = clamp(target.top + target.height / 2 - card.height / 2, MARGIN, maxTop);
    const below = target.top + target.height + GAP;
    if (below + card.height <= viewport.height - MARGIN) return { top: below, left: centredLeft };
    const above = target.top - GAP - card.height;
    if (above >= MARGIN) return { top: above, left: centredLeft };
    const right = target.left + target.width + GAP;
    if (right + card.width <= viewport.width - MARGIN) return { top: centredTop, left: right };
    const left = target.left - GAP - card.width;
    if (left >= MARGIN) return { top: centredTop, left };
    return { top: maxTop, left: centredLeft };
}

/** The highlight around a target: a little padding, and never outside the window. */
export function highlightRect(target: Rect, viewport: Size, padding = 6): Rect {
    const top = Math.max(target.top - padding, 2);
    const left = Math.max(target.left - padding, 2);
    const bottom = Math.min(target.top + target.height + padding, viewport.height - 2);
    const right = Math.min(target.left + target.width + padding, viewport.width - 2);
    return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}
