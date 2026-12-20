import { describe, expect, it } from "vitest";
import { type Cover, cheapestPair, pickPair, toll } from "../../src/lib/room";

const view = { l: 0, t: 0, r: 600, b: 400 };
const who = { w: 100, h: 80 };
const bubble = { w: 200, h: 60 };
const wall = (l: number, t: number, r: number, b: number, cost = 1): Cover => ({
  l,
  t,
  r,
  b,
  cost,
});

describe("a speaker with its bubble", () => {
  it("finds room for both, the bubble above when nothing speaks against it", () => {
    const pair = pickPair(view, who, bubble, 10, [], null, 12);
    expect(pair?.side).toBe("above");
    expect((pair?.bubble.y ?? 0) + bubble.h + 10).toBe(pair?.who.y);
  });

  it("stands side by side where the room is low", () => {
    const low = { l: 0, t: 0, r: 600, b: 90 };
    expect(pickPair(low, who, bubble, 10, [], null, 12)?.side).toBe("right");
    // The words on the right leave no room there for the bubble but on its left.
    const right = pickPair(low, who, bubble, 10, [], { x: 500, y: 0 }, 12);
    expect(right?.side).toBe("left");
  });

  it("stays near the place it would rather have", () => {
    const pair = pickPair(view, who, bubble, 10, [], { x: 480, y: 300 }, 12);
    expect(pair?.who.x).toBeGreaterThan(380);
    expect(pair?.who.y).toBeGreaterThan(240);
  });

  it("keeps away from everything, or says that there is no room", () => {
    const words = [wall(0, 0, 600, 190)];
    const pair = pickPair(view, who, bubble, 10, words, null, 12);
    expect(Math.min(pair?.who.y ?? 0, pair?.bubble.y ?? 0)).toBeGreaterThanOrEqual(202);
    expect(pickPair(view, who, bubble, 10, [wall(0, 180, 600, 220)], null, 120)).toBeNull();
  });
});

describe("a place on the page when nothing is free", () => {
  it("counts what is covered by its price", () => {
    expect(toll(0, 0, { w: 10, h: 10 }, [wall(5, 5, 20, 20, 2)])).toBe(50);
    expect(toll(0, 0, { w: 10, h: 10 }, [wall(10, 0, 20, 20, 2)])).toBe(0);
    expect(toll(0, 0, { w: 10, h: 10 }, [wall(0, 10, 20, 20, Infinity)])).toBe(0);
    expect(toll(0, 0, { w: 10, h: 10 }, [wall(9, 9, 20, 20, Infinity)])).toBe(Infinity);
  });

  it("covers the cheap rather than the dear", () => {
    const page = [wall(0, 0, 300, 400, 3), wall(300, 0, 600, 400, 0.4)];
    const pair = cheapestPair(view, who, bubble, 10, page, null);
    expect(Math.min(pair?.who.x ?? 0, pair?.bubble.x ?? 0)).toBeGreaterThanOrEqual(300);
    expect(pair?.toll).toBeGreaterThan(0);
  });

  it("never touches what is forbidden", () => {
    const page = [wall(0, 0, 600, 400), wall(0, 0, 600, 200, Infinity)];
    const pair = cheapestPair(view, who, bubble, 10, page, { x: 0, y: 0 });
    expect(Math.min(pair?.who.y ?? 0, pair?.bubble.y ?? 0)).toBeGreaterThanOrEqual(200);
    expect(cheapestPair(view, who, bubble, 10, [wall(0, 0, 600, 400, Infinity)], null)).toBeNull();
  });

  it("stands where it would rather be when nothing is in the way", () => {
    const pair = cheapestPair(view, who, bubble, 10, [], { x: 300, y: 200 });
    expect(pair?.toll).toBe(0);
    expect(Math.hypot((pair?.who.x ?? 0) - 300, (pair?.who.y ?? 0) - 200)).toBeLessThan(13);
  });

  it("does not go far for a little less cover", () => {
    const page = [wall(0, 0, 300, 400, 1), wall(300, 0, 600, 400, 0.99)];
    const near = cheapestPair(view, who, bubble, 10, page, { x: 12, y: 300 });
    expect(near?.who.x).toBeLessThan(200);
  });

  it("places a speaker alone when it has nothing to say", () => {
    const tight = { l: 0, t: 0, r: 110, b: 90 };
    const alone = cheapestPair(tight, who, null, 0, [wall(0, 0, 110, 90)], null);
    expect(alone?.who).toEqual({ x: 0, y: 0 });
    expect(cheapestPair(tight, who, bubble, 10, [], null)).toBeNull();
  });
});
