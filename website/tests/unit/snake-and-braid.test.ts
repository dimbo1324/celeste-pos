import { describe, expect, it } from "vitest";
import { SNAKES } from "../../src/data/snakes";
import { type BraidShape, CABLES, along, braid, layerOf } from "../../src/lib/braid";
import { type Point, guide, snake, trail } from "../../src/lib/snake";

const numbers = (path: string) => (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

describe("the way of a snake", () => {
  const way: Point[] = [
    [0, 0],
    [100, 0],
    [200, 60],
    [300, 60],
  ];

  it("goes through its points and is as long as they are apart, or longer", () => {
    const line = guide(way);
    expect(line.length).toBeGreaterThan(300);
    expect(line.length).toBeLessThan(360);
    const [first, last] = [line.at(0), line.at(line.length)];
    expect([first.x, first.y]).toEqual([0, 0]);
    expect(last.x).toBeCloseTo(300, 5);
    expect(last.y).toBeCloseTo(60, 5);
  });

  it("goes straight on before its start and past its end", () => {
    const line = guide(way);
    const before = line.at(-50);
    expect(before.x).toBeCloseTo(-50 * Math.cos(before.angle), 3);
    const after = line.at(line.length + 50);
    expect(Math.hypot(after.x - 300, after.y - 60)).toBeCloseTo(50, 3);
  });

  it("stands two equal points: no step of nothing by nothing", () => {
    const line = guide([
      [10, 10],
      [10, 10],
    ]);
    expect(line.length).toBe(0);
    expect(line.at(0)).toEqual({ x: 10, y: 10, angle: 0 });
  });
});

describe("a snake", () => {
  const line = guide([
    [0, 0],
    [2000, 0],
  ]);
  const shape = { length: 600, width: 40, wave: 12 };

  it("has its head where it is told, looking along its way", () => {
    const { x, y, angle, body, back } = snake(line, 900, 0, shape);
    expect(x).toBeCloseTo(900, 3);
    expect(y).toBeCloseTo(0, 3);
    expect(Math.abs(angle)).toBeLessThan(25);
    expect(body).toMatch(/^M.*Z$/);
    expect(back).toMatch(/^M/);
    expect(body + back).not.toMatch(/NaN|Infinity/);
  });

  it("is as long and as wide as it should be", () => {
    const n = numbers(snake(line, 900, 0, { ...shape, wave: 0 }).body);
    const xs = n.filter((_, i) => i % 2 === 0);
    const ys = n.filter((_, i) => i % 2 === 1);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(600, 0);
    const wide = Math.max(...ys) - Math.min(...ys);
    expect(wide).toBeGreaterThan(36);
    expect(wide).toBeLessThanOrEqual(40);
  });

  it("follows its own head: every part goes where the head has been", () => {
    const step = 40;
    const at = (head: number) => numbers(snake(line, head, trail(head, shape), shape).back);
    const [now, later] = [at(900), at(900 + step)];
    // The wave stands still on the ground while the snake moves over it.
    const y = (path: number[], x: number) => {
      let best = [Infinity, 0];
      for (let i = 0; i + 1 < path.length; i += 2) {
        const far = Math.abs((path[i] as number) - x);
        if (far < (best[0] as number)) best = [far, path[i + 1] as number];
      }
      return best[1] as number;
    };
    for (const x of [560, 640, 700]) expect(Math.abs(y(now, x) - y(later, x))).toBeLessThan(4);
  });

  it("begins and ends its ways on the 404 page outside the picture", () => {
    expect(SNAKES).toHaveLength(2);
    for (const { way, shape, start, over } of SNAKES) {
      const line = guide(way);
      const [first, last] = [line.at(0), line.at(line.length)];
      for (const { x } of [first, last])
        expect(x < -shape.length || x > 960 + shape.length).toBe(true);
      expect(over.length).toBeGreaterThan(0);
      // In the picture that does not move the head is inside, or looks in from the edge.
      const { x, y } = snake(line, start, trail(start, shape), shape);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(960 + shape.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(600);
    }
  });
});

describe("the rope of the languages", () => {
  const shape: BraidShape = { width: 400, deep: 100, radius: 8, gap: 24, turns: 3 };
  const flat = { twist: 0, turn: 0 };
  const rope = { twist: 1, turn: 0 };
  const ALL = [0, 1, 2, 3];

  it("is four cables side by side at first", () => {
    for (const s of [0, 0.3, 1]) {
      const at = ALL.map((i) => along(i, s, shape, flat));
      expect(at.map(({ y }) => Math.round(y))).toEqual([-36, -12, 12, 36]);
      for (const { x } of at) expect(x).toBeCloseTo(-200 + 400 * s, 6);
    }
  });

  it("then lies close together, none of them inside another, and smiles", () => {
    for (let s = 0.2; s <= 0.8; s += 0.04) {
      const at = ALL.map((i) => along(i, s, shape, rope));
      // Neighbours in the rope touch: two radii, seen from the front and from the side.
      for (const i of ALL) {
        const [a, b] = [at[i], at[(i + 1) % CABLES]] as [(typeof at)[0], (typeof at)[0]];
        const across = Math.hypot(a.x - b.x, a.y - b.y);
        const deep = (a.z - b.z) * Math.SQRT2 * shape.radius;
        expect(Math.hypot(across, deep)).toBeCloseTo(2 * shape.radius, 6);
      }
    }
    const middle = (s: number) =>
      ALL.reduce((sum, i) => sum + along(i, s, shape, rope).y, 0) / CABLES;
    expect(middle(0.5)).toBeCloseTo(50, 6);
    expect(middle(0)).toBeCloseTo(-50, 6);
    expect(middle(0.25)).toBeCloseTo(middle(0.75), 6);
  });

  it("goes with a wave that runs along it", () => {
    const still = along(1, 0.4, shape, rope);
    const moved = along(1, 0.4, shape, { ...rope, wave: (s) => 100 * s });
    expect(moved.y - still.y).toBeCloseTo(40, 6);
  });

  it("knows how deep a cable lies: one of four at every place", () => {
    expect([-1, -0.5, 0.5, 1].map(layerOf)).toEqual([0, 1, 2, 3]);
    for (let s = 0; s <= 1; s += 0.0137)
      for (const twist of [0, 0.4, 1]) {
        const layers = ALL.map((i) => layerOf(along(i, s, shape, { twist, turn: 0.3 }).z));
        expect([...layers].sort()).toEqual([0, 1, 2, 3]);
      }
  });

  it("draws every cable from end to end, cut only where it goes under another", () => {
    for (const state of [flat, rope]) {
      const layers = braid(shape, state);
      expect(layers).toHaveLength(CABLES);
      expect(layers.flat().join()).not.toMatch(/NaN|Infinity/);
      for (const i of ALL) {
        const xs = layers.flatMap((paths) => numbers(paths[i] ?? "").filter((_, n) => n % 2 === 0));
        expect(Math.min(...xs)).toBeLessThan(-170);
        expect(Math.max(...xs)).toBeGreaterThan(170);
      }
    }
    // Every one of them goes through every depth.
    for (const paths of braid(shape, rope)) for (const d of paths) expect(d).toMatch(/^M/);
  });
});
