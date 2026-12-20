import { describe, expect, it } from "vitest";
import { REACH, type Voice, hand, ink, scrap } from "../../src/lib/bubble";
import type { Side } from "../../src/lib/room";

const SIDES: readonly Side[] = ["above", "below", "left", "right"];
const VOICES: readonly Voice[] = ["speech", "thought", "shout"];

/** Every point an absolute path goes through or is pulled by. */
function points(path: string): [number, number][] {
  const out: [number, number][] = [];
  for (const [, letter = "", rest = ""] of path.matchAll(/([MLCQA])([^MLCQAZ]*)/g)) {
    const n = (rest.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    // An arc names its radii and flags first: only its end is a point.
    const from = letter === "A" ? 5 : 0;
    for (let i = from; i + 1 < n.length; i += 2) out.push([n[i] as number, n[i + 1] as number]);
  }
  return out;
}

describe("a hand", () => {
  it("draws the same with the same seed and something else with another", () => {
    const take = (seed: number) => Array.from({ length: 5 }, hand(seed));
    expect(take(7)).toEqual(take(7));
    expect(take(7)).not.toEqual(take(8));
    for (const n of take(7)) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });
});

describe("the ink of a bubble", () => {
  const [w, h, tail] = [200, 70, 26];

  for (const voice of VOICES)
    for (const side of SIDES)
      it(`points a ${voice} at the speaker, the bubble ${side}`, () => {
        const { outline, apart } = ink(voice, w, h, side, tail, 5);
        expect(outline).toMatch(/^M.*Z$/);
        expect(outline + apart).not.toMatch(/NaN|Infinity/);
        const all = points(`${outline} ${apart}`);
        const far = {
          above: Math.max(...all.map(([, y]) => y)) - h,
          below: -Math.min(...all.map(([, y]) => y)),
          left: Math.max(...all.map(([x]) => x)) - w,
          right: -Math.min(...all.map(([x]) => x)),
        };
        // The tail goes out on its side by its full length; a thought ends in a little cloud there.
        expect(far[side]).toBeGreaterThanOrEqual(tail - 3.5);
        expect(far[side]).toBeLessThanOrEqual(tail + 3.5);
      });

  it("moves its tail along the side to a speaker at one end of it", () => {
    for (const voice of VOICES)
      for (const along of [-60, 60]) {
        const tip = (side: Side, axis: 0 | 1) => {
          const { outline, apart } = ink(voice, w, h, side, tail, 5, side === "above" ? along : 18);
          const all = points(`${outline} ${apart}`);
          const far = side === "above" ? 1 : 0;
          return all.reduce((a, b) => (b[far] > a[far] ? b : a))[axis];
        };
        expect(Math.abs(tip("above", 0) - (w / 2 + along))).toBeLessThan(10);
        expect(Math.abs(tip("left", 1) - (h / 2 + 18))).toBeLessThan(10);
        expect(ink(voice, w, h, "above", tail, 5, along).outline).not.toMatch(/NaN/);
      }
  });

  it("stays within its reach on the other sides", () => {
    for (const voice of VOICES)
      for (const [x, y] of points(ink(voice, w, h, "above", tail, 11).outline)) {
        expect(x).toBeGreaterThanOrEqual(-REACH[voice] - 1);
        expect(x).toBeLessThanOrEqual(w + REACH[voice] + 1);
        expect(y).toBeGreaterThanOrEqual(-REACH[voice] - 1);
      }
  });

  it("is drawn by a hand: another seed, another line", () => {
    for (const voice of VOICES)
      expect(ink(voice, w, h, "left", tail, 1).outline).not.toBe(
        ink(voice, w, h, "left", tail, 2).outline,
      );
  });

  it("has sparks beside a word, small clouds beside a thought and nothing beside a shout", () => {
    expect(ink("speech", w, h, "above", tail, 1).apart.match(/M/g)).toHaveLength(3);
    expect(ink("thought", w, h, "above", tail, 1).apart.match(/M/g)).toHaveLength(2);
    expect(ink("shout", w, h, "above", tail, 1).apart).toBe("");
  });
});

describe("a torn scrap", () => {
  const [w, h] = [120, 95];

  it("is never the same twice, but always made of as many curves", () => {
    const all = [1, 2, 3, 4, 5, 6].map((seed) => scrap(w, h, hand(seed)));
    expect(new Set(all).size).toBe(6);
    for (const one of all) expect(one.match(/C/g)).toHaveLength(17);
  });

  it("covers the middle of its box and does not spread over the page", () => {
    for (let seed = 1; seed < 40; seed++) {
      const all = points(scrap(w, h, hand(seed)));
      const xs = all.map(([x]) => x);
      const ys = all.map(([, y]) => y);
      expect(Math.min(...xs)).toBeLessThanOrEqual(0);
      expect(Math.max(...xs)).toBeGreaterThanOrEqual(w);
      expect(Math.min(...ys)).toBeLessThanOrEqual(0);
      expect(Math.max(...ys)).toBeGreaterThanOrEqual(h);
      expect(Math.min(...xs, ...ys)).toBeGreaterThan(-36);
      expect(Math.max(...xs)).toBeLessThan(w + 36);
      expect(Math.max(...ys)).toBeLessThan(h + 36);
    }
  });
});
