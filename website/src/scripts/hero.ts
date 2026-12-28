/**
 * The first screen: the line is a string you pull like a slingshot, the coin on it is a thing you can play
 * with. It has no place of its own: it lies where it stopped.
 *
 * Night: a flat line, the coin shows a price. Pull the line down anywhere and let go: the coin rolls
 * into the fold, spins, and the line throws it to the side the fold is steep to; it turns over in the
 * air, the line under it bends into a smile and catches it with the tick up, and the day comes. A short
 * pull only makes it hop: "no".
 * The coin itself can be carried off and thrown: it comes back from the walls, pushes the words of the
 * heading aside, and dropped from high enough it presses the line into a smile by its own weight. A tap
 * tosses it, away from the finger, in the air as well; a tap on its edge spins it like a top. A mouse
 * plucks the line, a phone that is tilted rolls the coin, one that is shaken makes it jump.
 * By day all of this works again; a tap on the sun brings the night back. The keyboard, a tap on the
 * bead and "Less motion" get everywhere as well. On a phone a button stands under the words of the day.
 *
 * What moves by itself is src/lib/sling.ts; here is what the hand does, and the drawing.
 */
import { SUN } from "../lib/palette";
import { LEVEL, slopeOf, sling } from "../lib/sling";
import { buzz } from "./buzz";
import { glide } from "./glide";
import {
  animate,
  clamp,
  easeInOut,
  lerp,
  mix,
  reducedMotion,
  smooth,
  smoothSpan,
  touchScreen,
} from "./motion";
import { paintRays } from "./rays";
import { makeSparks } from "./sparks";
import { makeWords } from "./words";

const INK = "#12123F";
const BLUE = "#2E8BFF";
const KEY = "celeste-hero";
const FOOT = 34; // px at the bottom of a phone that belong to the line of the scroll
const EDGE = { touch: 24, mouse: 42 }; // the same under the bare words; a computer blurs the page there
const LEAD = 450; // ms after the day has come before the page leads on to the button
const NEAR = 34; // px from the line at which a hand can take hold of it
const LEAST = 0.22; // of the depth of the smile: a shorter pull says "no"
const HEAVY = 0.5; // of the highest throw: a coin that falls further presses the line into a smile
const BEAD = 15; // the radius of the dot in the middle of the line
const RESTLESS = 6500; // ms of stillness after which the coin does something by itself
const ACTS = 4; // so many times, then it lies still
const HOLDS = 130; // ms: a finger that rests on the coin so long wants the coin, not the page
const WAITS = 120; // ms between the last move of the hand and its letting go: longer, and it does not throw
const SHAKE = 13; // m/s² of a phone that is shaken

/** Night, the line or the coin in the hand, the coin on its way, day. */
type State = "night" | "drag" | "air" | "day";
type Time = "night" | "day";
/** What the line of small text under the coin says. */
type Say = "pull" | "play" | "harder";

const either = () => (Math.random() < 0.5 ? -1 : 1);
const between = (a: number, b: number) => lerp(a, b, Math.random());

