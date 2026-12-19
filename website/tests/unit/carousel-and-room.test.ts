import { describe, expect, it } from "vitest";
import { SLACK, nextStop } from "../../src/lib/carousel";
import { clearance, gap, pickSpot } from "../../src/lib/room";

describe("a row that goes round", () => {
  const stops = [0, 300, 700, 1000];
  const max = 1000;

  it("goes to the next picture and the one before", () => {
    expect(nextStop(stops, 0, max, 1)).toBe(300);
    expect(nextStop(stops, 300, max, 1)).toBe(700);
    expect(nextStop(stops, 700, max, -1)).toBe(300);
  });

  it("goes from the last picture to the first and back", () => {
    expect(nextStop(stops, max, max, 1)).toBe(0);
    expect(nextStop(stops, max - SLACK, max, 1)).toBe(0);
    expect(nextStop(stops, 0, max, -1)).toBe(max);
    expect(nextStop(stops, SLACK, max, -1)).toBe(max);
  });

  it("stops at the ends of the row when no picture is left that way", () => {
    expect(nextStop([0, 300], 500, max, 1)).toBe(max);
    expect(nextStop([400, 700], 300, max, -1)).toBe(0);
  });
});

describe("free room", () => {
  const box = { l: 100, t: 100, r: 200, b: 200 };

  it("measures the gap beside, above and at a corner", () => {
    expect(gap(box, 220, 120, 10, 10)).toBe(20);
    expect(gap(box, 120, 60, 10, 10)).toBe(30);
    expect(gap(box, 203, 204, 10, 10)).toBe(5);
    expect(gap(box, 150, 150, 10, 10)).toBe(0);
  });

  it("caps the room and refuses a place too close", () => {
    expect(clearance(500, 500, 10, 10, [box], 50, 5)).toBe(50);
    expect(clearance(220, 120, 10, 10, [box], 50, 5)).toBe(20);
    expect(clearance(203, 120, 10, 10, [box], 50, 5)).toBe(-1);
    expect(clearance(0, 0, 10, 10, [], 50, 5)).toBe(50);
  });
});

describe("a free place for the gallery buttons", () => {
  const view = { l: 0, t: 0, r: 400, b: 300 };
  const title = { l: 0, t: 0, r: 200, b: 60 };
  const photos = { l: 0, t: 120, r: 400, b: 300 };

  it("takes free room near the place it prefers", () => {
    const spot = pickSpot(view, 100, 40, [title, photos], { x: 0, y: 260 }, 16, 10);
    expect(spot).not.toBeNull();
    const s = spot as { x: number; y: number };
    // Clear of the title and of the photos by the room it needs.
    expect(clearance(s.x, s.y, 100, 40, [title, photos], 48, 16)).toBeGreaterThanOrEqual(16);
    expect(s.y + 40).toBeLessThanOrEqual(120 - 16);
  });

  it("stays where it is while that place is free and in view", () => {
    const current = { x: 280, y: 10 };
    expect(pickSpot(view, 100, 40, [title], { x: 0, y: 0 }, 16, 10, current)).toBe(current);
    const covered = { x: 0, y: 140 };
    expect(pickSpot(view, 100, 40, [photos], { x: 0, y: 0 }, 16, 10, covered)).not.toBe(covered);
    const outside = { x: 380, y: 10 };
    expect(pickSpot(view, 100, 40, [], { x: 0, y: 0 }, 16, 10, outside)).not.toBe(outside);
  });

  it("says so when there is no free place at all", () => {
    expect(
      pickSpot(view, 100, 40, [{ l: 0, t: 0, r: 400, b: 300 }], { x: 0, y: 0 }, 16),
    ).toBeNull();
  });
});
