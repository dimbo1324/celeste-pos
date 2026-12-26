import { describe, expect, it } from "vitest";
import { type Aim, LEVEL, type Size, sling, slopeOf } from "../../src/lib/sling";
import { clamp, lerp } from "../../src/scripts/motion";

const SIZE: Size = { width: 600, level: 300, r: 40, deep: 150, high: 260 };
const HOME = 300;
const FRAME = 1 / 60;
const LIES = SIZE.level - SIZE.r;

type Hits = [what: string, speed: number][];

/** A coin that lies still on a flat line. */
function still(size: Size = SIZE, x = size.width / 2) {
  const hits: Hits = [];
  const s = sling((what, speed) => hits.push([what, speed]));
  s.size(size);
  s.shape(0, true);
  s.put(x, 0);
  return Object.assign(s, { hits });
}

/** Lets time pass and tells where the coin was on every frame. */
function run(s: ReturnType<typeof still>, seconds: number, frame = FRAME) {
  const path: { x: number; y: number; on: boolean; flip: number; spin: number }[] = [];
  for (let t = 0; t < seconds; t += frame) {
    s.step(frame);
    path.push({ ...s.coin });
  }
  return path;
}

const aim = (more: Partial<Aim> = {}): Aim => ({
  low: 60,
  high: SIZE.high,
  side: 1,
  deep: 60,
  ...more,
});

/** Pulls the line down at `at`, as a hand does, and lets it go. */
function shoot(deep: number, to: Aim | null = aim(), at = HOME, from = at, size = SIZE) {
  const s = still(size, from);
  for (let i = 1; i <= 30; i++) {
    s.hold(at, (deep * i) / 30);
    s.step(FRAME);
  }
  s.release(to);
  return s;
}

const highest = (path: { y: number }[]) => Math.min(...path.map((p) => p.y));
const ends = (path: { x: number }[]) => path.at(-1)?.x ?? NaN;

describe("a coin at rest", () => {
  it("has no place of its own: it lies where it was put, and gives in the line a little", () => {
    for (const x of [90, 200, 300, 480]) {
      const s = still(SIZE, x);
      expect(s.coin.y).toBeCloseTo(LIES, 3);
      const path = run(s, 2.5);
      for (const p of path) {
        expect(p.x).toBeCloseTo(x, 0);
        expect(Math.abs(p.y - LIES)).toBeLessThan(SIZE.r / 5);
      }
      const last = path.slice(-10).map((p) => p.y);
      expect(Math.max(...last) - Math.min(...last)).toBeLessThan(0.3);
      expect(s.still).toBe(true);
      expect(s.held).toBeNull();
      expect(s.flown).toBe(1);
      expect(s.lies(x)).toBe(LIES);
    }
  });

  it("finds the lowest point of a smile from anywhere, and stands upright there", () => {
    for (const x of [80, 250, 520]) {
      const s = still(SIZE, x);
      s.shape(60, true);
      s.put(x, 1);
      run(s, 12);
      expect(Math.abs(s.coin.x - HOME)).toBeLessThan(8);
      expect(Math.cos(s.coin.angle)).toBeGreaterThan(0.99);
      expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 6);
      expect(s.bend).toBeCloseTo(60, 0);
      expect(s.still).toBe(true);
    }
  });

  it("falls on the line from above, jumps lower and lower, and tells how hard it struck", () => {
    const s = still(SIZE, 200);
    s.put(200, 0, 220);
    expect(s.coin.on).toBe(false);
    run(s, 5);
    expect(s.coin.on).toBe(true);
    expect(s.coin.y).toBeCloseTo(s.seat(s.coin.x), 0);
    expect(s.still).toBe(true);
    const speeds = s.hits.map(([what, speed]) => (what === "line" ? speed : NaN));
    expect(speeds.length).toBeGreaterThan(2);
    expect(speeds[0]).toBeCloseTo(s.falls(220), -2);
    expect(speeds[1]).toBeLessThan((speeds[0] ?? 0) * 0.7);
  });

  it("does not stay on the bead in the middle of the flat line", () => {
    for (const x of [HOME - 9, HOME, HOME + 9]) {
      const s = still({ ...SIZE, bead: 15 }, x);
      run(s, 8);
      const away = s.coin.x - HOME;
      expect(Math.abs(away)).toBeGreaterThan(SIZE.r);
      if (x !== HOME) expect(Math.sign(away)).toBe(Math.sign(x - HOME));
    }
  });
});

