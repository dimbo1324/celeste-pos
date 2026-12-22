import { describe, expect, it } from "vitest";
import { SNAKES } from "../../src/data/snakes";
import { ring } from "../../src/lib/ring";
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

describe("the ring of the languages", () => {
  const shape = { radius: 100, width: 400, gap: 6 };
  const shares = [60, 25, 10, 5];
  /** Start, radius, flags and end of one part. */
  const part = (path: string) => {
    const [x1, y1, r, , , large, sweep, x2, y2] = numbers(path) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    return { x1, y1, r, large, sweep, x2, y2 };
  };

  it("draws one part for every language", () => {
    for (const bend of [0, 0.5, 1]) {
      const paths = ring(shares, bend, shape);
      expect(paths).toHaveLength(4);
      for (const path of paths) expect(path).toMatch(/^M\S+ \S+A\S+ \S+ 0 [01] 0 \S+ \S+$/);
      expect(paths.join()).not.toMatch(/NaN|Infinity/);
    }
  });

  it("is flat at first, no longer than its place", () => {
    const paths = ring(shares, 0, shape).map(part);
    const [first, last] = [paths[0], paths.at(-1)];
    expect((last?.x2 ?? 0) - (first?.x1 ?? 0)).toBeCloseTo(400 - 6, 0);
    for (const { y1, y2 } of paths) {
      expect(Math.abs(y1)).toBeLessThan(1);
      expect(Math.abs(y2)).toBeLessThan(1);
    }
    // A wide place does not stretch it past the ring it has to become.
    const wide = ring(shares, 0, { ...shape, width: 9000 }).map(part);
    expect((wide.at(-1)?.x2 ?? 0) - (wide[0]?.x1 ?? 0)).toBeLessThan(2 * Math.PI * 100);
  });

  it("smiles half way: its ends are higher than its middle", () => {
    const paths = ring([1, 1], 0.5, shape).map(part);
    const [left, right] = paths;
    expect(left?.y1 ?? 0).toBeLessThan((left?.y2 ?? 0) - 40);
    expect(right?.y2 ?? 0).toBeCloseTo(left?.y1 ?? 1, 1);
  });

  it("closes at the top, every part as long as its share", () => {
    const paths = ring(shares, 1, shape).map(part);
    for (const { x1, y1, x2, y2, r } of paths) {
      expect(r).toBeCloseTo(100, 1);
      expect(Math.hypot(x1, y1)).toBeCloseTo(100, 1);
      expect(Math.hypot(x2, y2)).toBeCloseTo(100, 1);
    }
    // More than half a ring takes the long way round.
    expect(paths.map((p) => p.large)).toEqual([1, 0, 0, 0]);
    const [first, last] = [paths[0], paths.at(-1)];
    expect(
      Math.hypot((first?.x1 ?? 0) - (last?.x2 ?? 9), (first?.y1 ?? 0) - (last?.y2 ?? 9)),
    ).toBeCloseTo(6, 0);
  });
});
