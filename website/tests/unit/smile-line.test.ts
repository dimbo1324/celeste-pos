import { describe, expect, it } from "vitest";
import { SIGN, drawnLine, mouthLine } from "../../src/lib/smile-line";

const UPPER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308];
const LOWER = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308];

/** A face in a 4:3 picture: its smile so deep, one corner higher, the head leaning. */
function face({ deep = 0.04, crooked = 0, lean = 0 } = {}) {
  const points: { x: number; y: number }[] = [];
  const put = (i: number, x: number, y: number) => {
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    // Around the middle of the picture, in heights; the landmarker gives x in widths.
    points[i] = { x: (x * cos - y * sin + 0.667) / (4 / 3), y: x * sin + y * cos + 0.5 };
  };
  put(33, -0.12, -0.12);
  put(263, 0.12, -0.12);
  UPPER.forEach((at, i) => {
    const u = (2 * i) / 10 - 1;
    const y = 0.1 + deep * (1 - u * u) + crooked * u;
    put(at, u * 0.09, y - (i % 10 ? 0.01 : 0));
    put(LOWER[i] as number, u * 0.09, y + (i % 10 ? 0.01 : 0));
  });
  return points;
}

describe("the line of a smile", () => {
  it("goes from corner to corner and is deepest in the middle", () => {
    const line = mouthLine(face(), 4 / 3) ?? [];
    expect(line).toHaveLength(11);
    expect(line[0]?.[0]).toBeCloseTo(-1);
    expect(line.at(-1)?.[0]).toBeCloseTo(1);
    const ys = line.map(([, y]) => y);
    expect(Math.max(...ys)).toBe(ys[5]);
    expect(ys[0]).toBeCloseTo(0);
  });

  it("does not care how the head leans, and stays as crooked as it was, as in a mirror", () => {
    const straight = mouthLine(face({ crooked: 0.01 }), 4 / 3) ?? [];
    const leaning = mouthLine(face({ crooked: 0.01, lean: 0.35 }), 4 / 3) ?? [];
    straight.forEach(([x, y], i) => {
      expect(leaning[i]?.[0]).toBeCloseTo(x, 5);
      expect(leaning[i]?.[1]).toBeCloseTo(y, 5);
    });
    // The right corner of the picture is the lower one: in the mirror it is on the left.
    expect(straight[0]?.[1]).toBeGreaterThan(straight.at(-1)?.[1] ?? 0);
  });

  it("is none without a face, without a mouth or with a mouth of no width", () => {
    expect(mouthLine([], 1)).toBeNull();
    const eyes: { x: number; y: number }[] = [];
    eyes[33] = { x: 0.4, y: 0.4 };
    eyes[263] = { x: 0.6, y: 0.4 };
    expect(mouthLine(eyes, 1)).toBeNull();
    for (const i of [...UPPER, ...LOWER]) eyes[i] = { x: 0.5, y: 0.6 };
    expect(mouthLine(eyes, 1)).toBeNull();
  });

  it("is drawn deeper than life, within measure, and as the sign of the site when there is none", () => {
    const deepest = (line: readonly (readonly [number, number])[]) =>
      Math.max(...line.map(([, y]) => y));
    const small = mouthLine(face({ deep: 0.012 }), 4 / 3) ?? [];
    const wide = mouthLine(face({ deep: 0.09 }), 4 / 3) ?? [];
    expect(deepest(drawnLine([small]))).toBeCloseTo(0.4);
    expect(deepest(drawnLine([wide, wide]))).toBeCloseTo(0.84);
    expect(drawnLine([])).toBe(SIGN);
    expect(drawnLine([mouthLine(face({ deep: -0.05 }), 4 / 3) ?? []])).toBe(SIGN);
  });
});