describe("the slingshot", () => {
  it("takes the coin down with the held line, spinning on its edge", () => {
    const s = still();
    s.hold(HOME, 150);
    expect(s.held).toEqual({ at: 0.5, deep: 150 });
    run(s, 0.5);
    expect(s.coin.y).toBeGreaterThan(LIES + 60);
    expect(s.coin.spin).toBeGreaterThan(3);
    expect(s.still).toBe(false);
  });

  it("lets the coin roll into the fold, from either side", () => {
    for (const [from, at] of [
      [120, 330],
      [500, 280],
    ] as const) {
      const s = still(SIZE, from);
      s.hold(at, 130);
      run(s, 1);
      expect((s.coin.x - from) * Math.sign(at - from)).toBeGreaterThan(80);
    }
  });

  it("throws it up and catches it with the tick up", () => {
    const s = shoot(150);
    expect(s.flown).toBe(1);
    const path = run(s, 0.6);
    expect(s.flown).toBeGreaterThan(0.1);
    expect(s.flown).toBeLessThan(1);
    path.push(...run(s, 11));
    expect(highest(path)).toBeLessThan(LIES - 120);
    expect(s.coin.on).toBe(true);
    // Half a turn over: the tick is up. Whole turns on the edge: it faces the visitor.
    expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 3);
    expect(Math.cos(s.coin.spin)).toBeCloseTo(1, 3);
    expect(s.bend).toBeCloseTo(60, 0);
    expect(Math.abs(s.coin.x - HOME)).toBeLessThan(8);
  });

  it("throws it away from the hand: a fold on the left sends it to the right, and the other way", () => {
    for (const at of [150, 450]) {
      const s = shoot(150, aim({ deep: 0 }), at);
      const path = run(s, 0.7);
      expect((ends(path) - at) * Math.sign(HOME - at)).toBeGreaterThan(60);
    }
    // In the very middle it goes straight up, unless it is pushed.
    expect(Math.abs(ends(run(shoot(150, aim({ deep: 0 })), 0.7)) - HOME)).toBeLessThan(12);
    for (const aside of [-300, 300]) {
      const x = ends(run(shoot(150, aim({ deep: 0, aside })), 0.7));
      expect((x - HOME) * Math.sign(aside)).toBeGreaterThan(80);
    }
  });

  it("shows the price again when it is asked for", () => {
    const s = shoot(150, aim({ side: 0, deep: 0 }));
    run(s, 8);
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
        const low = high * lerp(0.32, 0.96, clamp(k / 1.15) ** 1.4);
        const size = { width, level, r, deep: smile * 1.2, high };
        const s = shoot(smile * k, aim({ low, high, deep: smile }), width / 2, width / 2, size);
        const rise = level - r - highest(run(s, 2.5));
        expect(rise, `${k}`).toBeGreaterThan(last * 0.88);
        expect(rise, `${k}`).toBeLessThan(high / 0.86);
        last = Math.max(last, rise);
      }
      expect(last).toBeGreaterThan(high * 0.9);
    });

  it("still throws the coin when the line was let go somewhere else", () => {
    const s = still();
    s.hold(80, 20);
    s.release(aim());
    const path = run(s, 5);
    expect(path.some((p) => !p.on)).toBe(true);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 3);
  });

  it("throws it from a smile that nobody holds, when the price is asked for again", () => {
    const s = still();
    s.shape(60, true);
    s.put(HOME, 1);
    run(s, 0.5);
    s.shape(0);
    s.release(aim({ side: 0, deep: 0 }));
    const path = run(s, 6);
    expect(path.some((p) => !p.on)).toBe(true);
    expect(s.bend).toBeCloseTo(0, 0);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 3);
    expect(s.coin.on).toBe(true);
  });

  it("only trembles when there is nothing to aim at", () => {
    const s = shoot(20, null);
    const path = run(s, 5);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 6);
    expect(highest(path)).toBeGreaterThan(LIES - SIZE.high);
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

describe("the hand that takes the coin", () => {
  /** Carries the coin along a straight way, a point for every frame. */
  const carry = (s: ReturnType<typeof still>, to: [number, number], frames = 20) => {
    const [x, y] = [s.coin.x, s.coin.y];
    for (let i = 1; i <= frames; i++) {
      s.carry(lerp(x, to[0], i / frames), lerp(y, to[1], i / frames));
      s.step(FRAME);
    }
  };

  it("carries it through the air", () => {
    const s = still();
    carry(s, [180, 90]);
    expect(s.taken).toBe(true);
    run(s, 0.4);
    expect(s.coin.x).toBeCloseTo(180, 0);
    expect(s.coin.y).toBeCloseTo(90, 0);
    expect(s.held).toBeNull();
    expect(s.still).toBe(false);
  });

  it("takes the line down with it, and the line throws it from there", () => {
    const s = still();
    carry(s, [HOME, LIES + 120], 30);
    expect(s.held?.deep ?? 0).toBeGreaterThan(90);
    s.release(aim({ low: 150 }));
    expect(s.taken).toBe(false);
    const path = run(s, 9);
    expect(highest(path)).toBeLessThan(LIES - 140);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 3);
  });

  it("throws it: it flies on as it was carried, and comes back from the walls", () => {
    for (const side of [-1, 1]) {
      const s = still();
      carry(s, [HOME + side * 190, 130], 12);
      expect(s.coin.vx * side).toBeGreaterThan(500);
      s.drop();
      const path = run(s, 7);
      const walls = s.hits.filter(([what]) => what === "wall");
      expect(walls.length).toBeGreaterThan(0);
      for (const { x } of path) {
        expect(x).toBeGreaterThanOrEqual(SIZE.r);
        expect(x).toBeLessThanOrEqual(SIZE.width - SIZE.r);
      }
      // It turned over in the air, and the price is up again.
      expect(path.some((p) => Math.cos(p.flip) < 0)).toBe(true);
      expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 3);
      expect(s.still).toBe(true);
    }
  });

  it("throws it as fast as the hand was, but never out of reach", () => {
    const thrown = (vx?: number, vy?: number) => {
      const s = still();
      carry(s, [HOME, 150]);
      run(s, 0.5);
      s.drop(vx, vy);
      return s.coin;
    };
    expect(Math.hypot(thrown().vx, thrown().vy)).toBeLessThan(5);
    expect(thrown(320, -90)).toMatchObject({ vx: 320, vy: -90 });
    const wild = thrown(-99_999, -99_999);
    expect(wild.vx).toBeGreaterThan(-3000);
    expect(wild.vy).toBeGreaterThan(-1500);
  });

  it("drops it when the page takes the finger away: from where it is, or back on the line", () => {
    const s = still();
    carry(s, [HOME, 120]);
    s.release(null);
    expect(s.coin.on).toBe(false);
    run(s, 4);
    expect(s.coin.y).toBeCloseTo(s.seat(s.coin.x), 0);
    s.carry(s.coin.x, s.coin.y);
    s.release(null);
    expect(s.coin.on).toBe(true);
    run(s, 1);
    // The line gives in a little under its weight.
    expect(Math.abs(s.coin.y - LIES)).toBeLessThan(SIZE.r / 5);
  });

  it("catches it in the air: the side it was turning to is up at once", () => {
    const s = shoot(150);
    run(s, 0.35);
    expect(s.coin.on).toBe(false);
    s.carry(s.coin.x, s.coin.y);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 6);
    expect(s.flown).toBe(1);
  });
});

