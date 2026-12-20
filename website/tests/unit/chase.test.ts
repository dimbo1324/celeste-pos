import { describe, expect, it } from "vitest";
import { type Beside, besidePointer } from "../../src/lib/chase";
import type { Side, Size, Spot } from "../../src/lib/room";

const view = { l: 10, t: 10, r: 1430, b: 890 };
const who: Size = { w: 170, h: 135 };
const bubble: Size = { w: 250, h: 130 };
const between = 14;
const reach = 30;

const stand = (pointer: Spot, from: Spot, was: Side | null = null, window = view) =>
  besidePointer(window, who, bubble, between, pointer, reach, from, was);
const inside = (c: Spot, size: Size, window = view) =>
  c.x - size.w / 2 >= window.l - 0.5 &&
  c.x + size.w / 2 <= window.r + 0.5 &&
  c.y - size.h / 2 >= window.t - 0.5 &&
  c.y + size.h / 2 <= window.b + 0.5;
const covers = (c: Spot, size: Size, p: Spot) =>
  Math.abs(c.x - p.x) < size.w / 2 && Math.abs(c.y - p.y) < size.h / 2;
const apart = (a: Beside) =>
  Math.abs(a.who.x - a.bubble.x) >= (who.w + bubble.w) / 2 - 0.5 ||
  Math.abs(a.who.y - a.bubble.y) >= (who.h + bubble.h) / 2 - 0.5;

describe("beside a pointer that leaves", () => {
  it("stops between the pointer and the place it ran from", () => {
    const at = stand({ x: 300, y: 450 }, { x: 900, y: 450 });
    expect(at.who.x).toBeGreaterThan(300 + who.w / 2);
    expect(at.who.x).toBeLessThan(300 + who.w / 2 + reach * 2);
    expect(at.side).toBe("above");
  });

  it("is whole in the window, off the pointer and off its own bubble, wherever the pointer goes", () => {
    let from: Spot = { x: 700, y: 400 };
    let side: Side | null = null;
    for (const x of [0, 40, 260, 700, 1200, 1400, 1440])
      for (const y of [0, 36, 300, 620, 860, 900]) {
        const pointer = { x, y };
        const at = stand(pointer, from, side);
        const where = `${x},${y}`;
        expect(inside(at.who, who), where).toBe(true);
        expect(inside(at.bubble, bubble), where).toBe(true);
        expect(covers(at.who, who, pointer), where).toBe(false);
        expect(covers(at.bubble, bubble, pointer), where).toBe(false);
        expect(apart(at), where).toBe(true);
        // Close by, too: never farther than it takes to get round a corner.
        expect(Math.hypot(at.who.x - x, at.who.y - y), where).toBeLessThan(190);
        from = at.who;
        side = at.side;
      }
  });

  it("keeps its bubble on the side it is on while there is room", () => {
    const pointer = { x: 300, y: 450 };
    const from = { x: 450, y: 450 };
    expect(stand(pointer, from, "right").side).toBe("right");
    expect(stand(pointer, from, "above").side).toBe("above");
    // Near the top there is no room over its head any more.
    expect(stand({ x: 700, y: 20 }, { x: 830, y: 80 }, "above").side).not.toBe("above");
  });

  it("does what it can in a window too small for the two of them", () => {
    const tiny = { l: 0, t: 0, r: 150, b: 120 };
    const at = stand({ x: 20, y: 20 }, { x: 60, y: 60 }, null, tiny);
    expect(at.who).toEqual({ x: 75, y: 60 });
    expect(Number.isFinite(at.bubble.x + at.bubble.y)).toBe(true);
  });
});
