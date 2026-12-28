/**
 * The line under "Look. Smile. Paid." on a wide screen: flat under the first word, a smile under the
 * second, a tick under the third. It runs the way the words do: in Arabic it comes in at the right
 * edge of the screen and goes to the left. A tick is the same sign in every script and is never
 * mirrored, so there the line ends before it and the tick stands on its own.
 */

export interface StepsRow {
  /** The width of the section, px. */
  width: number;
  /** Where the second and the third word begin, px from the edge the reading starts at. */
  second: number;
  third: number;
  /** How high the line lies, how deep the smile goes, how far the tick goes down and up from the line. */
  y: number;
  dip: number;
  down: number;
  up: number;
  rtl: boolean;
}

/** The corners of the tick, in columns from the start of the third word. */
const TICK = { from: 0.009, foot: 0.19, to: 0.557 };
/** Where the line stops when it does not run into the tick: so far before the third word. */
const SHORT = 0.05;

/** The line, and the tick when it is a line of its own. */
export function stepsLine(row: StepsRow): { line: string; tick: string } {
  const { width, second, third, y, dip, down, up, rtl } = row;
  const column = third - second;
  const from = second - 0.213 * column;
  /** A place on the way of the reading, as x on the screen. */
  const x = (way: number) => (rtl ? width - way : way).toFixed(1);
  const f = (n: number) => n.toFixed(1);
  const smile =
    `M${x(-12)} ${f(y)} L${x(from)} ${f(y)} ` +
    `C${x(from + 0.17 * column)} ${f(y)} ${x(from + 0.223 * column)} ${f(y + dip)} ${x(from + 0.521 * column)} ${f(y + dip)} ` +
    `S${x(from + 0.872 * column)} ${f(y)} ${x(from + 1.043 * column)} ${f(y)}`;
  if (!rtl) {
    const at = (k: number) => f(third + k * column);
    return {
      line: `${smile} L${at(TICK.from)} ${f(y)} L${at(TICK.foot)} ${f(y + down)} L${at(TICK.to)} ${f(y - up)}`,
      tick: "",
    };
  }
  // Under the third word all the same, and as wide: only its foot is on the other side.
  const at = (k: number) => f(width - third - (TICK.from + TICK.to - k) * column);
  return {
    line: `${smile} L${x(third - SHORT * column)} ${f(y)}`,
    tick: `M${at(TICK.from)} ${f(y)} L${at(TICK.foot)} ${f(y + down)} L${at(TICK.to)} ${f(y - up)}`,
  };
}