describe("a push, a spin and a leaning phone", () => {
  it("jumps as high as it is told, to the side it is told", () => {
    const s = still();
    s.kick(80);
    expect(s.coin.on).toBe(false);
    const top = highest(run(s, 0.8));
    expect(LIES - top).toBeGreaterThan(65);
    expect(LIES - top).toBeLessThan(95);
    for (const side of [-1, 1]) {
      const one = still();
      one.kick(150, side * 200);
      expect((ends(run(one, 5)) - HOME) * side).toBeGreaterThan(80);
    }
  });

  it("can be kept in the air, tap after tap, and lands with the price up", () => {
    const s = still();
    for (let i = 0; i < 5; i++) {
      s.kick(170, i % 2 ? 60 : -60);
      const path = run(s, 0.55);
      expect(path.some((p) => p.on)).toBe(false);
    }
    run(s, 6);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 3);
    s.turn(1);
    s.kick(170);
    run(s, 6);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(-1, 3);
    // A hop too short for a turn still shows the side that is asked for.
    s.turn(0);
    s.kick(12);
    run(s, 3);
    expect(Math.cos(s.coin.flip)).toBeCloseTo(1, 3);
  });

  it("spins like a top where it stands, gets tired and faces the visitor again", () => {
    for (const speed of [-26, 26]) {
      const s = still(SIZE, 200);
      s.whirl(speed);
      const path = run(s, 1);
      expect(Math.abs(s.coin.spin)).toBeGreaterThan(12);
      expect(Math.sign(s.coin.spin)).toBe(Math.sign(speed));
      expect(ends(path)).toBeCloseTo(200, 0);
      run(s, 7);
      expect(Math.cos(s.coin.spin)).toBeCloseTo(1, 6);
      expect(s.still).toBe(true);
    }
    // Tossed while it spins it goes on spinning in the air.
    const s = still();
    s.whirl(20);
    s.kick(200);
    run(s, 0.5);
    expect(s.coin.spin).toBeGreaterThan(2);
    run(s, 6);
    expect(Math.cos(s.coin.spin)).toBeCloseTo(1, 6);
  });

  it("rolls to the lower side of a phone that leans, and stays there when it is level again", () => {
    for (const side of [-1, 1]) {
      const s = still();
      s.lean(side * 0.3);
      const x = ends(run(s, 4));
      expect((x - HOME) * side).toBeGreaterThan(200);
      s.lean(0);
      run(s, 5);
      expect((s.coin.x - HOME) * side).toBeGreaterThan(120);
      // Upright again: the price can be read.
      expect(Math.cos(s.coin.angle)).toBeGreaterThan(0.99);
      expect(s.still).toBe(true);
    }
  });

  it("does not wake up for a hand that hardly moves", () => {
    const s = still();
    run(s, 2);
    s.lean(0.0001);
    expect(s.still).toBe(true);
    s.lean(0.2);
    expect(s.still).toBe(false);
  });

  it("goes with a wave that comes along the line", () => {
    const s = still();
    run(s, 1);
    s.flick(420, -1400);
    const path = run(s, 1.5);
    expect(Math.max(...path.map((p) => Math.abs(p.y - LIES)))).toBeGreaterThan(3);
    s.calm();
    run(s, 2);
    expect(s.still).toBe(true);
  });

  it("needs nobody who listens", () => {
    const s = sling();
    s.size(SIZE);
    s.put(HOME, 0, 100);
    for (let i = 0; i < 60; i++) s.step(FRAME);
    expect(Number.isFinite(s.coin.y)).toBe(true);
  });
});

describe("the tilt of a phone", () => {
  it("is a slope, never steeper than that of fifty degrees, and a hand is never quite level", () => {
    expect(slopeOf(0)).toBe(0);
    expect(slopeOf(45)).toBeCloseTo(1, 6);
    expect(slopeOf(89)).toBe(slopeOf(50));
    expect(slopeOf(-20)).toBeCloseTo(-slopeOf(20), 9);
    expect(slopeOf(3)).toBeLessThan(LEVEL);
  });
});
