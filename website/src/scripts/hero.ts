/**
 * The first screen: the line is a string you pull like a slingshot, the coin on it is what it throws.
 *
 * Night: a flat line, the coin shows a price. Pull the line down anywhere (the dot in the middle, the
 * line itself, or the coin): the coin rolls into the fold and starts to spin, the harder the line is
 * pulled the faster. Let go: the line throws the coin, it turns over in the air, the line under it
 * bends into a smile and catches it with the tick up, and the day comes. A short pull only makes it hop:
 * "no". By day the same slingshot works again; a click on the coin brings the night back, and the line
 * throws it back to its place. The keyboard, a tap and "Less motion" get there as well. On a phone a
 * button stands under the words of the day, and the coin rolls to the lower side when the phone is tilted.
 *
 * What moves by itself is src/lib/sling.ts; here is what the hand does, and the drawing.
 */
import { SUN } from "../lib/palette";
import { STICK, slopeOf } from "../lib/roll";
import { sling } from "../lib/sling";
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

const INK = "#12123F";
const BLUE = "#2E8BFF";
const KEY = "celeste-hero";
const FOOT = 34; // px at the bottom of a phone that belong to the line of the scroll
const LEAD = 450; // ms after the day has come before the page leads on to the button
const NEAR = 34; // px from the line at which a mouse can take hold of it
const LEAST = 0.22; // of the depth of the smile: a shorter pull says "no"
const RESTLESS = 6500; // ms of stillness after which the coin hops once by itself
const HOPS = 3; // so many times, then it lies still

