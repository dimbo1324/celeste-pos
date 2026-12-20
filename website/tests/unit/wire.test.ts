import { describe, expect, it } from "vitest";
import { nearest, wire } from "../../src/lib/wire";

const [w, h] = [300, 100];
const points = (d: string) =>
  [...d.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
const ys = (m: number) => points(wire(m, w, h)).map(([, y]) => y);

describe("one wire for three words", () => {
  it("is flat for a look", () => {
    expect(new Set(ys(0)).size).toBe(1);
    const all = points(wire(0, w, h));
    expect(all[0]?.[0]).toBe(0);
    expect(all.at(-1)?.[0]).toBe(w);
  });

  it("smiles for a smile: deepest in the middle, the same on both sides", () => {
    const all = ys(1);
    expect(Math.max(...all)).toBe(all[30]);
    expect(all[0]).toBeCloseTo(all.at(-1) ?? 0);
    expect((all[30] ?? 0) - (all[0] ?? 0)).toBeGreaterThan(40);
  });

  it("ends as a tick: along, down, and up above where it began", () => {
    const all = points(wire(2, w, h));
    const low = all.reduce((a, b) => (b[1] > a[1] ? b : a));
    const last = all.at(-1) ?? [0, 0];
    expect(low[0]).toBeGreaterThan(w * 0.55);
    expect(low[0]).toBeLessThan(w * 0.7);
    expect(last[1]).toBeLessThan(all[0]?.[1] ?? 0);
  });

  it("bends in between without a jump, and a little beyond its ends", () => {
    let before = ys(-0.1);
    for (let m = -0.08; m <= 2.1; m += 0.02) {
      const now = ys(m);
      expect(now.every((y, i) => Math.abs(y - (before[i] ?? y)) < 4)).toBe(true);
      before = now;
    }
    expect(wire(1.5, w, h)).not.toMatch(/NaN/);
  });

  it("knows which word it stands for", () => {
    expect([-0.2, 0.4, 0.6, 1.4, 1.6, 2.3].map(nearest)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
