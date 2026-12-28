import { describe, expect, it } from "vitest";
import { type StepsRow, stepsLine } from "../../src/lib/steps-line";

const ROW: StepsRow = {
  width: 1440,
  second: 540,
  third: 1010,
  y: 400,
  dip: 100,
  down: 86,
  up: 94,
  rtl: false,
};
/** All the points of a path, the handles of its curves too. */
const points = (d: string) =>
  [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
const xs = (d: string) => points(d).map(([x]) => x);

describe("the line under the three words", () => {
  it("comes in at the left, smiles under the second word and ends as a tick under the third", () => {
    const { line, tick } = stepsLine(ROW);
    expect(tick).toBe("");
    expect(xs(line)[0]).toBeLessThan(0);
    // It never turns back.
    expect(xs(line)).toEqual([...xs(line)].sort((a, b) => a - b));
    const [low] = points(line).filter(([, y]) => y === ROW.y + ROW.dip);
    expect(low?.[0]).toBeGreaterThan(ROW.second);
    expect(low?.[0]).toBeLessThan(ROW.third);
    expect(points(line).slice(-3)).toEqual([
      [1014.2, 400],
      [1099.3, 486],
      [1271.8, 306],
    ]);
  });

  it("goes the other way in Arabic, with the same smile under the same word", () => {
    const { line } = stepsLine({ ...ROW, rtl: true });
    expect(xs(line)[0]).toBeGreaterThan(ROW.width);
    expect(xs(line)).toEqual([...xs(line)].sort((a, b) => b - a));
    const there = points(stepsLine(ROW).line).slice(0, 7);
    const back = points(line).slice(0, 7);
    back.forEach(([x, y], i) => {
      expect(ROW.width - x).toBeCloseTo(there[i]?.[0] as number, 5);
      expect(y).toBe(there[i]?.[1]);
    });
  });

  it("never mirrors the tick: in Arabic it stands alone under the third word", () => {
    const { line, tick } = stepsLine({ ...ROW, rtl: true });
    const [start, foot, end] = points(tick);
    // Down first, then higher than it began: from the left to the right.
    expect(start?.[0]).toBeLessThan(foot?.[0] as number);
    expect(foot?.[0]).toBeLessThan(end?.[0] as number);
    expect(foot?.[1]).toBe(ROW.y + ROW.down);
    expect(end?.[1]).toBe(ROW.y - ROW.up);
    // The third word begins at its right end, and the line stops before it.
    expect(end?.[0]).toBeCloseTo(ROW.width - ROW.third, -1);
    expect(end?.[0]).toBeLessThan(xs(line).at(-1) as number);
  });
});
