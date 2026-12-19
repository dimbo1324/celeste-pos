/** A row of pictures that goes round: where a press of a button takes it. */

/** How close to a stop, in px, counts as being at it. */
export const SLACK = 4;

/**
 * The scroll position a press leads to. `stops` are where each picture starts (clamped to the
 * row), `now` where the row is, `max` how far it can go, `way` the button: 1 next, -1 previous.
 * Past the last picture comes the first, before the first the last.
 */
export function nextStop(
  stops: readonly number[],
  now: number,
  max: number,
  way: 1 | -1,
  slack = SLACK,
): number {
  if (way > 0) return now >= max - slack ? 0 : (stops.find((x) => x > now + slack) ?? max);
  return now <= slack ? max : (stops.findLast((x) => x < now - slack) ?? 0);
}
