import { describe, expect, it } from "vitest";
import { stringed, tent } from "../../src/lib/string";

const STEP = 1 / 600;

function made() {
  const s = stringed();
  s.size({ width: 600, level: 300, waves: 4 });
  return s;
}
const run = (s: ReturnType<typeof made>, seconds: number) => {
  for (let t = 0; t < seconds; t += STEP) s.step(STEP);
};

describe("the held line", () => {
  it("is lowest where it is held and meets its ends", () => {
    for (const at of [0.02, 0.3, 0.5, 0.98]) {
      expect(tent(at, at)).toBeCloseTo(1, 5);
      expect(tent(0, at)).toBeLessThan(0.02);
      expect(tent(1, at)).toBeLessThan(0.02);
    }
  });

  it("is a point, not a curve: half way it has gone less than half", () => {
    expect(tent(0.25, 0.5)).toBeLessThan(0.55);
    expect(tent(0.75, 0.5)).toBeCloseTo(tent(0.25, 0.5), 9);
  });
});

describe("a stretched string", () => {
  it("is flat until it is told to smile, and then lies lowest in the middle", () => {
    const s = made();
    expect([0, 150, 600].map((x) => s.line(x))).toEqual([300, 300, 300]);
    expect(s.moves).toBe(false);
    s.shape(60);
    expect(s.moves).toBe(true);
    expect(s.rest(300)).toBe(360);
    expect(s.line(300)).toBe(300);
    run(s, 3);
    expect(s.bend).toBeCloseTo(60, 1);
    expect(s.line(300)).toBeCloseTo(360, 0);
    expect(s.line(0)).toBeCloseTo(300, 1);
    expect(s.moves).toBe(false);
    s.shape(0, true);
    expect(s.line(300)).toBe(300);
  });

  it("tells how steep it is: down to the right is above zero", () => {
    const s = made();
    s.shape(60, true);
    expect(s.slope(100, 40)).toBeGreaterThan(0.1);
    expect(s.slope(500, 40)).toBeCloseTo(-s.slope(100, 40), 6);
    expect(s.slope(300, 40)).toBeCloseTo(0, 6);
  });

  it("follows the hand, and what the hand lets go is a wave", () => {
    const s = made();
    s.hold(150, 80);
    expect(s.held).toEqual({ at: 0.25, deep: 80 });
    expect(s.line(150)).toBeCloseTo(380, 0);
    run(s, 0.1);
    s.release();
    expect(s.held).toBeNull();
    expect(s.line(150)).toBeCloseTo(380, 0);
    run(s, 0.12);
    // It comes up, and on the other side of the string something moves as well.
    expect(s.line(150)).toBeLessThan(340);
    expect(Math.abs(s.speed(450))).toBeGreaterThan(20);
    run(s, 5);
    expect(Math.abs(s.line(150) - 300)).toBeLessThan(0.5);
    // Nothing is held any more: nothing happens.
    s.release();
    expect(Math.abs(s.line(150) - 300)).toBeLessThan(0.5);
  });

  it("carries a wave from the place where something ran over it", () => {
    const s = made();
    s.flick(100, 900);
    run(s, 0.02);
    expect(Math.abs(s.line(100) - 300)).toBeGreaterThan(2);
    expect(Math.abs(s.line(500) - 300)).toBeLessThan(0.5);
    let far = 0;
    for (let t = 0; t < 0.4; t += STEP) {
      s.step(STEP);
      far = Math.max(far, Math.abs(s.line(500) - 300));
    }
    expect(far).toBeGreaterThan(1);
    s.calm();
    expect(s.line(100)).toBe(300);
    expect(s.moves).toBe(false);
  });

  it("gives in under a weight, most right under it", () => {
    const s = made();
    for (let t = 0; t < 2; t += STEP) {
      s.press(200, 40, 200);
      s.step(STEP);
    }
    expect(s.line(200)).toBeGreaterThan(300.5);
    expect(s.line(200)).toBeGreaterThan(s.line(500));
    // The weight is gone, the string comes back.
    run(s, 4);
    expect(s.line(200)).toBeCloseTo(300, 0);
  });
});
