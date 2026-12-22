/**
 * The first screen as a slingshot: a stretched line and a coin on it. The line is a real string: a wave
 * runs along it and comes back from its ends. The coin is a body of its own: the line throws it,
 * it turns in the air, falls, sinks into the line and is thrown again, lower each time. Only numbers here;
 * src/scripts/hero.ts holds the line, says what it wants and draws the result.
 */
import { clamp, lerp, smooth } from "../scripts/motion.ts";
import { STICK, roll } from "./roll.ts";

/** Parts of the string, and one step of its time in seconds: fine enough for the fastest wave. */
const PARTS = 48;
const STEP = 1 / 600;
/** How soon the whole string comes to rest, and how much sooner its small ripples do. */
const CALM = 2.1;
const FRICTION = 130;
/** The weight of the coin against that of the string. */
const WEIGHT = 0.1;
/** The string under the coin gives in like a stiff spring. */
const STIFF = (2 * Math.PI * 22) ** 2;
const SOFT = 2 * 0.42 * 2 * Math.PI * 22;
/** How long a full throw stays in the air, seconds: the pull of the earth follows from it. */
const FLIGHT = 1.15;
/** Turns in a second while the coin is in the air. */
const TURNS = 2.6;
/** The share of its speed that the line gives back to a coin that has fallen on it. */
const GIVES = 0.5;
/** How fast the coin spins on its edge, like a top, while the line under it is held; radians a second. */
const TOP = 15;
/** How the resting shape goes from flat to a smile: turns in a second, and how it settles. */
const BEND = 2 * Math.PI * 1.9;
const SETTLE = 0.42;

export interface Size {
  /** The width of the stage and how low the flat line lies, px. */
  readonly width: number;
  readonly level: number;
  /** The radius of the coin. */
  readonly r: number;
  /** A full pull, px, and how high it throws the coin. */
  readonly deep: number;
  readonly high: number;
}

const WHOLE = 2 * Math.PI;
type Turn = readonly [from: number, to: number];

/** Where a throw has to end, how high it may go, and which side of the coin is seen at the end. */
export interface Aim {
  readonly x: number;
  readonly low: number;
  readonly high: number;
  /** 0 the price, 1 the tick. */
  readonly side: 0 | 1;
  /** The shape the line takes to catch the coin, once it has thrown it: 0 flat, or a smile this deep. */
  readonly deep: number;
}

/** The held line: a point at its lowest, not a curve. `k` is where on the line, `at` where it is held. */
export function tent(k: number, at: number): number {
  const u = Math.min(
    1.2,
    k < at ? (at - k) / Math.max(0.01, at) : (k - at) / Math.max(0.01, 1 - at),
  );
  return lerp(1 - u * u, Math.max(0, 1 - u) ** 1.12, 0.85);
}

/** The smile, 1 deep in the middle. */
const smile = (k: number) => 1 - (2 * k - 1) ** 2;

