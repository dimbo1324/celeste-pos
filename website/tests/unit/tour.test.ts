import { describe, expect, it } from "vitest";
import { CHECK, HOME, ROLL, tour, tourLength } from "../../src/lib/tour";

const LEG = ROLL + CHECK;

describe("the coin before the gates, one at a time", () => {
  it("waits at the terminal until it leaves", () => {
    expect(tour(-1, 0)).toEqual({ gate: 0, rolled: 0, checked: 0, passed: 0, arrived: false });
  });

  it("rolls up to a gate, then the gate thinks", () => {
    expect(tour(ROLL / 2, 2)).toMatchObject({ gate: 0, rolled: 0.5, checked: 0 });
    const asked = tour(LEG + ROLL + CHECK / 2, 2);
    expect(asked).toMatchObject({ gate: 1, rolled: 1, passed: 1, arrived: false });
    expect(asked.checked).toBeCloseTo(0.5);
  });

  it("gets no farther than the gate that stops it", () => {
    for (const stop of [0, 2, 3]) {
      expect(tourLength(stop)).toBeCloseTo((stop + 1) * LEG);
      expect(tour(tourLength(stop) - 0.05, stop).arrived).toBe(false);
      expect(tour(tourLength(stop) + 0.01, stop)).toMatchObject({ gate: stop, arrived: true });
      expect(tour(99, stop)).toEqual({
        gate: stop,
        rolled: 1,
        checked: 1,
        passed: stop,
        arrived: true,
      });
    }
  });

  it("passes every gate and rolls on to the bank when nothing stops it", () => {
    expect(tourLength(-1)).toBeCloseTo(4 * LEG + HOME);
    expect(tour(3 * LEG + ROLL, -1)).toMatchObject({ gate: 3, passed: 3, arrived: false });
    expect(tour(4 * LEG + HOME / 2, -1)).toMatchObject({ gate: 4, passed: 4, arrived: false });
    expect(tour(99, -1)).toEqual({ gate: 4, rolled: 1, checked: 0, passed: 4, arrived: true });
  });

  it("never goes back", () => {
    let before = -1;
    for (let t = 0; t < 6; t += 0.02) {
      const { gate, rolled } = tour(t, -1);
      expect(gate + rolled).toBeGreaterThanOrEqual(before);
      before = gate + rolled;
    }
  });
});
