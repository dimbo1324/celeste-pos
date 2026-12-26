import { describe, expect, it } from "vitest";
import {
  type Pose,
  type Vec,
  type View,
  between,
  carried,
  spot,
  turned,
} from "../../src/lib/stage";

const close = (a: Vec, b: Vec) => a.forEach((n, i) => expect(n).toBeCloseTo(b[i] as number, 6));
const VIEW: View = { far: 1000, eye: [0, 0], k: 1, middle: [500, 400] };
const FACING: Pose = { at: [0, 0, 0], turn: [0, 0, 0], size: 1 };

describe("a turned editor", () => {
  it("turns as CSS does: Z first, then Y, then X", () => {
    close(turned([1, 0, 0], [0, 0, 90]), [0, 1, 0]);
    close(turned([1, 0, 0], [0, 90, 0]), [0, 0, -1]);
    close(turned([0, 1, 0], [90, 0, 0]), [0, 0, 1]);
    // Around Z it goes down, and only then X carries it to the front.
    close(turned([1, 0, 0], [90, 0, 90]), [0, 0, 1]);
  });

  it("keeps its size however it is turned", () => {
    for (const turn of [
      [25, -24, 7],
      [-22, 21, 6],
    ] as Vec[])
      expect(Math.hypot(...turned([3, -4, 12], turn))).toBeCloseTo(13, 6);
  });
});

describe("a point on the screen", () => {
  it("is where the editor is, from the middle of the screen", () => {
    close(spot(FACING, VIEW, [100, -50, 0]), [600, 350, 1]);
    close(spot({ ...FACING, at: [30, 0, 0] }, { ...VIEW, k: 2 }, [10, 0, 0]), [580, 400, 2]);
    close(spot({ ...FACING, size: 0.5 }, VIEW, [100, 0, 0]), [550, 400, 0.5]);
  });

  it("goes away from the eye as it comes nearer, and stays there right in front of it", () => {
    const near = spot({ ...FACING, at: [100, 0, 500] }, VIEW, [0, 0, 0]);
    close(near, [700, 400, 2]);
    const eye: View = { ...VIEW, eye: [100, 0] };
    close(spot({ ...FACING, at: [100, 0, 500] }, eye, [0, 0, 0]), [600, 400, 2]);
  });

  it("is never behind the camera", () => {
    const [x, y, size] = spot({ ...FACING, at: [10, 0, 4000] }, VIEW, [0, 0, 0]);
    for (const n of [x, y, size]) expect(Number.isFinite(n)).toBe(true);
    expect(size).toBeCloseTo(25, 6);
  });
});

describe("a pose", () => {
  const other: Pose = { at: [100, 40, -200], turn: [20, 10, -30], size: 3 };

  it("has others between it and the next", () => {
    expect(between(FACING, other, 0)).toEqual(FACING);
    expect(between(FACING, other, 1)).toEqual(other);
    expect(between(FACING, other, 0.5)).toEqual({
      at: [50, 20, -100],
      turn: [10, 5, -15],
      size: 2,
    });
  });

  it("can be found for a point that has to stand somewhere", () => {
    const local: Vec = [160, 90, 120];
    const pose = carried(local, [7, -5, 300], [25, 24, -7], 0.66);
    const [x, y, z] = turned(local.map((n) => n * 0.66) as unknown as Vec, pose.turn);
    close([x + pose.at[0], y + pose.at[1], z + pose.at[2]], [7, -5, 300]);
  });
});
