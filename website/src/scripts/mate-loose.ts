/**
 * The smiley out of its form (see mate.ts). Its layer becomes a popover, so it lies over everything,
 * the open form included, and no edge of the form holds it back. Two ways to be out there:
 *
 * - chase: a pointer leaves the form. It jumps out and runs after it wherever on the page it goes,
 *   looks at it, reaches for it with the nearer hand and begs; its bubble goes to the side that has
 *   room. A pointer that has gone from the window is looked for at the edge where it went.
 * - hold: on a phone a finger pulls the sheet of the form down. It stands on the upper edge of the
 *   sheet, holds on to it with both hands, is squeezed while the gap is low and stretched when the
 *   pull is strong.
 *
 * Nothing here takes a click: whoever wants to leave, leaves.
 */
import { type Beside, besidePointer } from "../lib/chase";
import type { Box, Side, Size, Spot } from "../lib/room";
import { clamp } from "./motion";

const SPRING = 165; // how hard the place beside the pointer pulls it
const DAMP = 17; // and how soon it settles there
const SWING = { spring: 240, damp: 23 }; // the bubble hangs on it a little looser
const ROOM = 24; // px between the pointer and the smiley
const ARMS = 1.16; // it is this much wider with a hand stretched out
const RIM = 8; // px they keep from the edge of the window
const STEP = 46; // px of way in one hop
const LEAN = 0.011; // degrees of lean for a px/s of speed
const EDGE = 14; // px between the smiley on the sheet and the side of the screen
const BURST = 27; // px the points of a shout reach out of its box

/** What it is made of; all of it belongs to mate.ts. */
export interface Parts {
  layer: HTMLElement;
  el: HTMLElement;
  say: HTMLElement;
  look: readonly SVGGElement[];
  /** The size of the smiley at scale 1. */
  size: Size;
  between: number;
  /** The size of the bubble with the reach of its ink. */
  bubble: () => Size;
  /** Draws the bubble for a side, its tail towards the smiley. */
  draw: (side: Side) => void;
}

export interface Loose {
  readonly on: () => boolean;
  /** Up to a pointer at `at`, after it when it moves on. `gone`: it has left the window there. `keep`:
   * px around the pointer that stay free for something under it. */
  chase: (at: Spot, gone: boolean, keep?: number) => void;
  /** On the edge of a sheet that has been pulled `y` px down; `strain` 0..1 is how near it is to
   * giving way, `finger` what it looks at. */
  hold: (y: number, strain: number, finger: Spot) => void;
  /** px that words may take beside it while it holds the sheet. */
  beside: () => number;
  /** The words have changed: find room for them again. */
  reword: () => void;
  /** Runs to its place in the form (all of it on the screen, the middles of both), then `done`. */
  bring: (who: Spot, k: number, bubble: Spot | null, done: () => void) => void;
  /** Back under the form, wherever it is. */
  home: () => void;
}

/** Popovers are what carries it over the open form; without them it stays inside. */
export const canRun = () => "showPopover" in HTMLElement.prototype;

