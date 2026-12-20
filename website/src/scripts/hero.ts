/**
 * The first screen: the line is a string you pull, then a smile that springs.
 *
 * States: idle (night, flat line) → drag (the line follows the pointer, the coin rolls towards the
 * lowest point) → yes (let go: the line springs into a smile, the coin rolls to the middle, pops
 * into the sun with a tick, the day comes) → day. A short pull springs back flat ("no"). In the
 * day, the coin is a button that brings the night back. The keyboard runs the same pull. On a phone
 * a button stands under the words of the day, and the line hangs high enough to leave it room; the
 * coin rolls to the lower side when the phone is tilted (src/lib/roll.ts).
 */
import { SUN } from "../lib/palette";
import { type Ball, STICK, roll, slopeOf } from "../lib/roll";
import { buzz } from "./buzz";
import { glide } from "./glide";
import {
  animate,
  clamp,
  easeInOut,
  easeOut,
  lerp,
  mix,
  reducedMotion,
  smooth,
  smoothSpan,
  span,
  spring,
  touchScreen,
} from "./motion";

const INK = "#12123F";
const BLUE = "#2E8BFF";
const KEY = "celeste-hero";
const FOOT = 34; // px at the bottom of a phone that belong to the line of the scroll
const LEAD = 450; // ms after the day has come before the page leads on to the button

type State = "idle" | "drag" | "yes" | "no" | "day" | "reset";