/** Night, the line in the hand, the coin on its way, day. */
type State = "night" | "drag" | "air" | "day";
type Time = "night" | "day";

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
  const html = document.documentElement;
  const reduce = reducedMotion();
  const touch = touchScreen();
  const dark = () => html.dataset.theme === "dark";

  // Geometry of the stage, in CSS pixels.
  let W = 1;
  let H = 1;
  let y0 = 0; // the flat line
  let dF = 1; // how deep the smile is
  let r = 40;
  let high = 1; // how far up the coin may fly
  let thick = 8; // the line

  const it = sling();
  let state: State = html.dataset.hero === "day" ? "day" : "night";
  /** What the coin is on its way to. */
  let next: Time = state === "day" ? "day" : "night";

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
  const homeOf = (time: Time) => (time === "day" ? W / 2 : W * 0.75);

  /** Everything stands where it belongs, at once. */
  const settle = (time: Time) => {
    it.calm();
    it.shape(time === "day" ? dF : 0, true);
    it.put(homeOf(time));
    it.coin.flip = time === "day" ? Math.PI : 0;
    Object.assign(look, lookAt(time));
  };

  const measure = () => {
    W = Math.max(1, stage.clientWidth);
    H = Math.max(1, stage.clientHeight);
    y0 = Math.round(H * 0.28);
    dF = Math.min(H * 0.41, W * 0.19);
    r = coin.offsetWidth / 2 || 40;
    const button = own.offsetHeight;
    if (button) {
      // The words, the button and the line of the scroll fit under the deepest point of the smile,
      // and the coin on the straight line keeps off the text above the stage.
      const below = r * 0.45 + paid.offsetHeight + 12 + button + FOOT;
      const air = parseFloat(getComputedStyle(stage).marginTop) || 0;
      y0 = Math.round(clamp(H - below - dF, 2 * r - air + 4, y0));
    }
    line.style.strokeWidth = "";
    thick = parseFloat(getComputedStyle(line).strokeWidth) || 8;
    const top = stage.getBoundingClientRect().top + scrollY;
    high = clamp((top + y0 - 2 * r - 16) * 0.86, r * 2.5, innerHeight * 0.62);
    it.size({ width: W, level: y0, r, deep: dF * 1.2, high });
    scene.setAttribute("viewBox", `0 0 ${W} ${H}`);
    hint.style.top = `${y0 + 28}px`;
    paid.style.top = `${y0 + dF + r * (button ? 0.45 : 0.6)}px`;
    if (button) own.style.top = `${y0 + dF + r * 0.45 + paid.offsetHeight + 12}px`;
    strip.style.top = `${y0 - NEAR}px`;
    strip.style.height = `${dF + 2 * NEAR}px`;
  };

  const render = () => {
    const n = 80;
    let d = "";
    for (let i = 0; i <= n; i++) {
      // A little past both edges, so the round caps never show.
      const x = -12 + (i / n) * (W + 24);
      d += `${i ? "L" : "M"}${x.toFixed(1)} ${it.line(x).toFixed(2)}`;
    }
    line.setAttribute("d", d);
    ground.setAttribute("d", `${d} L${W + 12} ${H + 4} L-12 ${H + 4}Z`);
    // A band that is stretched gets thinner.
    const pull = (it.held?.deep ?? 0) / (dF * 1.35);
    line.style.strokeWidth = `${(thick * (1 - 0.34 * pull)).toFixed(2)}px`;

    const day = state === "drag" ? look.day : smooth(look.day);
    const isDark = dark();
    root.style.setProperty("--day", day.toFixed(3));
    root.style.setProperty(
      "--hero-fg",
      isDark ? "#FFFFFF" : mix("#FFFFFF", INK, smoothSpan(0.62, 0.9, day)),
    );
    line.style.stroke = mix("#FFFFFF", isDark ? SUN : BLUE, smoothSpan(0.5, 1, day));
    ground.style.fill = isDark
      ? mix("#080C30", "#0A0E2E", day)
      : mix(mix("#080C30", "#3D3B86", smoothSpan(0, 0.5, day)), "#FFFFFF", smoothSpan(0.5, 1, day));

    const { x, y, angle, flip, spin, press } = it.coin;
    coin.style.transform = `translate(${(x - r).toFixed(1)}px, ${(y - r).toFixed(1)}px) scale(${(1 + press * 0.55).toFixed(3)}, ${(1 - press).toFixed(3)})`;
    body.style.transform = `rotateY(${spin.toFixed(3)}rad) rotateX(${flip.toFixed(3)}rad) rotateZ(${angle.toFixed(3)}rad)`;
    // The light comes from above: a face that turns up shines, one that turns down gets darker.
    const face = Math.sign(Math.cos(flip) * Math.cos(spin)) || 1;
    const shine = face * (Math.sin(flip) * Math.cos(spin) * 0.8 + Math.sin(spin) * 0.6);
    coin.style.setProperty("--shine", clamp(shine).toFixed(3));
    coin.style.setProperty("--shade", clamp(-shine).toFixed(3));
    coin.classList.toggle("turns", Math.abs(Math.sin(flip)) + Math.abs(Math.sin(spin)) > 0.01);
    glow.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    glow.style.opacity = String(smoothSpan(0.3, 1, day) * (isDark ? 0.62 : 1));
    hint.style.opacity = String(smooth(look.hint));
    paid.style.opacity = String(smooth(look.paid));
    paid.style.transform = `translateY(${(14 * (1 - look.paid)).toFixed(1)}px)`;
    const at = it.held ? it.held.at * W : W / 2;
    handle.style.transform = `translate(${at.toFixed(1)}px, ${it.line(at).toFixed(1)}px) scale(${look.handle.toFixed(3)})`;
    handle.style.opacity = String(look.handle);
    html.dataset.top = day > 0.76 ? "sky" : "night";
  };

  // ---- the clock: it runs while anything moves ----

  let running = false;
  let pull: ((t: number) => void) | null = null; // the pull that plays by itself
  const wake = () => {
    if (running) return;
    running = true;
    let before = -1;
    animate((t) => {
      const dt = before < 0 ? 1 / 60 : clamp(t - before, 0.001, 0.05);
      before = t;
      pull?.(dt);
      const flying = !it.coin.on;
      it.step(dt);
      if (state === "air" && flying && it.coin.on) land();
      let going = false;
      for (const key of ["day", "paid", "hint", "handle"] as const) {
        const away = goal[key] - look[key];
        const most = (state === "drag" ? 9 : PACE[key]) * dt;
        look[key] += clamp(away, -most, most);
        if (look[key] !== goal[key]) going = true;
      }
      render();
      running = going || !it.still || state === "drag";
      if (!running) restless();
      return running;
    });
  };

  // ---- the day and the night ----

  const setReplay = (on: boolean) => {
    coin.toggleAttribute("data-replay", on);
    coin.tabIndex = on ? 0 : -1;
    coin.setAttribute("aria-hidden", on ? "false" : "true");
    if (on) coin.setAttribute("aria-label", coin.dataset.labelReplay ?? "");
    else coin.removeAttribute("aria-label");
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
      root.classList.remove("lands");
      void root.offsetWidth; // so that the rays start anew
      root.classList.add("lands");
      isDay();
    } else isNight();
  };

  /** Throws the coin: where to, how high at least, and which side it shows then. */
  const shoot = (to: Time, low: number, top: number) => {
    next = to;
    state = "air";
    it.home(homeOf(to));
    // The flat line throws and only then bends to catch; a smile throws by falling flat.
    if (to === "night") it.shape(0);
    it.release({
      x: homeOf(to),
      low: high * low,
      high: high * top,
      side: to === "day" ? 1 : 0,
      deep: to === "day" ? dF : 0,
    });
    Object.assign(goal, { day: to === "day" ? 1 : 0, paid: 0, hint: 0, handle: 0 });
    wake();
  };

  const release = (from: Time) => {
    const deep = it.held?.deep ?? 0;
    // The harder it is pulled, the higher the coin flies.
    if (deep >= dF * LEAST)
      return shoot("day", lerp(0.32, 0.96, clamp(deep / (dF * 1.15)) ** 1.4), 1);
    // Too short: the line falls flat again, the coin hops and rolls back.
    it.release(null);
    it.hop(clamp(deep * 0.9, 3, r));
    if (from === "day") return isDay();
    buzz("no");
    isNight();
  };

  /** The keyboard, a tap or a click on the handle: the same pull, played by itself. */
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
    let t = 0;
    pull = (dt) => {
      t += dt;
      const k = easeInOut(clamp(t / 0.85));
      it.hold(W / 2, k * dF * 1.24);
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
    if (!reduce) return shoot("night", 0.3, 0.62);
    settle("night");
    isNight();
    render();
  };

  // ---- the hand ----

  let drag: { id: number; y: number; t: number; moved: number; from: Time; on: Element } | null =
    null;
  let suppressClick = false;
  let notch = 0; // how far the line has clicked, like the band of a crossbow
  const local = (e: PointerEvent) => {
    const box = stage.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || (state !== "night" && state !== "day")) return;
    const { x, y } = local(e);
    const on = e.currentTarget as Element;
    if (on === strip && Math.abs(y - it.line(x)) > NEAR) return;
    // A finger on the coin may only want to scroll: it takes the line once it moves down.
    if (on !== coin || e.pointerType === "mouse") e.preventDefault();
    suppressClick = true;
    drag = { id: e.pointerId, y: e.clientY, t: performance.now(), moved: 0, from: state, on };
    if (reduce) return;
    on.setPointerCapture(e.pointerId);
    state = "drag";
    notch = 0;
    root.classList.add("dragging");
    const at = on === handle ? W / 2 : on === coin ? it.coin.x : x;
    it.hold(clamp(at, W * 0.12, W * 0.88), 0);
    wake();
  };

  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dy));
    if (reduce || !it.held) return;
    // By day the line hangs low already: it stops above the edge of the screen.
    const max = drag.from === "day" ? clamp(H - y0 - dF - 16, dF * 0.45, dF * 1.35) : dF * 1.35;
    const deep = max * (1 - Math.exp(-Math.max(0, dy) / max));
    const to = clamp(local(e).x, W * 0.12, W * 0.88);
    it.hold(lerp(it.held.at * W, to, 0.35), deep);
    // The band clicks as it is drawn, and the coin on it jumps every time.
    const step = Math.floor(deep / (dF * 0.24));
    if (step > notch) it.hop(r * lerp(0.3, 0.6, clamp(deep / dF)));
    notch = step;
    if (drag.from === "night") {
      goal.day = 0.34 * clamp(deep / dF);
      goal.hint = 1 - clamp(deep / (dF * 0.2));
    } else goal.paid = deep > 6 ? 0 : 1;
  };

  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { from, on } = drag;
    const tap = drag.moved < 8 && performance.now() - drag.t < 450;
    drag = null;
    root.classList.remove("dragging");
    if (!tap) return void (it.held ? release(from) : 0);
    if (state === "drag") {
      it.release(null);
      state = from;
    }
    keys = false;
    if (e.type === "pointercancel") lookAt(from);
    else if (on === coin && from === "day") replay();
    else if (from === "night" && on === coin) it.hop(r * 1.4);
    else autoPull(from, false);
    wake();
  };

  for (const el of [handle, strip, coin]) {
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }
  // Safari does not know `touch-action: pan-down`: a finger that pulls the coin down keeps the page still.
  coin.addEventListener(
    "touchmove",
    (e) => {
      const y = e.touches[0]?.clientY ?? 0;
      if (drag && y > drag.y && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );

  const byKey = (from: Time) => (e: MouseEvent) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    e.preventDefault();
    if (from === "night") autoPull("night", true);
    else replay();
  };
  handle.addEventListener("click", byKey("night"));
  coin.addEventListener("click", byKey("day"));
  for (const [el, from] of [
    [handle, "night"],
    [coin, "day"],
  ] as const)
    el.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown") return;
      e.preventDefault();
      autoPull(from, true);
    });

  // A mouse that runs over the line plucks it, and near it the hand opens.
  if (!touch && !reduce) {
    let last: { above: boolean; y: number; t: number } | null = null;
    stage.addEventListener("pointermove", (e) => {
      const { x, y } = local(e);
      const away = y - it.line(x);
      strip.style.cursor = Math.abs(away) < NEAR ? "" : "default";
      const now = { above: away < 0, y, t: e.timeStamp };
      if (last && last.above !== now.above && !drag && (state === "night" || state === "day")) {
        const speed = ((now.y - last.y) / Math.max(8, now.t - last.t)) * 1000;
        it.flick(x, clamp(speed * 0.9, -620, 620));
        wake();
      }
      last = now;
    });
    stage.addEventListener("pointerleave", () => (last = null));
  }

  // ---- by itself ----

  let seen = true;
  let wait = 0;
  let hops = 0;
  /** After a while without anybody the coin hops once: it is not a picture. */
  const restless = () => {
    clearTimeout(wait);
    if (reduce || !seen || hops >= HOPS) return;
    wait = window.setTimeout(() => {
      if (state !== "night" && state !== "day") return;
      hops++;
      it.hop(r * 0.55);
      wake();
    }, RESTLESS);
  };

  const onTilt = ({ beta, gamma }: DeviceOrientationEvent) => {
    // Held upright a phone does not know which way it leans.
    if (beta === null || gamma === null || Math.abs(beta) > 80) return;
    const turned = screen.orientation?.angle ?? 0;
    const lean = turned === 90 ? beta : turned === 270 ? -beta : gamma;
    tilt = lerp(tilt, slopeOf(lean), 0.25);
    // A hand is never level: what is less than that does not count.
    it.lean(Math.abs(tilt) < STICK ? 0 : tilt);
    if (!it.still) wake();
  };
  let tilt = 0;
  // An iPhone keeps silent until a page asks for the permission: too much to ask for a coin.
  const tilts = touch && !reduce;

  // ---- start ----

  measure();
  settle(next);
  if (next === "day") setReplay(true);
  root.classList.add("live");
  render();
  // The coin drops onto the line, and the string trembles.
  if (state === "night" && !reduce) {
    it.put(homeOf("night"), Math.min(high, r * 7.2));
    wake();
  }

  new ResizeObserver(() => {
    measure();
    if (state === "night" || state === "day") {
      const falls = running && !it.coin.on;
      if (!falls) settle(state);
    }
    render();
  }).observe(stage);
  new MutationObserver(() => render()).observe(html, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // Rest the pulse, and the feeling for the tilt, while the first screen is out of sight.
  new IntersectionObserver(([entry]) => {
    seen = Boolean(entry?.isIntersecting);
    root.classList.toggle("still", !seen);
    if (tilts && seen) addEventListener("deviceorientation", onTilt);
    else removeEventListener("deviceorientation", onTilt);
    if (!running) restless();
  }).observe(root);
}