export function initHero(root: HTMLElement): void {
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel) as T;
  const stage = q<HTMLElement>("[data-stage]");
  const scene = q<SVGSVGElement>("[data-scene]");
  const line = q<SVGPathElement>("[data-line]");
  const ground = q<SVGPathElement>("[data-ground]");
  const coin = q<HTMLButtonElement>("[data-coin]");
  const body = q<HTMLElement>("[data-coin-body]");
  const glow = q<HTMLElement>("[data-glow]");
  const hint = q<HTMLElement>("[data-hint]");
  const paid = q<HTMLElement>("[data-paid]");
  const own = q<HTMLAnchorElement>("[data-hero-own]");
  const handle = q<HTMLButtonElement>("[data-handle]");
  const strip = q<HTMLElement>("[data-strip]");
  const announce = q<HTMLElement>("[data-announce]");
  const [dusk, noon, stars] = [
    q<HTMLElement>("[data-dusk]"),
    q<HTMLElement>("[data-dayfall]"),
    q<HTMLElement>("[data-stars]"),
  ];
  const [light, dim] = ["[data-light]", "[data-dim]"].map((sel) => [
    ...root.querySelectorAll<HTMLElement>(sel),
  ]) as [HTMLElement[], HTMLElement[]];
  const html = document.documentElement;
  const reduce = reducedMotion();
  const touch = touchScreen();
  const dark = () => html.dataset.theme === "dark";
  const sparks = makeSparks(q<HTMLCanvasElement>("[data-sparks]"), touch);
  const words = reduce ? null : makeWords([...root.querySelectorAll<HTMLElement>("h1 .hl > span")]);

  // Geometry of the stage, in CSS pixels.
  let W = 1;
  let H = 1;
  let y0 = 0; // the flat line
  let dF = 1; // how deep the smile is
  let r = 40;
  let high = 1; // how far up the coin may fly
  let up = 0; // the stage begins so far under the top of the first screen
  let thick = 8; // the line

  let state: State = html.dataset.hero === "day" ? "day" : "night";
  /** What the coin is on its way to. */
  let next: Time = state === "day" ? "day" : "night";
  /** Where it lies at night, 0..1: on either side, never twice in a row on the same one. */
  let side = either();
  const place = () => {
    side = -side;
    return 0.5 + side * between(0.17, 0.32);
  };

  let struck: { what: "line" | "wall"; speed: number }[] = [];
  const it = sling((what, speed) => struck.push({ what, speed }));

  /** How far the picture is, 0 to 1, and where it goes. */
  const look = { day: 0, paid: 0, hint: 1, handle: 1 };
  const goal = { ...look };
  const PACE = { day: 0.62, paid: 4, hint: 4, handle: 6 }; // a second
  const lookAt = (time: Time) =>
    Object.assign(
      goal,
      time === "day"
        ? { day: 1, paid: 1, hint: 0, handle: 0 }
        : { day: 0, paid: 0, hint: 1, handle: 1 },
    );

  /** Everything stands where it belongs, at once. */
  const settle = (time: Time, at = place()) => {
    it.calm();
    it.shape(time === "day" ? dF : 0, true);
    it.put(time === "day" ? W / 2 : W * at, time === "day" ? 1 : 0);
    Object.assign(look, lookAt(time));
  };

  const measure = () => {
    W = Math.max(1, stage.clientWidth);
    H = Math.max(1, stage.clientHeight);
    y0 = Math.round(H * 0.28);
    dF = Math.min(H * 0.41, W * 0.19);
    r = coin.offsetWidth / 2 || 40;
    const box = stage.getBoundingClientRect();
    up = box.top - root.getBoundingClientRect().top;
    const button = own.offsetHeight;
    // What stands under the deepest point of the smile: the words, on a phone the button as well, and
    // the line of the scroll.
    const gapUnder = r * (button ? 0.45 : 0.5);
    const below =
      gapUnder +
      paid.offsetHeight +
      (button ? 12 + button + FOOT : touch ? EDGE.touch : EDGE.mouse);
    // The first screen is as high as the least height of the whole part, 100svh.
    const fold = parseFloat(getComputedStyle(root).minHeight) || innerHeight;
    const seen = Math.min(H, fold - up);
    if (button) {
      // The coin on the straight line keeps off the text above the stage.
      const air = parseFloat(getComputedStyle(stage).marginTop) || 0;
      y0 = Math.round(clamp(H - below - dF, 2 * r - air + 8, y0));
    }
    // Where that is too much for a low window the smile is shallower, and all of it is seen.
    dF = clamp(seen - y0 - below, H * (button ? 0.2 : 0.27), dF);
    line.style.strokeWidth = "";
    thick = parseFloat(getComputedStyle(line).strokeWidth) || 8;
    high = clamp((box.top + scrollY + y0 - 2 * r - 16) * 0.86, r * 2.5, innerHeight * 0.62);
    it.size({ width: W, level: y0, r, deep: dF * 1.2, high, bead: BEAD });
    sparks.size(W, root.clientHeight, up);
    words?.measure(box);
    scene.setAttribute("viewBox", `0 0 ${W} ${H}`);
    hint.style.top = `${y0 + 28}px`;
    paid.style.top = `${y0 + dF + gapUnder}px`;
    if (button) own.style.top = `${y0 + dF + gapUnder + paid.offsetHeight + 12}px`;
    strip.style.top = `${y0 - NEAR}px`;
    strip.style.height = `${dF + 2 * NEAR}px`;
  };

  let flash = 0; // how much brighter the sun is for a moment
  let lit = ""; // the light on the coin as it was drawn last

  const render = () => {
    const n = touch ? 48 : 80;
    let d = "";
    for (let i = 0; i <= n; i++) {
      // A little past both edges, so the round caps never show.
      const x = -12 + (i / n) * (W + 24);
      d += `${i ? "L" : "M"}${x.toFixed(1)} ${it.line(x).toFixed(2)}`;
    }
    line.setAttribute("d", d);
    ground.setAttribute("d", `${d} L${W + 12} ${H + 4} L-12 ${H + 4}Z`);
    // A band that is stretched gets thinner.
    const pull = clamp((it.held?.deep ?? 0) / (dF * 1.35));
    line.style.strokeWidth = `${(thick * (1 - 0.34 * pull)).toFixed(2)}px`;

    const day = state === "drag" ? look.day : smooth(look.day);
    const isDark = dark();
    // Straight to the three that need it: a variable of the whole screen would be worked out for every
    // star on every frame.
    dusk.style.opacity = clamp(day * 2).toFixed(3);
    noon.style.opacity = (isDark ? day : clamp(day * 2 - 1)).toFixed(3);
    stars.style.opacity = clamp(1 - day * 1.6).toFixed(3);
    root.style.color = isDark ? "#FFFFFF" : mix("#FFFFFF", INK, smoothSpan(0.62, 0.9, day));
    line.style.stroke = mix("#FFFFFF", isDark ? SUN : BLUE, smoothSpan(0.5, 1, day));
    ground.style.fill = isDark
      ? mix("#080C30", "#0A0E2E", day)
      : mix(mix("#080C30", "#3D3B86", smoothSpan(0, 0.5, day)), "#FFFFFF", smoothSpan(0.5, 1, day));

    const { x, y, angle, flip, spin } = it.coin;
    // At the top of a great throw it is nearer to the visitor.
    const near = state === "air" ? 1 + 0.17 * Math.sin(Math.PI * it.flown) : 1;
    coin.style.transform = `translate(${(x - r).toFixed(1)}px, ${(y - r).toFixed(1)}px) scale(${near.toFixed(3)})`;
    body.style.transform = `rotateY(${spin.toFixed(3)}rad) rotateX(${flip.toFixed(3)}rad) rotateZ(${angle.toFixed(3)}rad)`;
    // The light comes from above: a face that turns up shines, one that turns down gets darker.
    const face = Math.sign(Math.cos(flip) * Math.cos(spin)) || 1;
    const shine = face * (Math.sin(flip) * Math.cos(spin) * 0.8 + Math.sin(spin) * 0.6);
    if (shine.toFixed(2) !== lit) {
      lit = shine.toFixed(2);
      // Straight to them: a variable of the coin would be worked out for every part of it.
      for (const el of light) el.style.opacity = (clamp(shine) * 0.95).toFixed(3);
      for (const el of dim) el.style.opacity = (clamp(-shine) * 0.5).toFixed(3);
    }
    coin.classList.toggle("turns", Math.abs(Math.sin(flip)) + Math.abs(Math.sin(spin)) > 0.01);
    const dawn = smoothSpan(0.3, 1, day);
    glow.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(lerp(0.45, 1, dawn) + 0.3 * flash).toFixed(3)})`;
    glow.style.opacity = String(dawn * (isDark ? 0.62 : 1));
    hint.style.opacity = String(smooth(look.hint));
    paid.style.opacity = String(smooth(look.paid));
    paid.style.transform = `translateY(${(14 * (1 - look.paid)).toFixed(1)}px)`;
    const at = it.held ? it.held.at * W : W / 2;
    handle.style.transform = `translate(${at.toFixed(1)}px, ${it.line(at).toFixed(1)}px) scale(${look.handle.toFixed(3)})`;
    handle.style.opacity = String(look.handle);
    // The menu listens to it: said only when it changes.
    const top = day > 0.76 ? "sky" : "night";
    if (html.dataset.top !== top) html.dataset.top = top;
  };

  // ---- the small text under the coin ----

  let turn = 0;
  const say = (what: Say, long = 5200) => {
    for (const el of hint.children)
      el.classList.toggle("on", (el as HTMLElement).dataset.say === what);
    clearTimeout(turn);
    if (reduce) return;
    turn = window.setTimeout(() => say(what === "pull" ? "play" : "pull"), long);
  };

  // ---- the clock: it runs while anything moves ----

  let running = false;
  let pull: ((t: number) => void) | null = null; // the pull that plays by itself
  let thrown = false; // the coin falls because somebody let it fall
  let grit = 0;

  /** What the coin has run into since the last frame. */
  const meet = () => {
    const { x, y } = it.coin;
    for (const { what, speed } of struck) {
      const hard = clamp(speed / 1500);
      if (what === "wall") {
        const away = x < W / 2 ? 1 : -1;
        sparks.burst(x - away * r, y, Math.round(3 + hard * 12), 180 + speed * 0.4, [away, -0.4]);
        continue;
      }
      if (speed > 220) {
        sparks.burst(x, it.line(x) - 3, Math.round(hard * 22), 150 + speed * 0.36, [0, -1]);
        sparks.glint(x, hard * 1.2);
      }
      if (state === "air") land();
      else if (state === "night" && thrown && speed > it.falls(high * HEAVY)) sink();
      thrown = false;
    }
    struck = [];
  };

  const wake = () => {
    if (running) return;
    running = true;
    let before = -1;
    animate((t) => {
      const dt = before < 0 ? 1 / 60 : clamp(t - before, 0.001, 0.05);
      before = t;
      pull?.(dt);
      it.step(dt);
      meet();
      let going = false;
      for (const key of ["day", "paid", "hint", "handle"] as const) {
        const away = goal[key] - look[key];
        const most = (state === "drag" ? 9 : PACE[key]) * dt;
        look[key] += clamp(away, -most, most);
        if (look[key] !== goal[key]) going = true;
      }
      flash *= Math.exp(-3.4 * dt);
      if (flash > 0.004) going = true;
      const { x, y, vx, vy, on } = it.coin;
      // A coin that spins in the fold grinds sparks out of the line.
      const deep = it.held && !it.taken ? clamp(it.held.deep / dF) : 0;
      if (deep > 0.3 && on) {
        grit += dt * deep ** 2 * (touch ? 26 : 60);
        for (; grit > 1; grit--)
          sparks.burst(x, y + r, 1, 260 + 420 * deep, [either() * 0.8, -0.75]);
      }
      root.classList.toggle("dawns", state === "drag" || look.day !== goal.day);
      const day = smooth(look.day);
      if (sparks.draw(dt, { x, y, r, vx, vy, on, day, thick, line: it.line })) going = true;
      if (words?.step(dt, x, y, r)) going = true;
      render();
      running = going || !it.still || state === "drag";
      if (!running) restless();
      return running;
    });
  };

  // ---- the day and the night ----

  const setReplay = (on: boolean) => {
    coin.toggleAttribute("data-replay", on);
    coin.setAttribute("aria-label", (on ? coin.dataset.labelReplay : coin.dataset.labelToss) ?? "");
  };
  let keys = false; // the last pull came from the keyboard

  const isDay = () => {
    const again = html.dataset.hero === "day";
    state = "day";
    html.dataset.hero = "day";
    try {
      sessionStorage.setItem(KEY, "day");
    } catch {
      /* private mode: the day just isn't remembered */
    }
    setReplay(true);
    lookAt("day");
    clearTimeout(turn);
    if (again) return;
    announce.textContent = paid.textContent ?? "";
    if (keys) coin.focus({ preventScroll: true });
    // On a low screen the button comes up under its edge: the page leads there, just far enough.
    const hidden = own.offsetHeight ? own.getBoundingClientRect().bottom + 20 - innerHeight : 0;
    if (hidden > 0 && hidden < innerHeight * 0.3) setTimeout(() => glide(hidden), LEAD);
  };
  const isNight = () => {
    state = "night";
    lookAt("night");
    if (keys) handle.focus({ preventScroll: true });
  };
  const forgetDay = () => {
    delete html.dataset.hero;
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* nothing to forget */
    }
    setReplay(false);
    announce.textContent = "";
  };

  /** The coin is back on the line for the first time after a throw. */
  const land = () => {
    if (next === "day") {
      buzz("yes");
      flash = 1;
      root.classList.remove("lands");
      void root.offsetWidth; // so that the rays start anew
      root.classList.add("lands");
      isDay();
    } else {
      isNight();
      say("pull");
    }
  };

  /** Throws the coin: what to, how high at least and at most, and how hard to the side. */
  const shoot = (to: Time, low: number, top: number, aside = 0) => {
    next = to;
    state = "air";
    // The flat line throws and only then bends to catch; a smile throws by falling flat.
    if (to === "night") it.shape(0);
    it.release({
      low: high * low,
      high: high * top,
      side: to === "day" ? 1 : 0,
      deep: to === "day" ? dF : 0,
      aside,
    });
    Object.assign(goal, { day: to === "day" ? 1 : 0, paid: 0, hint: 0, handle: 0 });
    wake();
  };

  /** Dropped from high the coin presses the line into a smile, which throws it once more. */
  const sink = () => {
    keys = false;
    shoot("day", 0.42, 0.7);
  };

  const release = (from: Time, aside = 0) => {
    const deep = it.held?.deep ?? 0;
    // The harder it is pulled, the higher the coin flies.
    if (deep >= dF * LEAST)
      return shoot("day", lerp(0.32, 0.96, clamp(deep / (dF * 1.15)) ** 1.4), 1, aside);
    // Too short: the line falls flat again, the coin hops.
    it.release(null);
    it.kick(clamp(deep * 0.9, 3, r), either() * 26);
    if (from === "day") return isDay();
    buzz("no");
    isNight();
    say("harder", 3200);
  };

  /** The keyboard, a tap or a click on the bead: the same pull, played by itself. */
  const autoPull = (from: Time, fromKeyboard: boolean) => {
    if (state !== from) return;
    keys = fromKeyboard;
    if (reduce) {
      settle("day");
      isDay();
      render();
      return;
    }
    state = "drag";
    Object.assign(goal, { hint: 0 });
    // Never in the very middle: the coin flies to one side or to the other.
    const at = W * (0.5 + either() * between(0.05, 0.14));
    let t = 0;
    pull = (dt) => {
      t += dt;
      const k = easeInOut(clamp(t / 0.85));
      it.hold(lerp(W / 2, at, k), k * dF * 1.24);
      if (from === "night") goal.day = 0.34 * k;
      if (t < 0.95) return;
      pull = null;
      release(from);
    };
    wake();
  };

  const replay = () => {
    if (state !== "day") return;
    keys = document.activeElement === coin;
    forgetDay();
    // Back into the night, to one side or to the other.
    side = -side;
    if (!reduce) return shoot("night", 0.3, 0.62, side * between(0.22, 0.5) * Math.min(W, 1100));
    settle("night");
    isNight();
    render();
  };

  /** A tap on the coin: away from the finger, or round and round when its edge is struck. */
  const toss = (dx = 0) => {
    if (state !== "night") return;
    if (Math.abs(dx) > r * 0.56 && it.coin.on) it.whirl(-Math.sign(dx) * between(22, 30));
    else {
      const aside = dx ? -clamp(dx / r, -1, 1) * 260 : side * between(60, 180);
      it.kick(high * between(0.34, 0.5), aside);
      side = -side;
    }
    buzz("tick");
    wake();
  };

  // ---- the hand ----

  interface Drag {
    id: number;
    /** The coin itself, or the line. */
    coin: boolean;
    x: number;
    y: number;
    t: number;
    /** From the finger to the middle of the coin. */
    dx: number;
    dy: number;
    moved: number;
    from: Time;
    on: Element;
    /** How fast the hand goes, px/s. */
    vx: number;
    vy: number;
    last: { x: number; y: number; t: number };
  }
  let drag: Drag | null = null;
  let suppressClick = false;
  let notch = 0; // how far the line has clicked, like the band of a crossbow
  const local = (e: PointerEvent) => {
    const box = stage.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const pullable = (x: number) => clamp(x, W * 0.08, W * 0.92);

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || drag || (state !== "night" && state !== "day")) return;
    const { x, y } = local(e);
    const on = e.currentTarget as Element;
    if (on === strip && Math.abs(y - it.line(x)) > NEAR) return;
    // A finger may only want to scroll the page: that is told apart below, in `touchmove`.
    if (on === handle || e.pointerType === "mouse") e.preventDefault();
    suppressClick = true;
    drag = {
      ...{ id: e.pointerId, coin: on === coin, x: e.clientX, y: e.clientY, t: performance.now() },
      ...{ dx: it.coin.x - x, dy: it.coin.y - y, moved: 0, from: state, on, vx: 0, vy: 0 },
      last: { x: e.clientX, y: e.clientY, t: e.timeStamp },
    };
    if (reduce) return;
    on.setPointerCapture(e.pointerId);
    state = "drag";
    notch = 0;
    thrown = false;
    clearTimeout(turn);
    root.classList.add("dragging");
    if (drag.coin) it.carry(it.coin.x, it.coin.y);
    else it.hold(pullable(on === handle ? W / 2 : x), 0);
    wake();
  };

  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dy), Math.abs(e.clientX - drag.x));
    if (reduce) return;
    const passed = Math.max(4, e.timeStamp - drag.last.t);
    const { last } = drag;
    drag.vx = lerp(drag.vx, ((e.clientX - last.x) / passed) * 1000, 0.45);
    drag.vy = lerp(drag.vy, ((e.clientY - last.y) / passed) * 1000, 0.45);
    drag.last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    // By day the line hangs low already: it stops above the edge of the screen.
    const max = drag.from === "day" ? clamp(H - y0 - dF - 16, dF * 0.45, dF * 1.35) : dF * 1.35;
    const give = (way: number) => max * (1 - Math.exp(-Math.max(0, way) / max));
    const { x, y } = local(e);
    if (drag.coin) {
      if (drag.moved < 4) return;
      // Through the air as it likes; into the line only as far as the line gives.
      const floor = it.lies(it.coin.x);
      const want = y + drag.dy;
      it.carry(x + drag.dx, want > floor ? floor + give(want - floor) : want);
    } else if (it.held) it.hold(lerp(it.held.at * W, pullable(x), 0.35), give(dy));
    const deep = it.held?.deep ?? 0;
    // The band clicks as it is drawn.
    const step = Math.floor(deep / (dF * 0.24));
    if (step > notch) buzz("tick");
    notch = step;
    if (drag.from === "night") {
      goal.day = 0.34 * clamp(deep / dF);
      goal.hint = drag.coin ? 0 : 1 - clamp(deep / (dF * 0.2));
    } else goal.paid = deep > 6 ? 0 : 1;
  };

  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { from, on, moved, t, dx, vx, vy, coin: carried } = drag;
    // A hand that stopped before it let go does not throw.
    const rests = e.timeStamp - drag.last.t > WAITS;
    const tap = moved < 8 && performance.now() - t < 450;
    const taken = e.type === "pointercancel"; // the page scrolls with this finger now
    drag = null;
    root.classList.remove("dragging");
    // The click that follows is this very touch, not another one.
    setTimeout(() => (suppressClick = false), 400);
    if (!reduce && !tap && !taken) {
      if (!carried || (it.held?.deep ?? 0) >= dF * LEAST)
        return release(from, rests ? 0 : clamp(vx * 0.4, -420, 420));
      // Let go in the air: it flies on.
      it.release(null);
      it.drop(rests ? 0 : vx, rests ? 0 : vy);
      state = from;
      thrown = from === "night";
      lookAt(from);
      if (from === "night") say("pull");
      return wake();
    }
    if (state === "drag") {
      it.release(null);
      state = from;
      lookAt(from);
    }
    keys = false;
    if (taken) return wake();
    if (on !== coin) return autoPull(from, false);
    if (from === "day") replay();
    else if (reduce) autoPull("night", false);
    else toss(-dx);
    wake();
  };

  for (const el of [handle, strip, coin]) {
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }
  // A finger that swipes up over the coin or the line scrolls the page. One that rests, goes down or to
  // the side has taken hold of it: then the page keeps still.
  let first = { x: 0, y: 0, t: 0 };
  let mine: boolean | null = null;
  for (const el of [coin, strip]) {
    el.addEventListener(
      "touchstart",
      (e) => {
        const finger = e.touches[0];
        first = { x: finger?.clientX ?? 0, y: finger?.clientY ?? 0, t: performance.now() };
        mine = null;
      },
      { passive: true },
    );
    el.addEventListener(
      "touchmove",
      (e) => {
        const finger = e.touches[0];
        if (!finger || !drag) return;
        if (mine === null) {
          const [dx, dy] = [finger.clientX - first.x, finger.clientY - first.y];
          const rested = el === coin && performance.now() - first.t > HOLDS;
          mine = rested || dy > 0 || (el === coin && Math.abs(dx) > Math.abs(dy));
        }
        if (mine && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
  }

  const byKey = (act: () => void) => (e: MouseEvent) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    e.preventDefault();
    act();
  };
  handle.addEventListener(
    "click",
    byKey(() => autoPull("night", true)),
  );
  coin.addEventListener(
    "click",
    byKey(() => (state === "day" ? replay() : reduce ? autoPull("night", true) : toss())),
  );
  for (const [el, from] of [
    [handle, "night"],
    [coin, "day"],
  ] as const)
    el.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown") return;
      e.preventDefault();
      autoPull(from, true);
    });

  // A mouse that runs over the line plucks it, near it the hand opens, and the coin turns to the mouse.
  if (!touch && !reduce) {
    let last: { above: boolean; y: number; t: number } | null = null;
    stage.addEventListener("pointermove", (e) => {
      const { x, y } = local(e);
      const away = y - it.line(x);
      strip.style.cursor = Math.abs(away) < NEAR ? "" : "default";
      const now = { above: away < 0, y, t: e.timeStamp };
      if (last && last.above !== now.above && !drag && (state === "night" || state === "day")) {
        const speed = ((now.y - last.y) / Math.max(8, now.t - last.t)) * 1000;
        it.flick(x, clamp(speed * 0.9, -760, 760));
        wake();
      }
      last = now;
    });
    stage.addEventListener("pointerleave", () => (last = null));
    root.addEventListener("pointermove", (e) => {
      const { x, y } = local(e);
      const [dx, dy] = [x - it.coin.x, y - it.coin.y];
      const near = clamp(1.6 - Math.hypot(dx, dy) / (r * 5));
      coin.style.setProperty(
        "--look-x",
        `${(clamp(-dy / (r * 3), -1, 1) * near * 26).toFixed(1)}deg`,
      );
      coin.style.setProperty(
        "--look-y",
        `${(clamp(dx / (r * 3), -1, 1) * near * 30).toFixed(1)}deg`,
      );
    });
  }

  // ---- by itself ----

  let seen = true;
  let wait = 0;
  let acts = 0;
  /** After a while without anybody the coin does something: it is not a picture. */
  const restless = () => {
    clearTimeout(wait);
    if (reduce || !seen || acts >= ACTS) return;
    wait = window.setTimeout(() => {
      if (state !== "night" && state !== "day") return;
      const act = acts++ % 3;
      if (act === 1) it.whirl(either() * between(17, 24));
      else it.kick(r * between(0.5, 1), either() * between(80, act ? 420 : 220));
      wake();
    }, RESTLESS);
  };

  let tilt = 0;
  const onTilt = ({ beta, gamma }: DeviceOrientationEvent) => {
    // Held upright a phone does not know which way it leans.
    if (beta === null || gamma === null || Math.abs(beta) > 80) return;
    const turned = screen.orientation?.angle ?? 0;
    const lean = turned === 90 ? beta : turned === 270 ? -beta : gamma;
    tilt = lerp(tilt, slopeOf(lean), 0.25);
    // A hand is never level: what is less than that does not count.
    it.lean(Math.abs(tilt) < LEVEL ? 0 : tilt);
    if (!it.still) wake();
  };
  let shaken = 0;
  const onShake = ({ acceleration, timeStamp }: DeviceMotionEvent) => {
    const { x, y, z } = acceleration ?? {};
    const hard = Math.hypot(x ?? 0, y ?? 0, z ?? 0);
    if (hard < SHAKE || timeStamp - shaken < 420 || (state !== "night" && state !== "day")) return;
    shaken = timeStamp;
    const jump = high * clamp(hard / 60, 0.24, 0.6);
    it.kick(jump, clamp((x ?? either() * 8) * -26, -520, 520));
    buzz("tick");
    wake();
  };
  // An iPhone keeps silent until a page asks for the permission: too much to ask for a coin.
  const feels = touch && !reduce;

  // ---- start ----

  measure();
  settle(next);
  paintRays(q<HTMLCanvasElement>("[data-rays]"), touch);
  coin.tabIndex = 0;
  coin.removeAttribute("aria-hidden");
  setReplay(next === "day");
  root.classList.add("live");
  render();
  if (state === "night" && !reduce) {
    // The coin falls out of the sky onto the line, and the string trembles.
    it.put(it.coin.x, 0, Math.max(high, up + y0 + r), either() * between(20, 130));
    say("pull");
    wake();
  } else if (!reduce) wake();

  new ResizeObserver(() => {
    const at = it.coin.x / W;
    measure();
    if ((state === "night" || state === "day") && it.coin.on) settle(state, at);
    render();
    if (!reduce) wake();
  }).observe(stage);
  // The words stand elsewhere once their own font is there.
  document.fonts?.ready.then(() => words?.measure(stage.getBoundingClientRect()));
  new MutationObserver(() => render()).observe(html, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // Rest the pulse, and the feeling for the phone, while the first screen is out of sight.
  new IntersectionObserver(([entry]) => {
    seen = Boolean(entry?.isIntersecting);
    root.classList.toggle("still", !seen);
    const listen = feels && seen ? addEventListener : removeEventListener;
    listen("deviceorientation", onTilt as EventListener);
    listen("devicemotion", onShake as EventListener);
    if (!running) restless();
  }).observe(root);
}
