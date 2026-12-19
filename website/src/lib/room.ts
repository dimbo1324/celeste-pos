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

export interface Spot {
  x: number;
  y: number;
}

/**
 * The best free place for a `w` × `h` rectangle inside `view`, keeping `need` from every box: the
 * roomiest, and of equal ones the nearest to `prefer`. A `current` place that is still free and in
 * view wins, so nothing jumps while it can stay. Null when there is no free place at all.
 */
export function pickSpot(
  view: Box,
  w: number,
  h: number,
  boxes: readonly Box[],
  prefer: Spot,
  need: number,
  step = 12,
  current: Spot | null = null,
): Spot | null {
  const cap = need * 3;
  const inView = (s: Spot) =>
    s.x >= view.l && s.y >= view.t && s.x + w <= view.r && s.y + h <= view.b;
  if (current && inView(current) && clearance(current.x, current.y, w, h, boxes, cap, need) >= 0)
    return current;
  let best: Spot | null = null;
  let bestScore = -Infinity;
  for (let y = view.t; y + h <= view.b; y += step)
    for (let x = view.l; x + w <= view.r; x += step) {
      const free = clearance(x, y, w, h, boxes, cap, need);
      if (free < 0) continue;
      const score = free * 2 - Math.hypot(x - prefer.x, y - prefer.y) * 0.05;
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  return best;
}