export function makeLoose(parts: Parts): Loose {
  const { layer, el, say, look, size } = parts;
  let out = false;
  let frame = 0;
  let last = 0;

  // The middle of the smiley and of its bubble, and how fast they go.
  const me = { x: 0, y: 0, vx: 0, vy: 0, k: 1, tilt: 0, way: 0, hop: 0 };
  const words = { x: 0, y: 0, vx: 0, vy: 0 };
  let pointer: Spot = { x: 0, y: 0 };
  let lost = false;
  let room = ROOM;
  let goal: Beside | null = null;
  let side: Side | null = null;
  let stale = true;
  /** On its way home: to a fixed place, at the size it has there. */
  let homing: { k: number; done: () => void } | null = null;

  /** Its size on the edge of the sheet. */
  const held = () => {
    const k = clamp(innerWidth / 440, 0.72, 1);
    return { k, w: size.w * k, h: size.h * k };
  };
  const full = () => clamp(Math.min(innerWidth, innerHeight) / 640, 0.85, 1.4);
  const view = (): Box => ({ l: RIM, t: RIM, r: innerWidth - RIM, b: innerHeight - RIM });

  const rise = () => {
    if (out) return;
    out = true;
    const was = el.getBoundingClientRect();
    layer.popover = "manual";
    layer.showPopover();
    layer.classList.add("loose");
    Object.assign(me, {
      x: was.left + was.width / 2,
      y: was.top + was.height / 2,
      vx: 0,
      vy: 0,
      k: was.width / size.w || 0.8,
      tilt: 0,
      hop: 0,
    });
    goal = side = null;
    homing = null;
    stale = true;
  };

  const eyes = (at: Spot, from: Spot) => {
    const a = Math.atan2(at.y - from.y, at.x - from.x);
    const turn = `translate(${(Math.cos(a) * 2.5).toFixed(1)}px, ${(Math.sin(a) * 3.1).toFixed(1)}px)`;
    look.forEach((l) => {
      if (l.style.transform !== turn) l.style.transform = turn;
    });
    return a;
  };

  const put = () => {
    const { x, y, k, tilt, hop } = me;
    el.style.transform = `translate(${x.toFixed(1)}px, ${(y - hop).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${k.toFixed(3)}) translate(${-size.w / 2}px, ${-size.h / 2}px)`;
    say.style.translate = `${words.x.toFixed(1)}px ${words.y.toFixed(1)}px`;
    if (homing) return;
    const a = eyes(pointer, me);
    const right = Math.cos(a) >= 0;
    el.classList.toggle("reach-right", right);
    el.classList.toggle("reach-left", !right);
    el.style.setProperty("--rx", Math.cos(a).toFixed(2));
    el.style.setProperty("--ry", Math.sin(a).toFixed(2));
  };

  /** Where it should stand now. The bubble is placed by its upper left corner. */
  const aim = () => {
    stale = false;
    const k = full();
    const who = { w: size.w * k * ARMS, h: size.h * k };
    const bubble = parts.bubble();
    goal = besidePointer(view(), who, bubble, parts.between, pointer, lost ? 2 : room, me, side);
    const first = side === null;
    if (goal.side !== side) {
      side = goal.side;
      parts.draw(side);
      if (first) Object.assign(words, { x: me.x - say.offsetWidth / 2, y: me.y, vx: 0, vy: 0 });
      else say.animate([{ scale: 0.72 }, { scale: 1 }], { duration: 220, easing: "ease-out" });
    }
  };

  const tick = (now: number) => {
    frame = 0;
    if (!out) return;
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (!homing && (stale || !goal)) aim();
    if (!goal) return;
    const k = homing?.k ?? full();
    const pull = (
      body: { x: number; y: number; vx: number; vy: number },
      to: Spot,
      s: number,
      d: number,
    ) => {
      body.vx += ((to.x - body.x) * s - body.vx * d) * dt;
      body.vy += ((to.y - body.y) * s - body.vy * d) * dt;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    };
    pull(me, goal.who, SPRING, DAMP);
    // The bubble keeps its place beside the smiley, not beside the goal: the two run together.
    const beside = {
      x: goal.bubble.x - goal.who.x + me.x - say.offsetWidth / 2,
      y: goal.bubble.y - goal.who.y + me.y - say.offsetHeight / 2,
    };
    pull(words, beside, SWING.spring, SWING.damp);
    me.k += (k - me.k) * (1 - Math.exp(-dt * 9));
    const speed = Math.hypot(me.vx, me.vy);
    me.way += speed * dt;
    const high = Math.abs(Math.sin((me.way / STEP) * Math.PI)) * Math.min(13, speed * 0.016);
    me.hop += (high - me.hop) * (1 - Math.exp(-dt * 26));
    me.tilt += (clamp(me.vx * LEAN, -14, 14) - me.tilt) * (1 - Math.exp(-dt * 12));
    put();
    // Coming home it need not be so exact: the form takes over the last few pixels.
    const near = homing ? 2.5 : 0.6;
    const rest =
      speed < near * 6 &&
      me.hop < near * 0.4 &&
      Math.abs(k - me.k) < 0.01 &&
      Math.hypot(goal.who.x - me.x, goal.who.y - me.y) < near &&
      Math.hypot(beside.x - words.x, beside.y - words.y) < near;
    if (!rest) frame = requestAnimationFrame(tick);
    else {
      last = 0;
      homing?.done();
    }
  };
  const run = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };
  addEventListener("resize", () => {
    if (!out || !goal) return;
    stale = true;
    run();
  });

  return {
    on: () => out,
    chase(at, gone, keep = 0) {
      rise();
      homing = null;
      pointer = at;
      lost = gone;
      room = Math.max(ROOM, keep);
      stale = true;
      run();
    },
    hold(y, strain, finger) {
      rise();
      const rtl = document.documentElement.dir === "rtl";
      const { k, w, h } = held();
      const x = rtl ? innerWidth - EDGE - w / 2 : EDGE + w / 2;
      // Wedged between the top of the screen and the sheet: low and wide at first, then itself, and
      // long and thin when the sheet is about to be gone.
      const squeeze = clamp((y - 4) / h, 0.06, 1);
      const tall = squeeze * (1 + 0.17 * strain);
      const broad = 1 + (1 - squeeze) * 0.38 - 0.08 * strain;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(k * broad).toFixed(3)}, ${(k * tall).toFixed(3)}) translate(${-size.w / 2}px, ${-size.h}px)`;
      eyes(finger, { x, y: y - h / 2 });
      // The cry comes as soon as it has a little room; its lower points may reach over the sheet.
      const shown = say.classList.contains("here");
      if (y > (shown ? 72 : 92)) {
        const bubble = parts.bubble();
        const turn: Side = rtl ? "left" : "right";
        if (side !== turn) parts.draw((side = turn));
        const left = rtl ? x - w / 2 - parts.between - bubble.w : x + w / 2 + parts.between;
        const top = Math.max(-8, y - h * 0.62 - bubble.h / 2);
        say.style.translate = `${(left + (bubble.w - say.offsetWidth) / 2).toFixed(1)}px ${(top + (bubble.h - say.offsetHeight) / 2).toFixed(1)}px`;
        say.classList.add("here");
      } else say.classList.remove("here");
    },
    beside: () => innerWidth - EDGE - held().w - parts.between - 18 - 2 * BURST,
    reword() {
      if (!out) return;
      side = null;
      stale = true;
      if (goal) run();
    },
    bring(who, k, bubble, done) {
      if (!out) return;
      homing = { k, done };
      goal = { who, bubble: bubble ?? who, side: "above" };
      side = null;
      el.classList.remove("reach-left", "reach-right");
      // A new word starts where it will stand: it has no way behind it.
      if (bubble)
        Object.assign(words, {
          x: bubble.x - who.x + me.x - say.offsetWidth / 2,
          y: bubble.y - who.y + me.y - say.offsetHeight / 2,
          vx: me.vx,
          vy: me.vy,
        });
      run();
    },
    home() {
      if (!out) return;
      out = false;
      cancelAnimationFrame(frame);
      frame = last = 0;
      goal = side = null;
      homing = null;
      layer.hidePopover();
      layer.removeAttribute("popover");
      layer.classList.remove("loose");
      el.classList.remove("reach-left", "reach-right");
    },
  };
}
