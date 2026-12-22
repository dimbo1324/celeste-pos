import { describe, expect, it } from "vitest";
import { ACTS, MANNERS, MARKS } from "../../src/data/acts";
import {
  type Act,
  CHANNELS,
  type Pose,
  REST,
  beat,
  drawFace,
  during,
  follow,
} from "../../src/lib/face";

const face = (pose: Partial<Pose> = {}) => drawFace({ ...REST, ...pose });
const numbers = (path: string) => (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
/** The left corner, the middle and the right corner of the upper lip: how low each lies. */
const lips = (pose: Partial<Pose>) => {
  const n = numbers(face(pose).mouth.upper) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const middle = (n[1] + 3 * n[3] + 3 * n[5] + n[7]) / 8;
  return { width: n[6] - n[0], left: n[1], middle, right: n[7] };
};
/** The width and the height of an eye. */
const eye = (side: 0 | 1, pose: Partial<Pose> = {}) => {
  const n = numbers(face(pose).eyes[side].outline);
  return {
    wide: (n[6] as number) - (n[0] as number),
    tall: ((n[9] as number) - (n[3] as number)) * 0.75,
  };
};

describe("the face of the smiley", () => {
  it("rests with a flat mouth, open eyes and its hands out of sight", () => {
    const d = face();
    const { left, middle, right } = lips({});
    expect([left, middle, right]).toEqual([8, 8, 8]);
    expect(d.eyes.map((e) => e.shut)).toEqual([0, 0]);
    expect(d.hands.map((h) => h.seen)).toEqual([0, 0]);
    expect(d.mouth.out).toBe("");
    expect(d.mouth.dimple).toBe(0);
    expect(d.body).toContain("scale(1.00, 1.00)");
  });

  it("smiles with its corners up and weeps with them down", () => {
    const glad = lips({ smile: 1 });
    const sad = lips({ smile: -1 });
    expect(glad.middle).toBeGreaterThan(glad.left + 8);
    expect(sad.middle).toBeLessThan(sad.left - 8);
    expect(glad.left).toBeCloseTo(glad.right, 6);
  });

  it("smirks with one corner", () => {
    const { left, right } = lips({ smile: 0.4, smirk: 1 });
    expect(left - right).toBeCloseTo(6, 6);
  });

  it("opens its mouth: teeth in a grin, few in an o, and an o is narrow", () => {
    const shut = face({ smile: 1 }).mouth;
    const grin = face({ smile: 1, open: 1 }).mouth;
    const o = face({ open: 1, round: 1, wide: 0.4 }).mouth;
    expect([shut.hollow, shut.teeth]).toEqual([0, 0]);
    expect(grin.hollow).toBe(1);
    expect(grin.teeth).toBeGreaterThan(o.teeth * 3);
    expect(lips({ open: 1, round: 1, wide: 0.4 }).width).toBeLessThan(20);
    // Dimples belong to a closed smile.
    expect(shut.dimple).toBeGreaterThan(0.9);
    expect(grin.dimple).toBe(0);
  });

  it("puts its tongue out", () => {
    expect(face({ tongue: 1 }).mouth.out).toMatch(/^M/);
    const long = Math.max(...numbers(face({ tongue: 1 }).mouth.out));
    expect(long).toBeGreaterThan(Math.max(...numbers(face({ tongue: 0.3 }).mouth.out)));
  });

  it("shuts one eye alone, opens both wider in surprise and narrows them in a laugh", () => {
    const wink = face({ left: 0 });
    expect(wink.eyes[0].shut).toBe(1);
    expect(wink.eyes[1].shut).toBe(0);
    expect(eye(0, { left: 1.24 }).tall).toBeGreaterThan(eye(0).tall + 2);
    expect(eye(1, { squint: 1 }).tall).toBeLessThan(eye(1).tall / 3);
  });

  it("shows a turned head by its parts: the eye on that side is narrower, all of it moves over", () => {
    expect(eye(1, { turnX: 1 }).wide).toBeLessThan(eye(0, { turnX: 1 }).wide);
    expect(eye(0, { turnX: -1 }).wide).toBeLessThan(eye(1, { turnX: -1 }).wide);
    const [here, there] = [face({ turnX: -1 }), face({ turnX: 1 })];
    for (const part of ["browsAt"] as const)
      expect(numbers(there[part])[0] as number).toBeGreaterThan(numbers(here[part])[0] as number);
  });

  it("lifts its brows, each on its own, and lowers their inner ends in a frown", () => {
    const high = (pose: Partial<Pose>, side: 0 | 1) => numbers(face(pose).brows[side])[3] as number;
    expect(high({ browLeft: 5 }, 0)).toBeLessThan(high({}, 0));
    expect(high({ browLeft: 5 }, 1)).toBe(high({}, 1));
    const inner = (worry: number) => numbers(face({ worry }).brows[0])[5] as number;
    expect(inner(1)).toBeLessThan(inner(0));
    expect(inner(-1)).toBeGreaterThan(inner(0));
  });

  it("keeps its size when it is stretched", () => {
    const [x, y] = numbers(/scale\(.*\)/.exec(face({ tall: 1.25 }).body)?.[0] ?? "") as [
      number,
      number,
    ];
    expect(x * y).toBeCloseTo(1, 2);
    expect(y).toBeGreaterThan(x);
  });

  it("brings a hand out as it grows", () => {
    expect(face({ rk: 1 }).hands.map((h) => h.seen)).toEqual([0, 1]);
    expect(face({ lk: 0.6 }).hands[0].seen).toBeCloseTo(0.4, 6);
  });
});

describe("a spring that follows its goal", () => {
  const go = (damping: number, dt = 1 / 60, seconds = 2) => {
    const now = { at: 0, v: 0 };
    let most = 0;
    for (let t = 0; t < seconds; t += dt) {
      follow(now, 1, [3, damping], dt);
      most = Math.max(most, now.at);
    }
    return { ...now, most };
  };

  it("arrives, with a swing or without one", () => {
    expect(go(1).at).toBeCloseTo(1, 2);
    expect(go(1).most).toBeLessThan(1.001);
    expect(go(0.4).at).toBeCloseTo(1, 1);
    expect(go(0.4).most).toBeGreaterThan(1.1);
  });

  it("does not fly apart when a frame takes half a second", () => {
    expect(go(0.5, 0.5, 6).at).toBeCloseTo(1, 1);
  });
});

describe("what the smiley does", () => {
  it("holds a key until a later one names it again", () => {
    const act: Act = {
      ms: 1000,
      keys: [
        [0, { smile: 1, tilt: 5 }],
        [400, { tilt: -5 }],
      ],
    };
    expect(during(act, 0)).toEqual({ smile: 1, tilt: 5 });
    expect(during(act, 399)).toEqual({ smile: 1, tilt: 5 });
    expect(during(act, 700)).toEqual({ smile: 1, tilt: -5 });
  });

  it("comes round again in a manner that has a round", () => {
    const act: Act = {
      round: 1000,
      keys: [
        [0, { y: 0 }],
        [500, { y: 3 }],
      ],
    };
    expect(during(act, 2100)).toEqual({ y: 0 });
    expect(during(act, 2600)).toEqual({ y: 3 });
  });

  it("beats time with a few poses in turn", () => {
    expect(beat(100, 50, 3, { rr: 1 }, { rr: 2 })).toEqual([
      [100, { rr: 1 }],
      [150, { rr: 2 }],
      [200, { rr: 1 }],
    ]);
  });

  const all: [string, Act][] = [...Object.entries(ACTS), ...Object.entries(MANNERS)];
  for (const [name, act] of all)
    it(`plays "${name}" with parts of the face that exist, in time, and draws every moment of it`, () => {
      const long = act.ms ?? act.round ?? 1000;
      // Parts of the face go to beats of their own; the keys of one part follow in time.
      const last: Record<string, number> = {};
      for (const [at, pose] of act.keys) {
        expect(at).toBeGreaterThanOrEqual(0);
        expect(at).toBeLessThanOrEqual(long);
        for (const channel of Object.keys(pose)) {
          expect(CHANNELS).toContain(channel);
          expect(at, channel).toBeGreaterThanOrEqual(last[channel] ?? 0);
          last[channel] = at;
        }
      }
      for (const [at, mark] of act.marks ?? []) {
        expect(MARKS[mark]).toMatch(/^M/);
        expect(at).toBeLessThanOrEqual(long);
      }
      for (let t = 0; t <= long; t += long / 20)
        expect(JSON.stringify(face(during(act, t)))).not.toMatch(/NaN|Infinity|null/);
    });

  it("ends every gesture, and goes on with a manner until it is told to stop", () => {
    for (const [name, act] of Object.entries<Act>(ACTS)) {
      expect(act.ms, name).toBeGreaterThan(0);
      expect(act.ms, name).toBeLessThan(3000);
    }
    for (const [name, act] of Object.entries<Act>(MANNERS)) expect(act.ms, name).toBeUndefined();
  });
});
