/** Free room on a page: how far a rectangle is from the things it must not touch. */

export interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

/** The gap between a box and a rectangle (0 when they touch or overlap). */
export function gap(box: Box, x: number, y: number, w: number, h: number): number {
  const dx = Math.max(box.l - (x + w), x - box.r, 0);
  const dy = Math.max(box.t - (y + h), y - box.b, 0);
  return dx && dy ? Math.hypot(dx, dy) : Math.max(dx, dy);
}

/**
 * The room around a rectangle: the gap to the nearest box, but no more than `cap` (more is no
 * better), or -1 when something is closer than `need`.
 */
export function clearance(
  x: number,
  y: number,
  w: number,
  h: number,
  boxes: readonly Box[],
  cap: number,
  need: number,
): number {
  let least = cap;
  for (const box of boxes) {
    least = Math.min(least, gap(box, x, y, w, h));
    if (least < need) return -1;
  }
  return least;
}
