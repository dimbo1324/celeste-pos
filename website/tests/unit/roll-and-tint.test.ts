import { describe, expect, it } from "vitest";
import { type Ball, STICK, roll, slopeOf } from "../../src/lib/roll";
import { ends, tint } from "../../src/lib/tint";

const EDGES = [40, 320] as const;
/** Rolls for `seconds` on a line whose slope depends on the place. */
const run = (from: Ball, slope: (x: number) => number, seconds: number, stick?: number) => {
  let ball = from;
  for (let t = 0; t < seconds; t += 0.016) ball = roll(ball, slope(ball.x), 0.016, EDGES, stick);
  return ball;
};

describe("a coin on a tilted line", () => {
  const rest: Ball = { x: 200, v: 0 };

  it("stays where it is in a hand that is almost level", () => {
    expect(run(rest, () => slopeOf(3), 2)).toEqual(rest);
    expect(slopeOf(3)).toBeLessThan(STICK);
  });

  it("rolls to the lower side and comes to rest at the edge", () => {
    expect(run(rest, () => slopeOf(20), 4)).toEqual({ x: 320, v: 0 });
    expect(run(rest, () => slopeOf(-20), 4)).toEqual({ x: 40, v: 0 });
  });

  it("comes back a little from the edge when it arrives fast", () => {
    const hit = roll({ x: 319, v: 600 }, 0.4, 0.016, EDGES);
    expect(hit.x).toBe(320);
    expect(hit.v).toBeLessThan(-100);
  });

  it("finds the lowest point of a smile again", () => {
    const smile = (x: number) => (180 - x) * 0.004;
    expect(Math.abs(run({ x: 300, v: 0 }, smile, 12, 0.015).x - 180)).toBeLessThan(6);
  });

  it("takes no tilt for steeper than fifty degrees", () => {
    expect(slopeOf(89)).toBe(slopeOf(50));
    expect(slopeOf(0)).toBe(0);
  });
});

describe("the colour of the browser's bar", () => {
  it("is the background of the part, or the two ends of its gradient", () => {
    expect(ends("none", "rgb(255, 255, 255)")).toEqual([
      [255, 255, 255],
      [255, 255, 255],
    ]);
    const sky = "linear-gradient(rgb(0, 0, 0) 0%, rgb(9, 9, 9) 52%, rgb(120, 240, 12) 100%)";
    expect(ends(sky, "rgba(0, 0, 0, 0)")).toEqual([
      [0, 0, 0],
      [120, 240, 12],
    ]);
  });

  it("is unknown for a part that lets the page through", () => {
    expect(ends("none", "rgba(0, 0, 0, 0)")).toBeNull();
    expect(ends("none", "color(srgb 0.04 0.06 0.2 / 0.6)")).toBeNull();
    expect(ends("none", "rgb(none 0 0)")).toBeNull();
  });

  it("goes from one end to the other in steps", () => {
    const pair = [
      [0, 0, 0],
      [120, 240, 12],
    ] as const;
    expect(tint(pair, -1)).toBe("#000000");
    expect(tint(pair, 2)).toBe("#78f00c");
    expect(tint(pair, 0.5)).toBe("#3c7806");
    expect(tint(pair, 0.51)).toBe(tint(pair, 0.5));
  });
});
