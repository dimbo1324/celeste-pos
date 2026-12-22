import { describe, expect, it } from "vitest";
import { type Aim, type Size, sling, tent } from "../../src/lib/sling";
import { clamp, lerp } from "../../src/scripts/motion";

const SIZE: Size = { width: 600, level: 300, r: 40, deep: 150, high: 260 };
const HOME = 300;
const FRAME = 1 / 60;
const TURN = 2 * Math.PI;

/** A coin that lies still on a flat line. */
function still(size: Size = SIZE) {
  const s = sling();
  s.size(size);
  s.shape(0, true);
  s.put(HOME * (size.width / SIZE.width));
  return s;
}

/** Lets time pass and tells where the coin was on every frame. */
function run(s: ReturnType<typeof still>, seconds: number, frame = FRAME) {
  const path: { x: number; y: number; on: boolean; flip: number; spin: number; press: number }[] =
    [];
  for (let t = 0; t < seconds; t += frame) {
    s.step(frame);
    path.push({ ...s.coin });
  }
  return path;
}

const aim = (more: Partial<Aim> = {}): Aim => ({
  x: HOME,
  low: 60,
  high: SIZE.high,
  side: 1,
  deep: 60,
  ...more,
});

/** Pulls the line down under the coin and lets it go. */
function shoot(deep: number, to: Aim | null = aim(), at = HOME) {
  const s = still();
  s.hold(at, deep);
  run(s, 0.5);
  s.release(to);
  return s;
}

const highest = (path: { y: number }[]) => Math.min(...path.map((p) => p.y));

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

describe("a coin at rest", () => {
  it("lies on the line and stays there", () => {
    const s = still();
    expect(s.coin.y).toBeCloseTo(SIZE.level - SIZE.r, 3);
    const path = run(s, 2.5);
    // The line gives in a little under its weight, and then nothing moves.
    for (const { x, y } of path) {
      expect(x).toBeCloseTo(HOME, 0);
      expect(Math.abs(y - (SIZE.level - SIZE.r))).toBeLessThan(SIZE.r / 5);
    }
    const last = path.slice(-10).map((p) => p.y);
    expect(Math.max(...last) - Math.min(...last)).toBeLessThan(0.3);
    expect(s.still).toBe(true);
    expect(s.held).toBeNull();
  });

  it("bends the line into a smile and lies in its lowest point", () => {
    const s = still();
    s.shape(60);
    expect(s.still).toBe(false);
    run(s, 3);
    expect(s.bend).toBeCloseTo(60, 0);
    expect(s.line(HOME)).toBeGreaterThan(s.line(60) + 30);
    expect(s.coin.y).toBeCloseTo(s.seat(s.coin.x), 0);
    expect(s.still).toBe(true);
  });

  it("falls on the line from above and comes to rest", () => {
    const s = still();
    s.put(HOME, 220);
    expect(s.coin.on).toBe(false);
    const path = run(s, 4);
    expect(path.some((p) => p.press > 0)).toBe(true);
    expect(s.coin.on).toBe(true);
    expect(s.coin.y).toBeCloseTo(s.seat(s.coin.x), 0);
    expect(s.still).toBe(true);
  });
});

