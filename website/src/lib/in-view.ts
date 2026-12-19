/**
 * How far the page has to move, and no further, so that something stands in the free part of the
 * window. Positive: down. Zero: it is all in sight already.
 */
export interface Stretch {
  top: number;
  bottom: number;
}

/** `hold`: the end that stays in sight when the window is too small for the whole. */
export function shiftFor(it: Stretch, free: Stretch, hold: keyof Stretch): number {
  const tall = it.bottom - it.top > free.bottom - free.top;
  if (tall) return it[hold] - free[hold];
  if (it.top < free.top) return it.top - free.top;
  return Math.max(0, it.bottom - free.bottom);
}
