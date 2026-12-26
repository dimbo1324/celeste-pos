/**
 * The first screen as a slingshot: a stretched line and a coin on it. The coin is a body of its own: it
 * rolls where the line goes down, a fold throws it to the side it is steep to, it turns over in the
 * air, comes back from the walls, lands along the slope and is thrown again, lower each time. It has
 * no place of its own: on a flat line it lies where it stopped, in a smile it finds the lowest point.
 * Only numbers here; src/scripts/hero.ts holds the line and the coin and draws the result.
 */
import { clamp, easeOut, lerp, smooth, smoothSpan } from "../scripts/motion.ts";
import { stringed } from "./string.ts";

/** One step of time in seconds: fine enough for the fastest wave. */
const STEP = 1 / 600;
/** The weight of the coin against that of the string. */
const WEIGHT = 0.1;
/** The string under the coin gives in like a stiff spring. */
const STIFF = (2 * Math.PI * 22) ** 2;
const SOFT = 2 * 0.42 * 2 * Math.PI * 22;
/** How long a full throw stays in the air, seconds: the pull of the earth follows from it. */
const FLIGHT = 1.15;
/** Turns in a second while the coin is in the air, and the shortest flight that has any. */
const TURNS = 2.3;
const FLAT = 0.42;
/** The share of its speed that the line and a wall give back to the coin. */
const GIVES = 0.5;
const WALL = 0.62;
/** What a rolling coin loses on a flat line and in a smile: a share of its speed in a second, and px/s². */
const FLAT_LOSS = [0.5, 26] as const;
const BOWL_LOSS = [1.15, 5] as const;
/** px/s that are no movement, and the slope it takes to set a resting coin going. */
const CREEP = 7;
const LIES = 0.004;
/** The bead in the middle of the flat line is a bump: no coin comes to rest on it. */
const BUMP = 0.05;
/** How fast the coin spins on its edge, like a top, while the line under it is held; radians a second. */
const TOP = 15;
/** A spin slower than this ends: the coin rocks to and fro until it faces the visitor. */
const TIRED = 4;
/** The hand holds the coin like a short rubber band. */
const GRIP = (2 * Math.PI * 9) ** 2;
const GRIP_SOFT = 2 * 0.85 * 2 * Math.PI * 9;

const WHOLE = 2 * Math.PI;

export interface Size {
  /** The width of the stage and how low the flat line lies, px. */
  readonly width: number;
  readonly level: number;
  /** The radius of the coin. */
  readonly r: number;
  /** A full pull, px, and how high it throws the coin. */
  readonly deep: number;
  readonly high: number;
  /** The radius of the bead in the middle of the flat line. */
  readonly bead?: number;
}

/** What a throw has to come to: how high it goes and what catches the coin. */
export interface Aim {
  readonly low: number;
  readonly high: number;
  /** The side that is seen at the end: 0 the price, 1 the tick. */
  readonly side: 0 | 1;
  /** The shape the line takes to catch the coin, once it has thrown it: 0 flat, or a smile this deep. */
  readonly deep: number;
  /** A push to the side, px/s, on top of what the slope of the line gives. */
  readonly aside?: number;
}

/** What the coin has run into, and how fast, px/s. */
export type Hit = (what: "line" | "wall", speed: number) => void;

/** A hand is never level: a phone that leans less than this, about four degrees, does not count. */
export const LEVEL = 0.07;
/** A tilt in degrees as the slope of a line on the screen. Beyond 50° it is as steep as it gets. */
export const slopeOf = (degrees: number): number =>
  Math.tan((clamp(degrees, -50, 50) * Math.PI) / 180);