export function sling() {
  let size: Size = { width: 1, level: 0, r: 1, deep: 1, high: 1 };
  let gravity = 1;
  let waves = 1;
  const u = new Float64Array(PARTS + 1); // how far the string is from its resting shape
  const v = new Float64Array(PARTS + 1);
  const bend = { now: 0, speed: 0, to: 0 };
  const coin = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    /** On the line, or in the air. */
    on: true,
    /** Rolled this far, radians. */
    angle: 0,
    /** Tossed this far, radians: 0 shows the price, half a turn the tick. */
    flip: 0,
    /** Spun on its edge this far, radians. */
    spin: 0,
    /** Pressed together by a landing (above zero) or stretched by a throw. */
    press: 0,
  };
  let hold: { at: number; deep: number } | null = null;
  let aim: Aim | null = null;
  let toss: { flip: Turn; spin: Turn; t: number; long: number } | null = null;
  let home = 0; // where the coin lies when nobody moves it
  let fell = 0; // the speed it came down with
  let tilt = 0;
  let rest = 0; // time that did not make a whole step
  let quiet = 0; // seconds without movement
  let late = 0; // seconds since the line was let go

  const wave = (k: number) => {
    const at = clamp(k) * PARTS;
    const i = Math.min(PARTS - 1, Math.floor(at));
    return lerp(u[i] as number, u[i + 1] as number, at - i);
  };
  /** The height of the line at `x`, px from the top of the stage. */
  const line = (x: number) => {
    const k = x / size.width;
    return size.level + bend.now * smile(k) + (hold ? hold.deep * tent(k, hold.at) : 0) + wave(k);
  };
  /** Where the middle of the coin is when it lies on the line, in a fold of it as well. */
  const seat = (x: number) => {
    let y = Infinity;
    for (let i = -6; i <= 6; i++) {
      const dx = (i / 6.5) * size.r;
      y = Math.min(y, line(x + dx) - Math.sqrt(size.r ** 2 - dx ** 2));
    }
    return y;
  };
  /** How steep it is under the coin, the hand that leans the phone included. */
  const slope = (x: number) => (line(x + size.r / 2) - line(x - size.r / 2)) / size.r + tilt;
  /** With nobody at the line and the phone level, the coin finds its place again. */
  const homing = () => !hold && Math.abs(tilt) < STICK / 2;
  /** How far the coin is turned from where it would stand upright at home. */
  const crooked = () => {
    const off = (coin.angle - (coin.x - home) / size.r) % WHOLE;
    return off > Math.PI ? off - WHOLE : off < -Math.PI ? off + WHOLE : off;
  };

  /** The coin leaves the line: where it will come down is decided here, as with any thrown thing. */
  const leave = () => {
    coin.on = false;
    if (!aim) return;
    const { x, low, high, side, deep } = aim;
    aim = null;
    bend.to = deep;
    // After the deepest pull it leaves while the line is still far below its place: that way counts too.
    const sunk = Math.max(0, coin.y - (size.level - size.r));
    const speed = (height: number) => Math.sqrt(2 * gravity * (height + sunk));
    const up = clamp(-coin.vy, speed(low), speed(high));
    // It comes down on the smile, lower than it left.
    const fall = Math.max(0, size.level + deep - size.r - coin.y);
    const long = (up + Math.sqrt(up ** 2 + 2 * gravity * fall)) / gravity;
    coin.vy = -up;
    coin.vx = (x - coin.x) / long;
    coin.press = -0.13;
    const turns = Math.max(1, Math.round(long * TURNS - side / 2)) + side / 2;
    toss = {
      flip: [coin.flip % WHOLE, turns * WHOLE],
      spin: [coin.spin % WHOLE, coin.spin % WHOLE > 0.2 ? WHOLE : 0],
      t: 0,
      long: long * 0.98,
    };
  };

  const step = (dt: number) => {
    bend.speed += (BEND ** 2 * (bend.to - bend.now) - 2 * SETTLE * BEND * bend.speed) * dt;
    bend.now += bend.speed * dt;

    // The coin against the line.
    const into = coin.y - seat(coin.x);
    let push = 0;
    if (into > 0) {
      const k = coin.x / size.width;
      const under = (lerp(
        v[Math.floor(clamp(k) * PARTS)] as number,
        v[Math.ceil(clamp(k) * PARTS)] as number,
        0.5,
      ) +
        bend.speed * smile(k)) as number;
      push = Math.max(0, STIFF * into + SOFT * (coin.vy - under));
      if (!coin.on && coin.vy > 0) {
        fell = coin.vy;
        coin.press = clamp(fell / 5200, 0, 0.24);
      }
      coin.on = true;
      // At its lowest the line gives back a part of the speed: thrown again, lower.
      if (fell > 130 && coin.vy < 40) {
        coin.vy = -GIVES * fell;
        // Thrown again, it goes home: most of the way in this hop, the rest in the next one.
        coin.vx = homing() ? ((home - coin.x) * gravity * 0.4) / -coin.vy : coin.vx * 0.4;
        fell = 0;
      }
    } else if (coin.on && into < -0.6 && coin.vy < -60) leave();
    // A throw that does not come by itself: the line was let go somewhere else.
    if (aim && (late += dt) > 0.4) {
      coin.y = seat(coin.x) - 1;
      leave();
    }

    // The string: it is pulled straight by its neighbours, the coin presses on the parts under it.
    const pull = (waves * PARTS) ** 2;
    const at = clamp(coin.x / size.width) * PARTS;
    const reach = Math.max(1.5, (size.r / size.width) * PARTS);
    let share = 0;
    if (push) for (let i = 1; i < PARTS; i++) share += Math.max(0, 1 - Math.abs(i - at) / reach);
    const held = hold ? Math.round(hold.at * PARTS) : -1;
    let [before, own] = [0, 0]; // speeds of the parts as they were
    for (let i = 1; i < PARTS; i++) {
      before = own;
      own = v[i] as number;
      const here = u[i] as number;
      const load = push ? Math.max(0, 1 - Math.abs(i - at) / reach) / share : 0;
      v[i] =
        own +
        dt *
          (pull * ((u[i - 1] as number) - 2 * here + (u[i + 1] as number)) +
            FRICTION * (before - 2 * own + (v[i + 1] as number)) -
            2 * CALM * own +
            WEIGHT * PARTS * push * load);
    }
    if (held > 0) v[held] = 0;
    for (let i = 1; i < PARTS; i++) u[i] = (u[i] as number) + (v[i] as number) * dt;
    if (held > 0) u[held] = (u[held] as number) * Math.exp(-40 * dt);

    // The coin itself.
    coin.vy += (gravity - push) * dt;
    coin.y += coin.vy * dt;
    if (coin.on) {
      const wall = [size.r + 6, size.width - size.r - 6] as const;
      const goes = homing();
      const back = goes ? clamp((home - coin.x) * 0.011 - coin.vx * 0.0032, -0.3, 0.3) : 0;
      const next = roll(
        { x: coin.x, v: coin.vx },
        // Into a fold it hurries: on a wide screen the way there is long and hardly steep.
        goes ? back : slope(coin.x) * (hold ? 1 + size.width / 900 : 1),
        dt,
        wall,
        goes ? 0.004 : STICK / 4,
      );
      coin.angle += (next.x - coin.x) / size.r;
      coin.x = next.x;
      coin.vx = next.v;
      if (goes) coin.angle -= crooked() * (1 - Math.exp(-3 * dt));
    } else {
      coin.x = clamp(coin.x + coin.vx * dt, size.r, size.width - size.r);
      coin.angle -= crooked() * (1 - Math.exp(-6 * dt));
    }
    if (toss) {
      toss.t += dt;
      const k = clamp(toss.t / toss.long);
      const far = lerp(k, smooth(k), 0.35);
      coin.flip = lerp(...toss.flip, far);
      coin.spin = lerp(...toss.spin, smooth(k));
      if (k === 1) toss = null;
    } else if (hold) coin.spin += TOP * clamp(hold.deep / size.deep) ** 2 * dt;
    else if (coin.spin) coin.spin = lerp(coin.spin, Math.round(coin.spin / WHOLE) * WHOLE, 6 * dt);
    coin.press *= Math.exp(-11 * dt);
  };

  return {
    coin,
    line,
    seat,
    get bend() {
      return bend.now;
    },
    get held() {
      return hold;
    },
    /** Nothing moves any more. */
    get still() {
      return quiet > 0.25;
    },
    size(next: Size) {
      size = next;
      gravity = (8 * next.high) / FLIGHT ** 2;
      waves = clamp((2 * next.high) / (FLIGHT * next.deep), 2.5, 9);
    },
    /** Lays the coin on the line, upright, or lets it fall from above. */
    put(x: number, lift = 0) {
      home = x;
      Object.assign(coin, { x, y: seat(x) - lift, vx: 0, vy: 0, on: !lift });
      Object.assign(coin, { angle: 0, spin: 0, press: 0 });
      quiet = 0;
    },
    /** Where the coin has its place from now on. */
    home(x: number) {
      home = x;
      quiet = 0;
    },
    /** The resting shape: 0 flat, or a smile this deep. At once, or on the way there. */
    shape(deep: number, now = false) {
      bend.to = deep;
      if (now) Object.assign(bend, { now: deep, speed: 0 });
      quiet = 0;
    },
    /** Every wave dies at once. */
    calm() {
      u.fill(0);
      v.fill(0);
      hold = null;
      aim = null;
      toss = null;
    },
    /** Holds the line `deep` px down at `x`. */
    hold(x: number, deep: number) {
      hold = { at: clamp(x / size.width, 0.02, 0.98), deep };
      quiet = 0;
    },
    /** Lets the line go; the coin flies where the aim says, if there is one. */
    release(next: Aim | null) {
      if (hold)
        for (let i = 1; i < PARTS; i++)
          u[i] = (u[i] as number) + hold.deep * tent(i / PARTS, hold.at);
      hold = null;
      aim = next;
      late = 0;
      quiet = 0;
    },
    /** A finger runs over the string: a small wave starts there. */
    flick(x: number, speed: number) {
      const at = Math.round(clamp(x / size.width, 0.06, 0.94) * PARTS);
      for (let i = -2; i <= 2; i++)
        v[at + i] = (v[at + i] as number) + speed * (1 - Math.abs(i) / 3);
      quiet = 0;
    },
    /** A flick from below: a hop this high. */
    hop(height: number) {
      if (!coin.on) return;
      coin.vy = -Math.sqrt(2 * gravity * height);
      coin.y = seat(coin.x) - 0.7;
      coin.on = false;
      quiet = 0;
    },
    /** The phone leans: how steep the line is because of it. */
    lean(next: number) {
      tilt = next;
      if (!homing() || Math.abs(home - coin.x) > 1) quiet = 0;
    },
    step(dt: number) {
      rest = Math.min(0.05, rest + dt);
      const [x, y] = [coin.x, coin.y];
      while (rest >= STEP) {
        step(STEP);
        rest -= STEP;
      }
      let most = 0;
      for (let i = 0; i <= PARTS; i++) most = Math.max(most, Math.abs(v[i] as number));
      const moves =
        most > 6 ||
        Math.abs(bend.speed) > 3 ||
        Math.abs(bend.to - bend.now) > 0.2 ||
        Math.hypot(coin.x - x, coin.y - y) > 0.03 ||
        toss !== null ||
        hold !== null ||
        coin.press > 0.004;
      quiet = moves ? 0 : quiet + dt;
    },
  };
}
