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

export interface Size {
  w: number;
  h: number;
}

/** Where the bubble stands, seen from the one who speaks. */
export type Side = "above" | "below" | "left" | "right";

/** A speaker and its bubble, side by side: where each of them goes. */
export interface Pair {
  who: Spot;
  bubble: Spot;
  side: Side;
}

/** The two as one rectangle for each side of the bubble, with the places of both inside it. */
function layouts(who: Size, bubble: Size, between: number): (Pair & Size)[] {
  const w = Math.max(who.w, bubble.w);
  const h = Math.max(who.h, bubble.h);
  const row = who.w + between + bubble.w;
  const column = who.h + between + bubble.h;
  const midX = (one: Size) => (w - one.w) / 2;
  const midY = (one: Size) => (h - one.h) / 2;
  return [
    {
      side: "above",
      w,
      h: column,
      who: { x: midX(who), y: bubble.h + between },
      bubble: { x: midX(bubble), y: 0 },
    },
    {
      side: "right",
      w: row,
      h,
      who: { x: 0, y: midY(who) },
      bubble: { x: who.w + between, y: midY(bubble) },
    },
    {
      side: "left",
      w: row,
      h,
      who: { x: bubble.w + between, y: midY(who) },
      bubble: { x: 0, y: midY(bubble) },
    },
    {
      side: "below",
      w,
      h: column,
      who: { x: midX(who), y: 0 },
      bubble: { x: midX(bubble), y: who.h + between },
    },
  ];
}

/**
 * The best free place for a speaker together with its bubble: both inside `view` and at least `need`
 * away from every box. The speaker would rather not go far from `prefer`. Null when the two find no
 * room on any side.
 */
export function pickPair(
  view: Box,
  who: Size,
  bubble: Size,
  between: number,
  boxes: readonly Box[],
  prefer: Spot | null,
  need: number,
  step = 12,
): Pair | null {
  const cap = need * 3;
  let best: Pair | null = null;
  let bestScore = -Infinity;
  for (const l of layouts(who, bubble, between))
    for (let y = view.t; y + l.h <= view.b; y += step)
      for (let x = view.l; x + l.w <= view.r; x += step) {
        const at = { x: x + l.who.x, y: y + l.who.y };
        const far = (prefer ? Math.hypot(at.x - prefer.x, at.y - prefer.y) : 0) * 0.15;
        // Even with all the air there is it would not be better: no need to measure.
        if (cap - far <= bestScore) continue;
        const free = clearance(x, y, l.w, l.h, boxes, cap, need);
        if (free < 0) continue;
        const score = free - far;
        if (score > bestScore) {
          bestScore = score;
          best = { who: at, bubble: { x: x + l.bubble.x, y: y + l.bubble.y }, side: l.side };
        }
      }
  return best;
}

/** Something on the page with the price of covering one square pixel of it; Infinity: never. */
export interface Cover extends Box {
  cost: number;
}

/** What it costs to lay a rectangle there. */
export function toll(x: number, y: number, size: Size, covers: readonly Cover[]): number {
  let sum = 0;
  for (const c of covers) {
    const w = Math.min(c.r, x + size.w) - Math.max(c.l, x);
    const h = Math.min(c.b, y + size.h) - Math.max(c.t, y);
    if (w > 0 && h > 0) sum += w * h * c.cost;
  }
  return sum;
}

/** How many px of way are worth one square pixel of a covered text. */
const WAY_PRICE = 5;

/**
 * Where the speaker and its bubble cover the least that matters, when no place is free. Without a
 * bubble the speaker is placed alone. `way` is what a px farther from `prefer` costs. Null when every place in `view` is forbidden or too small.
 */
export function cheapestPair(
  view: Box,
  who: Size,
  bubble: Size | null,
  between: number,
  covers: readonly Cover[],
  prefer: Spot | null,
  step = 12,
  way = WAY_PRICE,
): (Pair & { toll: number }) | null {
  const alone: Pair & Size = { ...who, side: "above", who: { x: 0, y: 0 }, bubble: { x: 0, y: 0 } };
  let best: (Pair & { toll: number }) | null = null;
  let bestScore = Infinity;
  for (const l of bubble ? layouts(who, bubble, between) : [alone])
    for (let y = view.t; y + l.h <= view.b; y += step)
      for (let x = view.l; x + l.w <= view.r; x += step) {
        const at = { x: x + l.who.x, y: y + l.who.y };
        const far = (prefer ? Math.hypot(at.x - prefer.x, at.y - prefer.y) : 0) * way;
        if (far >= bestScore) continue;
        const says = { x: x + l.bubble.x, y: y + l.bubble.y };
        const price =
          toll(at.x, at.y, who, covers) + (bubble ? toll(says.x, says.y, bubble, covers) : 0);
        const score = price + far;
        if (score < bestScore) {
          bestScore = score;
          best = { who: at, bubble: says, side: l.side, toll: price };
        }
      }
  return best;
}
