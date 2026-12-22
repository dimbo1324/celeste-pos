/** A barcode that means something: one bar for every day, the more was done, the wider it is. */

export interface Bar {
  readonly x: number;
  readonly width: number;
}

/**
 * The bars and the length of the whole code. A day without work leaves its place empty; the root
 * keeps one busy day from filling the paper.
 */
export function barcode(days: readonly number[], gap = 2.2): { bars: Bar[]; width: number } {
  const bars: Bar[] = [];
  let x = 0;
  for (const count of days) {
    if (count > 0) {
      const width = Number(Math.max(1, Math.sqrt(count) * 0.8).toFixed(2));
      bars.push({ x: Number(x.toFixed(2)), width });
      x += width;
    }
    x += gap;
  }
  return { bars, width: Number((x - gap).toFixed(2)) };
}