describe("the slingshot", () => {
  it("takes the coin down with the held line, spinning on its edge", () => {
    const s = still();
    s.hold(HOME, 150);
    expect(s.held).toEqual({ at: 0.5, deep: 150 });
    run(s, 0.5);
    expect(s.coin.y).toBeGreaterThan(SIZE.level - SIZE.r + 60);
    expect(s.coin.spin).toBeGreaterThan(3);
    expect(s.still).toBe(false);
  });

  it("throws it up and catches it with the tick up, where it was aimed", () => {
    const s = shoot(150);
    const path = run(s, 5);
    expect(path.some((p) => !p.on)).toBe(true);
    expect(highest(path)).toBeLessThan(SIZE.level - SIZE.r - 120);
    expect(s.coin.on).toBe(true);
    expect(s.coin.x).toBeCloseTo(HOME, -1);
    // Half a turn over: the tick is up. A whole turn on the edge: it faces the visitor.
    expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 3);
    expect(Math.cos(s.coin.spin)).toBeCloseTo(1, 3);
    expect(s.bend).toBeCloseTo(60, 0);
  });

  it("shows the price again when it is asked for", () => {
    const s = shoot(150, aim({ side: 0, deep: 0 }));
    run(s, 5);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 3);
    expect(s.bend).toBeCloseTo(0, 0);
  });

  /** The first screen of two phones and of a computer: the depth of its smile and the air over the coin. */
  const SCREENS = [
    { width: 411, level: 130, r: 45, smile: 78, high: 354 },
    { width: 360, level: 110, r: 40, smile: 68, high: 283 },
    { width: 1440, level: 150, r: 62, smile: 163, high: 410 },
  ];
  for (const { width, level, r, smile, high } of SCREENS)
    it(`throws higher the deeper the pull, and never out of a screen ${width} px wide`, () => {
      let last = 0;
      // As deep as a hand can pull it there (src/scripts/hero.ts).
      for (const k of [0.3, 0.5, 0.7, 0.9, 1.1, 1.24, 1.35]) {
        const s = still({ width, level, r, deep: smile * 1.2, high });
        for (let i = 1; i <= 30; i++) {
          s.hold(width / 2, (smile * k * i) / 30);
          s.step(FRAME);
        }
        const low = high * lerp(0.32, 0.96, clamp(k / 1.15) ** 1.4);
        s.release(aim({ x: width / 2, low, high, deep: smile }));
        const rise = level - r - highest(run(s, 2.5));
        expect(rise, `${k}`).toBeGreaterThan(last * 0.88);
        expect(rise, `${k}`).toBeLessThan(high / 0.86);
        last = Math.max(last, rise);
      }
      expect(last).toBeGreaterThan(high * 0.9);
    });

  it("bounces lower each time", () => {
    const path = run(shoot(150), 5);
    const tops: number[] = [];
    let air = false;
    let top = Infinity;
    for (const { y, on } of path) {
      if (!on) {
        air = true;
        top = Math.min(top, y);
      } else if (air) {
        tops.push(top);
        air = false;
        top = Infinity;
      }
    }
    expect(tops.length).toBeGreaterThan(1);
    for (let i = 1; i < tops.length; i++)
      expect(tops[i] as number).toBeGreaterThan(tops[i - 1] as number);
  });

  it("still throws the coin when the line was let go somewhere else", () => {
    const s = still();
    s.hold(80, 20);
    s.release(aim());
    const path = run(s, 3);
    expect(path.some((p) => !p.on)).toBe(true);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 3);
  });

  it("throws it from a smile that nobody holds, when the price is asked for again", () => {
    const s = still();
    s.shape(60, true);
    s.put(HOME);
    run(s, 0.5);
    s.shape(0);
    s.release(aim({ side: 0, deep: 0 }));
    const path = run(s, 4);
    expect(path.some((p) => !p.on)).toBe(true);
    expect(s.bend).toBeCloseTo(0, 0);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 3);
    expect(s.coin.on).toBe(true);
  });

  it("only trembles when there is nothing to aim at", () => {
    const s = shoot(20, null);
    const path = run(s, 4);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 6);
    expect(highest(path)).toBeGreaterThan(SIZE.level - SIZE.r - SIZE.high);
    expect(s.still).toBe(true);
  });

  it("keeps its numbers finite when frames are long, and the same at 60 and 120 of them", () => {
    const slow = shoot(150);
    run(slow, 4, 0.4);
    for (const n of Object.values(slow.coin)) expect(Number.isNaN(n) || n === Infinity).toBe(false);
    const [a, b] = [shoot(150), shoot(150)];
    expect(Math.abs(highest(run(a, 2)) - highest(run(b, 2, 1 / 120)))).toBeLessThan(12);
  });
});