export function initHero(root: HTMLElement): void {
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel) as T;
  const stage = q<HTMLElement>("[data-stage]");
  const scene = q<SVGSVGElement>("[data-scene]");
  const line = q<SVGPathElement>("[data-line]");
  const ground = q<SVGPathElement>("[data-ground]");
  const coin = q<HTMLButtonElement>("[data-coin]");
  const label = q<HTMLElement>("[data-coin-label]");
  const check = q<SVGElement>("[data-coin-check]");
  const glow = q<HTMLElement>("[data-glow]");
  const hint = q<HTMLElement>("[data-hint]");
  const paid = q<HTMLElement>("[data-paid]");
  const own = q<HTMLAnchorElement>("[data-hero-own]");
  const handle = q<HTMLButtonElement>("[data-handle]");
  const strip = q<HTMLElement>("[data-strip]");
  const announce = q<HTMLElement>("[data-announce]");
  const html = document.documentElement;
  const reduce = reducedMotion();
  const dark = () => html.dataset.theme === "dark";

  // Geometry of the stage, in CSS pixels.
  let W = 1;
  let H = 1;
  let y0 = 0;
  let dF = 1;
  let r = 40;
  let x0 = 0;

  const s = {
    d: 0, // depth of the line under its apex
    ax: 0, // apex x
    tent: 0, // 1 while held at a point, 0 for a round smile
    pluck: 0, // a vibration of the whole string
    cx: 0, // coin x
    angle: 0, // coin rotation, radians
    lift: 0, // coin above the line (the drop at the start)
    done: 0, // the tick replaces the price
    pop: 1,
    day: 0,
    hint: 1,
    handle: 1,
  };

  let state: State = html.dataset.hero === "day" ? "day" : "idle";
  let stop: (() => void) | null = null;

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
    x0 = W * 0.75;
    scene.setAttribute("viewBox", `0 0 ${W} ${H}`);
    hint.style.top = `${y0 + 28}px`;
    paid.style.top = `${y0 + dF + r * (button ? 0.45 : 0.6)}px`;
    if (button) own.style.top = `${y0 + dF + r * 0.45 + paid.offsetHeight + 12}px`;
    if (state === "day") Object.assign(s, { d: dF, ax: W / 2, cx: W / 2 });
    if (state === "idle") Object.assign(s, { ax: W / 2, cx: x0 });
  };

  const shape = (x: number) => {
    const left = x < s.ax;
    const u = Math.min(
      1.2,
      left ? (s.ax - x) / Math.max(1, s.ax) : (x - s.ax) / Math.max(1, W - s.ax),
    );
    const round = 1 - u * u;
    const point = Math.pow(Math.max(0, 1 - u), 1.12);
    return lerp(round, point, s.tent * 0.85);
  };
  const lineY = (x: number) => y0 + s.d * shape(x) + s.pluck * Math.sin((Math.PI * x) / W);

  const render = () => {
    const n = 72;
    let d = "";
    for (let i = 0; i <= n; i++) {
      // A little past both edges, so the round caps never show.
      const x = -12 + (i / n) * (W + 24);
      d += `${i ? "L" : "M"}${x.toFixed(1)} ${lineY(x).toFixed(2)}`;
    }
    line.setAttribute("d", d);
    ground.setAttribute("d", `${d} L${W + 12} ${H + 4} L-12 ${H + 4}Z`);

    const day = s.day;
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

    const cy = lineY(s.cx) - r - s.lift;
    coin.style.transform = `translate(${(s.cx - r).toFixed(1)}px, ${(cy - r).toFixed(1)}px) scale(${s.pop.toFixed(3)})`;
    label.style.opacity = String(1 - s.done);
    label.style.transform = `rotate(${(s.angle * (1 - s.done)).toFixed(3)}rad)`;
    check.style.opacity = String(s.done);
    glow.style.transform = `translate(${s.cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
    glow.style.opacity = String(smoothSpan(0.3, 1, day) * (isDark ? 0.62 : 1));
    hint.style.opacity = String(s.hint);
    paid.style.opacity = String(s.done);
    paid.style.transform = `translateY(${(14 * (1 - s.done)).toFixed(1)}px)`;
    const hy = lineY(s.ax);
    handle.style.transform = `translate(${s.ax.toFixed(1)}px, ${hy.toFixed(1)}px) scale(${s.handle.toFixed(3)})`;
    handle.style.opacity = String(s.handle);
    html.dataset.top = day > 0.76 ? "sky" : "night";
  };

  const play = (frame: (t: number) => boolean) => {
    stop?.();
    stop = animate((t) => {
      const going = frame(t);
      render();
      if (!going) stop = null;
      return going;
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

  const finishDay = (fromKeyboard: boolean) => {
    state = "day";
    Object.assign(s, {
      d: dF,
      ax: W / 2,
      cx: W / 2,
      tent: 0,
      done: 1,
      pop: 1,
      day: 1,
      hint: 0,
      handle: 0,
    });
    html.dataset.hero = "day";
    try {
      sessionStorage.setItem(KEY, "day");
    } catch {
      /* private mode: the day just isn't remembered */
    }
    setReplay(true);
    announce.textContent = paid.textContent ?? "";
    if (fromKeyboard) coin.focus({ preventScroll: true });
    render();
    // On a low screen the button comes up under its edge: the page leads there, just far enough.
    const hidden = own.offsetHeight ? own.getBoundingClientRect().bottom + 20 - innerHeight : 0;
    if (hidden > 0 && hidden < innerHeight * 0.3) setTimeout(() => glide(hidden), LEAD);
  };

  const yes = (fromKeyboard = false) => {
    if (reduce) return finishDay(fromKeyboard);
    buzz("yes");
    state = "yes";
    const d0 = s.d;
    const ax0 = s.ax;
    const cx0 = s.cx;
    const day0 = s.day;
    const a0 = s.angle;
    const wobble = 0.032 * W;
    play((t) => {
      s.tent = Math.exp(-7 * t);
      s.d = lerp(d0, dF, spring(t / 1.15, 2.6, 4.6));
      s.ax = lerp(ax0, W / 2, easeOut(clamp(t / 0.5)));
      const wob = t > 0.2 ? wobble * Math.exp(-2.6 * (t - 0.2)) * Math.sin((t - 0.2) * 6.4) : 0;
      s.cx = lerp(cx0, W / 2, easeOut(clamp(t / 0.6))) + wob;
      s.angle = a0 + (s.cx - cx0) / r;
      s.done = smooth(span(t, 0.55, 0.85));
      s.pop = 1 + 0.22 * Math.sin(Math.PI * span(t, 0.5, 0.95));
      s.day = lerp(day0, 1, smooth(span(t, 0, 1.5)));
      s.hint = Math.min(s.hint, 1 - span(t, 0, 0.25));
      s.handle = 1 - span(t, 0, 0.2);
      if (t < 2.3) return true;
      finishDay(fromKeyboard);
      return false;
    });
  };

  const no = () => {
    buzz("no");
    state = "no";
    const d0 = s.d;
    const cx0 = s.cx;
    const day0 = s.day;
    const a0 = s.angle;
    if (reduce) {
      Object.assign(s, { d: 0, tent: 0, cx: x0, day: 0, hint: 1, angle: 0 });
      state = "idle";
      render();
      return;
    }
    play((t) => {
      s.tent = Math.exp(-7 * t);
      s.d = d0 * (1 - spring(t / 0.9, 2.4, 5));
      s.cx = lerp(cx0, x0, easeOut(clamp(t / 0.7)));
      s.angle = a0 + (s.cx - cx0) / r;
      s.day = lerp(day0, 0, smooth(span(t, 0, 0.6)));
      s.hint = Math.max(s.hint, span(t, 0.3, 0.6));
      if (t < 1.3) return true;
      Object.assign(s, { d: 0, tent: 0, hint: 1 });
      state = "idle";
      return false;
    });
  };

  const release = (fromKeyboard = false) => (s.d < dF * 0.22 ? no() : yes(fromKeyboard));

  /** The keyboard, a tap or a click on the handle: the same pull, played by itself. */
  const autoPull = (fromKeyboard: boolean) => {
    if (state !== "idle") return;
    if (reduce) return finishDay(fromKeyboard);
    state = "drag";
    s.pluck = 0;
    const cx0 = s.cx;
    const a0 = s.angle;
    play((t) => {
      s.tent = 1;
      s.ax = W / 2;
      s.d = easeInOut(clamp(t / 0.75)) * dF * 1.22;
      s.cx = lerp(cx0, W / 2, smooth(span(t, 0.1, 0.85)) * 0.78);
      s.angle = a0 + (s.cx - cx0) / r;
      s.day = 0.34 * clamp(s.d / dF);
      s.hint = 1 - span(t, 0, 0.25);
      if (t < 0.8) return true;
      release(fromKeyboard);
      return false;
    });
  };

  const replay = () => {
    if (state !== "day") return;
    state = "reset";
    delete html.dataset.hero;
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* nothing to forget */
    }
    setReplay(false);
    announce.textContent = "";
    const after = () => {
      Object.assign(s, {
        d: 0,
        tent: 0,
        cx: x0,
        angle: 0,
        done: 0,
        pop: 1,
        day: 0,
        hint: 1,
        handle: 1,
        ax: W / 2,
      });
      state = "idle";
      handle.focus({ preventScroll: true });
    };
    if (reduce) {
      after();
      render();
      return;
    }
    const d0 = s.d;
    const cx0 = s.cx;
    play((t) => {
      s.done = 1 - smooth(span(t, 0, 0.3));
      s.pop = 1 + 0.12 * Math.sin(Math.PI * span(t, 0, 0.3));
      s.day = 1 - smooth(span(t, 0.1, 1.2));
      s.tent = 0;
      s.d = d0 * (1 - spring(span(t, 0.15, 1.45), 2.4, 5));
      s.cx = lerp(cx0, x0, easeInOut(span(t, 0.2, 1.1)));
      s.angle = (s.cx - cx0) / r;
      s.hint = span(t, 1, 1.3);
      s.handle = span(t, 1, 1.3);
      if (t < 1.5) return true;
      after();
      return false;
    });
  };

  // ---- pointer: drag the line ----

  let drag: { id: number; x: number; y: number; t: number; moved: number } | null = null;
  let follow: (() => void) | null = null;
  let suppressClick = false;

  const localX = (clientX: number) => clientX - stage.getBoundingClientRect().left;

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || (state !== "idle" && state !== "no")) return;
    e.preventDefault();
    suppressClick = true;
    stop?.();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    state = "drag";
    root.classList.add("dragging");
    s.pluck = 0;
    s.tent = 1;
    s.ax = clamp(e.currentTarget === handle ? W / 2 : localX(e.clientX), W * 0.2, W * 0.8);
    const a0 = s.angle;
    const cx0 = s.cx;
    // The coin follows the slope with a little lag, from where it stood; the hint fades.
    follow = animate(() => {
      const target = lerp(cx0, s.ax, smooth(clamp(s.d / (dF * 0.9))));
      s.cx += (target - s.cx) * 0.12;
      s.angle = a0 + (s.cx - cx0) / r;
      s.day = 0.34 * clamp(s.d / dF);
      s.hint = Math.max(0, s.hint - 0.08);
      render();
      return drag !== null;
    });
  };

  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, dy));
    const max = dF * 1.35;
    const raw = Math.max(0, dy);
    s.d = max * (1 - Math.exp(-raw / max));
    s.ax = lerp(s.ax, clamp(localX(e.clientX), W * 0.2, W * 0.8), 0.35);
  };

  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.moved < 8 && performance.now() - drag.t < 450;
    drag = null;
    follow?.();
    follow = null;
    root.classList.remove("dragging");
    if (tap) {
      state = "idle";
      autoPull(false);
    } else release(false);
  };

  for (const el of [handle, strip]) {
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }

  handle.addEventListener("click", (e) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    e.preventDefault();
    autoPull(true);
  });
  handle.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      autoPull(true);
    }
  });
  coin.addEventListener("click", () => replay());

  // ---- a tilted phone ----

  /** How steep the line is on the screen because of the hand, above zero down to the right. */
  let tilt = 0;
  let rolling = false;
  const free = () => state === "idle" || state === "day";
  /** The line under the coin as the coin feels it: its own bend and the tilt together. */
  const slope = () => tilt + (lineY(s.cx + 1) - lineY(s.cx - 1)) / 2;
  /** On the flat line it takes a real tilt to move; in the smile the coin finds the lowest point. */
  const stick = () => (state === "day" ? 0.015 : STICK);
  const rollOn = () => {
    if (rolling || !free() || s.lift || Math.abs(slope()) < stick()) return;
    rolling = true;
    let ball: Ball = { x: s.cx, v: 0 };
    let before = 0;
    animate((t) => {
      const next = roll(ball, slope(), Math.min(0.032, t - before), [r + 6, W - r - 6], stick());
      rolling = free() && (t === 0 || next.x !== ball.x || next.v !== 0);
      if (!free()) return false;
      before = t;
      s.angle += (next.x - ball.x) / r;
      s.cx = next.x;
      ball = next;
      render();
      return rolling;
    });
  };
  const onTilt = ({ beta, gamma }: DeviceOrientationEvent) => {
    // Held upright a phone does not know which way it leans.
    if (beta === null || gamma === null || Math.abs(beta) > 80) return;
    const turned = screen.orientation?.angle ?? 0;
    const lean = turned === 90 ? beta : turned === 270 ? -beta : gamma;
    tilt = lerp(tilt, slopeOf(lean), 0.25);
    rollOn();
  };
  // An iPhone keeps silent until a page asks for the permission: too much to ask for a coin.
  const tilts = touchScreen() && !reduce;

  // ---- start ----

  measure();
  if (state === "day") {
    Object.assign(s, { d: dF, ax: W / 2, cx: W / 2, done: 1, day: 1, hint: 0, handle: 0 });
    setReplay(true);
  } else {
    Object.assign(s, { ax: W / 2, cx: x0, day: 0 });
  }
  root.classList.add("live");
  render();

  // The coin drops onto the line and the string trembles. Whoever pulls the line at once does not stop
  // the fall: the coin lands all the same.
  if (state === "idle" && !reduce) {
    animate((t) => {
      const falls = t < 2.4;
      s.lift = t < 0.55 ? lerp(r * 7.2, 0, (t / 0.55) ** 2) : 0;
      s.lift += t >= 0.55 && t < 1 ? r * 0.6 * Math.sin(Math.PI * span(t, 0.55, 1)) : 0;
      if (state !== "idle") return falls;
      s.pluck =
        falls && t > 0.55 ? r * 0.17 * Math.exp(-3.2 * (t - 0.55)) * Math.sin((t - 0.55) * 22) : 0;
      render();
      return falls;
    });
  }

  new ResizeObserver(() => {
    measure();
    render();
  }).observe(stage);
  new MutationObserver(() => render()).observe(html, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // Rest the pulse, and the feeling for the tilt, while the first screen is out of sight.
  new IntersectionObserver(([entry]) => {
    const seen = Boolean(entry?.isIntersecting);
    root.classList.toggle("still", !seen);
    if (tilts && seen) addEventListener("deviceorientation", onTilt);
    else removeEventListener("deviceorientation", onTilt);
  }).observe(root);
}