export function sling(hit: Hit = () => {}) {
  let size: Size = { width: 1, level: 0, r: 1, deep: 1, high: 1 };
  let gravity = 1;
  const string = stringed();
  const { line } = string;
  const coin = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    /** On the line, or in the air. */
    on: true,
    /** Rolled this far, radians, and how fast. */
    angle: 0,
    turn: 0,
    /** Tossed this far, radians: 0 shows the price, half a turn the tick. */
    flip: 0,
    /** Spun on its edge this far, radians, and how fast. */
    spin: 0,
    whirl: 0,
  };
  /** The side that is seen when the coin lies still. */
  let side: 0 | 1 = 0;
  let aim: Aim | null = null;
  let toss: {
    flip: number;
    to: number;
    spin: number;
    end: number;
    t: number;
    long: number;
  } | null = null;
  let hand: { x: number; y: number } | null = null;
  let fell = 0; // the speed it came down with
  let tilt = 0;
  let rest = 0; // time that did not make a whole step
  let quiet = 0; // seconds without movement
  let late = 0; // seconds since the line was let go

  /** Where the middle of the coin is when it lies on the line, in a fold of it as well. */
  const seat = (x: number) => {
    let y = Infinity;
    for (let i = -6; i <= 6; i++) {
      const dx = (i / 6.5) * size.r;
      y = Math.min(y, line(x + dx) - Math.sqrt(size.r ** 2 - dx ** 2));
    }
    return y;
  };
  /** How steep it is under the coin: the line, the bead on it, and the hand that leans the phone. */
  const slope = () => {
    const own = clamp(string.slope(coin.x, size.r), -1.3, 1.3) + tilt;
    const away = coin.x - size.width / 2;
    const reach = size.r + (size.bead ?? 0);
    if (!size.bead || string.held || string.bend > 1 || Math.abs(away) >= reach) return own;
    return own + (away < 0 ? -1 : 1) * BUMP * (1 - Math.abs(away) / reach);
  };
  const walls = () => [size.r + 4, size.width - size.r - 4] as const;
  /** The speed that takes it this high. */
  const speedFor = (height: number) => Math.sqrt(2 * gravity * Math.max(0, height));

  /** How long the coin will be in the air: it comes down on the shape the line will have. */
  const airtime = () => {
    let long = 0;
    for (let i = 0; i < 3; i++) {
      const down = string.rest(clamp(coin.x + coin.vx * long, ...walls())) - size.r - coin.y;
      long = (Math.sqrt(Math.max(0, coin.vy ** 2 + 2 * gravity * down)) - coin.vy) / gravity;
    }
    return long;
  };
  /** The coin is in the air: how often it turns over there follows from how long it will take. */
  const fly = () => {
    coin.on = false;
    const long = airtime();
    const over = Math.round(coin.flip / Math.PI) % 2 !== 0;
    const half = over === (side === 1) ? 0 : 1;
    const turns = long < FLAT ? 0 : Math.max(half ? 0 : 1, Math.round(long * TURNS - half / 2));
    const way = coin.vx < 0 ? -1 : 1;
    const flip = Math.round(coin.flip / Math.PI) * Math.PI;
    // A coin that spins like a top does so in the air as well, and faces the visitor when it is down.
    const whirls = long > FLAT && Math.abs(coin.whirl) > TIRED;
    const spins = Math.max(1, Math.round((Math.abs(coin.whirl) * long * 0.45) / WHOLE));
    const from = Math.round(coin.spin / WHOLE);
    toss = {
      flip: coin.flip,
      to: flip + way * (turns * WHOLE + half * Math.PI),
      spin: coin.spin,
      end: whirls ? (from + Math.sign(coin.whirl) * spins) * WHOLE : from * WHOLE,
      t: 0,
      long: Math.max(0.12, long * 0.98),
    };
    coin.whirl = 0;
  };

  /** The line has thrown the coin. A fold is not level under it: that is where it flies to. */
  const leave = () => {
    if (aim) {
      const { low, high, deep, aside = 0 } = aim;
      side = aim.side;
      aim = null;
      // After the deepest pull it leaves while the line is still far below its place: that way counts too.
      const sunk = Math.max(0, coin.y - (size.level - size.r));
      const steep = clamp(string.slope(coin.x, size.r * 1.6), -0.42, 0.42);
      coin.vy = -clamp(-coin.vy, speedFor(low + sunk), speedFor(high + sunk));
      coin.vx += -coin.vy * steep * clamp(size.width / 560, 0.8, 2.4) + aside;
      string.shape(deep);
    }
    fly();
  };

  /** The coin has come down on the line. */
  const land = () => {
    const steep = slope();
    fell = Math.max(0, (coin.vy - steep * coin.vx) / Math.hypot(1, steep));
    coin.on = true;
    // The line grips it: a coin that turns is thrown to the side, one that slides begins to turn.
    const slip = coin.vx - coin.turn * size.r;
    coin.vx -= slip / 3;
    coin.turn += (slip * 2) / 3 / size.r;
    hit("line", fell);
  };

  const push = (dt: number) => {
    const into = coin.y - seat(coin.x);
    if (into <= 0) {
      if (coin.on && into < -0.6 && coin.vy < -60) leave();
      return 0;
    }
    const force = Math.max(0, STIFF * into + SOFT * (coin.vy - string.speed(coin.x)));
    if (!coin.on) land();
    // At its lowest the line gives back a part of the speed, along its slope: thrown again, lower.
    if (fell > 130 && coin.vy < 40) {
      coin.vy = -GIVES * fell;
      coin.vx += GIVES * fell * slope();
      fell = 0;
    }
    string.press(coin.x, size.r, WEIGHT * force);
    coin.vx += force * slope() * (string.held ? 1 + size.width / 900 : 1) * dt;
    return force;
  };

  const ride = (dt: number) => {
    const steep = slope();
    const [share, drag] = string.bend > 1 && !string.held ? BOWL_LOSS : FLAT_LOSS;
    coin.vx *= Math.exp(-share * dt);
    coin.vx -= Math.sign(coin.vx) * Math.min(Math.abs(coin.vx), drag * dt);
    if (Math.abs(coin.vx) < CREEP && Math.abs(steep) < LIES) coin.vx = 0;
    // It rolls while it is fast; slow, it rocks until the price stands upright.
    const rolls = smoothSpan(30, 120, Math.abs(coin.vx));
    coin.turn += (coin.vx / size.r - coin.turn) * (1 - Math.exp(-26 * rolls * dt));
    coin.turn += (1 - rolls) * (-62 * Math.sin(coin.angle) - 4.4 * coin.turn) * dt;
  };

  const bounce = () => {
    const [min, max] = walls();
    if (coin.x >= min && coin.x <= max) return;
    const speed = Math.abs(coin.vx);
    coin.x = clamp(coin.x, min, max);
    coin.vx *= -WALL;
    if (coin.on && Math.abs(coin.vx) < 24) coin.vx = 0;
    if (!coin.on) coin.turn = coin.turn * -0.4 + (coin.vy / size.r) * 0.25 * Math.sign(coin.vx);
    if (speed > 60) hit("wall", speed);
  };

  const twirl = (dt: number) => {
    const { held } = string;
    if (toss) {
      toss.t += dt;
      const k = clamp(toss.t / toss.long);
      coin.flip = lerp(toss.flip, toss.to, lerp(k, smooth(k), 0.3));
      coin.spin = lerp(toss.spin, toss.end, easeOut(k));
      if (k < 1) return;
      toss = null;
    } else if (held && !hand) {
      coin.whirl = TOP * clamp(held.deep / size.deep) ** 2;
      coin.spin += coin.whirl * dt;
    } else if (Math.abs(coin.whirl) > TIRED) {
      coin.spin += coin.whirl * dt;
      coin.whirl *= Math.exp(-0.95 * dt);
    } else {
      const off = coin.spin - Math.round(coin.spin / WHOLE) * WHOLE;
      coin.whirl += (-95 * off - 4 * coin.whirl) * dt;
      coin.spin += coin.whirl * dt;
      if (Math.abs(off) < 0.003 && Math.abs(coin.whirl) < 0.03) {
        coin.spin -= off;
        coin.whirl = 0;
      }
    }
  };

  const step = (dt: number) => {
    if (hand) {
      const ax = GRIP * (hand.x - coin.x) - GRIP_SOFT * coin.vx;
      coin.vx += ax * dt;
      coin.vy += (GRIP * (hand.y - coin.y) - GRIP_SOFT * coin.vy) * dt;
      // It hangs between two fingers and swings.
      coin.turn += (-120 * Math.sin(coin.angle) - 7 * coin.turn + (ax / size.r) * 0.12) * dt;
      // Pressed on the line it takes the line down with it.
      const deep = coin.y + size.r - string.rest(coin.x);
      if (deep > 0) string.hold(coin.x, deep);
      else string.release();
    } else {
      const force = push(dt);
      // A throw that does not come by itself: the line was let go somewhere else.
      if (aim && (late += dt) > 0.4) {
        coin.y = seat(coin.x) - 1;
        leave();
      }
      coin.vy += (gravity - force) * dt;
      if (coin.on) ride(dt);
    }
    string.step(dt);
    coin.x += coin.vx * dt;
    coin.y += coin.vy * dt;
    coin.angle += coin.turn * dt;
    bounce();
    twirl(dt);
  };

  return {
    coin,
    line,
    seat,
    /** Where the coin would lie at `x` with nobody at the line, and how fast it is after such a fall. */
    lies: (x: number) => string.rest(x) - size.r,
    falls: speedFor,
    get bend() {
      return string.bend;
    },
    get held() {
      return string.held;
    },
    /** The coin is in the hand. */
    get taken() {
      return hand !== null;
    },
    /** How far a throw is on its way, 0..1; 1 when the coin is not on one. */
    get flown() {
      return toss ? clamp(toss.t / toss.long) : 1;
    },
    /** Nothing moves any more. */
    get still() {
      return quiet > 0.25;
    },
    size(next: Size) {
      size = next;
      gravity = (8 * next.high) / FLIGHT ** 2;
      const waves = clamp((2 * next.high) / (FLIGHT * next.deep), 2.5, 9);
      string.size({ width: next.width, level: next.level, waves });
    },
    /** Lays the coin on the line, upright and with this side up, or lets it fall from above. */
    put(x: number, up: 0 | 1, lift = 0, vx = 0) {
      side = up;
      toss = aim = hand = null;
      Object.assign(coin, { x, y: seat(x) - lift, vx, vy: 0, on: !lift, flip: up * Math.PI });
      Object.assign(coin, { angle: 0, turn: 0, spin: 0, whirl: 0 });
      quiet = fell = 0;
    },
    /** The resting shape: 0 flat, or a smile this deep. At once, or on the way there. */
    shape(deep: number, now = false) {
      string.shape(deep, now);
      quiet = 0;
    },
    /** Every wave dies at once. */
    calm() {
      string.calm();
    },
    /** Holds the line `deep` px down at `x`. */
    hold(x: number, deep: number) {
      string.hold(x, deep);
      quiet = 0;
    },
    /** Lets the line and the coin go; the line throws the coin as the aim says, if there is one. */
    release(next: Aim | null) {
      string.release();
      const held = hand !== null;
      hand = null;
      aim = next;
      late = quiet = 0;
      // What the hand has carried into the air falls from there.
      if (held) coin.on = next !== null || coin.y > seat(coin.x) - 2;
      if (!coin.on) fly();
    },
    /** Something runs over the string: a small wave starts there. */
    flick(x: number, speed: number) {
      string.flick(x, speed);
      quiet = 0;
    },
    /** A flick from below, on the line or in the air: this high, and to a side with this speed. */
    kick(height: number, vx = 0) {
      coin.vy = -speedFor(height);
      coin.vx += vx;
      if (coin.on) coin.y = seat(coin.x) - 0.7;
      quiet = fell = 0;
      fly();
    },
    /** Which side is seen from the next flight on. */
    turn(up: 0 | 1) {
      side = up;
    },
    /** Struck at its edge the coin spins like a top. */
    whirl(speed: number) {
      coin.whirl = speed;
      quiet = 0;
    },
    /** The hand takes the coin and carries it. */
    carry(x: number, y: number) {
      const [min, max] = walls();
      hand = { x: clamp(x, min, max), y };
      if (toss) coin.flip = toss.to;
      toss = null;
      coin.on = false;
      quiet = fell = 0;
    },
    /** The hand lets the coin go in the air: it flies on as fast as the hand was, px/s. */
    drop(vx = coin.vx, vy = coin.vy) {
      hand = null;
      const most = speedFor(size.high * 1.15);
      coin.vx = clamp(vx, -most * 1.6, most * 1.6);
      coin.vy = clamp(vy, -most, most * 1.4);
      fly();
    },
    /** The phone leans: how steep the line is because of it. */
    lean(next: number) {
      if (Math.abs(next - tilt) > 0.001) quiet = 0;
      tilt = next;
    },
    step(dt: number) {
      rest = Math.min(0.05, rest + dt);
      const { x, y, angle, spin } = coin;
      while (rest >= STEP) {
        step(STEP);
        rest -= STEP;
      }
      const moves =
        string.moves ||
        Math.hypot(coin.x - x, coin.y - y) > 0.03 ||
        Math.abs(coin.angle - angle) + Math.abs(coin.spin - spin) > 0.0006 ||
        toss !== null ||
        hand !== null;
      quiet = moves ? 0 : quiet + dt;
    },
  };
}