describe("the string itself", () => {
  it("sends a wave along when a finger runs over it, and grows calm", () => {
    const s = still();
    run(s, 2);
    const calm = s.line(120);
    s.flick(120, 900);
    s.step(FRAME);
    expect(Math.abs(s.line(120) - calm)).toBeGreaterThan(1);
    expect(s.still).toBe(false);
    run(s, 4);
    expect(Math.abs(s.line(120) - calm)).toBeLessThan(0.5);
    expect(s.still).toBe(true);
  });

  it("dies at once when it is told to", () => {
    const s = shoot(150);
    run(s, 0.2);
    s.calm();
    expect(s.line(150)).toBeCloseTo(SIZE.level + s.bend * 0.75, 3);
    expect(s.held).toBeNull();
  });
});

describe("a push from below and a leaning phone", () => {
  it("hops as high as it is told, and only from the line", () => {
    const s = still();
    s.hop(80);
    expect(s.coin.on).toBe(false);
    const up = s.coin.vy;
    s.hop(300);
    expect(s.coin.vy).toBe(up);
    const top = highest(run(s, 0.8));
    expect(SIZE.level - SIZE.r - top).toBeGreaterThan(55);
    expect(SIZE.level - SIZE.r - top).toBeLessThan(100);
  });

  it("rolls to the lower side and stays between the walls, then finds its way home", () => {
    for (const side of [-1, 1]) {
      const s = still();
      s.lean(side * 0.3);
      const path = run(s, 4);
      const x = path.at(-1)?.x ?? 0;
      expect((x - HOME) * side).toBeGreaterThan(120);
      expect(x).toBeGreaterThanOrEqual(SIZE.r);
      expect(x).toBeLessThanOrEqual(SIZE.width - SIZE.r);
      s.lean(0);
      run(s, 8);
      expect(Math.abs(s.coin.x - HOME)).toBeLessThan(12);
      // Upright again: the price can be read.
      expect(Math.cos(s.coin.angle)).toBeGreaterThan(0.97);
    }
  });

  it("goes to a new place when the stage changes, and stands upright there", () => {
    for (const x of [HOME - 160, HOME + 160]) {
      const s = still();
      run(s, 0.5);
      s.home(x);
      expect(s.still).toBe(false);
      run(s, 8);
      expect(Math.abs(s.coin.x - x)).toBeLessThan(12);
      expect(Math.cos(s.coin.angle - (s.coin.x - x) / SIZE.r)).toBeGreaterThan(0.99);
    }
  });

  it("does not wake up for a hand that hardly moves", () => {
    const s = still();
    run(s, 2);
    s.lean(0.0001);
    expect(s.still).toBe(true);
  });

  for (const [side, x] of [
    ["left", 120],
    ["right", 480],
  ] as const)
    it(`goes home in its hops when it was thrown to the ${side}`, () => {
      const s = shoot(150, aim({ x }));
      const path = run(s, 9);
      expect(Math.max(...path.map((p) => Math.abs(p.x - HOME)))).toBeGreaterThan(100);
      expect(Math.abs(s.coin.x - HOME)).toBeLessThan(15);
      // It lies there upright, with the tick up and its face to the visitor.
      expect(Math.cos(s.coin.angle)).toBeGreaterThan(0.97);
      expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 3);
      expect(s.coin.spin / TURN).toBeCloseTo(Math.round(s.coin.spin / TURN), 2);
    });

  it("does not go home while the phone leans: it lands and rolls to the lower side", () => {
    const s = still();
    s.hold(HOME, 150);
    run(s, 0.5);
    s.lean(0.3);
    s.release(aim({ deep: 0 }));
    run(s, 6);
    expect(s.coin.x).toBeGreaterThan(HOME + 100);
  });
});
