/**
 * Try to fool it. The coin leaves the terminal and runs along the line through the four gates.
 * Every gate it passes lights up with a tick; the first one that does not let it through turns
 * coral, shows a cross and shakes, and the gates behind it stay dim. A real customer passes all
 * four, the coin reaches the bank, and the line smiles. The line, the coin and the shake follow
 * the discs as the page lays them out.
 *
 * A phone has no room for six discs in a row, so there the row is wider than the screen and the
 * picture goes along with the coin: one big gate at a time, which thinks before it answers
 * (src/lib/tour.ts). At the bank the line smiles across the whole screen, the bank at its lowest
 * point, as the sun of the first page.
 */
import { tour, tourLength } from "../lib/tour";
import { buzz } from "./buzz";
import { leadTo } from "./glide";
import { recall, remember, returned } from "./memory";
import { animate, clamp, lerp, reducedMotion, smooth, span, spring } from "./motion";

/** The gate each try stops at; the real customer stops nowhere. */
export const STOP_AT = [-1, 0, 2, 3] as const;
/** Seconds the coin runs for each try: the further it gets, the longer. */
const DURATION = [1.9, 0.9, 1.5, 1.7];
/** Seconds the scene waits before the coin leaves, on a change and on arrival. */
const LAG_CHANGE = 0.35;
const LAG_FIRST = 0.9;
/** Seconds after the run while the scene still moves: the shake or the smile. */
const AFTER = 1.3;
const GAP = 6; // px between the coin and the disc it stops at
const SMILE = 30; // px: how deep the line bends for a real customer
const SMILE_NEAR = 44; // the same across the screen of a phone
/** A phone: one gate at a time. The same query as in the styles of Security.astro. */
const NEAR = "(max-width: 47.99rem)";

type Point = { x: number; y: number };

/** Where a try ends: the state of every gate when the coin has gone as far as it goes. */
export function gateStates(attempt: number, gates = 4): ("pass" | "stop" | "missed")[] {
  const stop = STOP_AT[attempt] ?? -1;
  return Array.from({ length: gates }, (_, i) =>
    stop < 0 || i < stop ? "pass" : i === stop ? "stop" : "missed",
  );
}

export function initSecurity(root: HTMLElement): void {
  const scene = root.querySelector<HTMLElement>("[data-gates-scene]");
  const svg = root.querySelector<SVGSVGElement>("[data-gates-svg]");
  const line = root.querySelector<SVGPathElement>("[data-gates-line]");
  const rail = root.querySelector<SVGPathElement>("[data-gates-rail]");
  const coin = root.querySelector<HTMLElement>("[data-gates-coin]");
  const start = root.querySelector<HTMLElement>("[data-gates-start]");
  const end = root.querySelector<HTMLElement>("[data-gates-end]");
  const bank = root.querySelector<HTMLElement>("[data-gates-bank]");
  const track = root.querySelector<HTMLElement>("[data-gates-track]");
  const dots = [...root.querySelectorAll<HTMLElement>("[data-gates-dots] i")];
  const gates = [...root.querySelectorAll<HTMLElement>("[data-gate]")];
  const inputs = [...root.querySelectorAll<HTMLInputElement>("[data-try]")];
  if (!scene || !svg || !line || !rail || !coin || !start || !end || !bank || !track) return;
  if (gates.length !== 4) return;
  const near = matchMedia(NEAR);
  const discs = gates.map((g) => g.querySelector<HTMLElement>(".disc") as HTMLElement);
  const reduce = reducedMotion();
  let stop: (() => void) | null = null;
  const saved = returned() ? recall<string>("try") : null;
  if (saved !== null) for (const i of inputs) i.checked = i.value === saved;
  let current = Number(inputs.find((i) => i.checked)?.value ?? 1);

  // The layout, measured once per size: centres of the discs inside the scene.
  let from: Point = { x: 0, y: 0 };
  let to: Point = { x: 0, y: 0 };
  let centres: Point[] = [];
  let radius = 0;
  let coinRadius = 0;
  const centre = (el: HTMLElement, box: DOMRect): Point => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  };
  const measure = () => {
    // On a phone everything stands on the row that moves, so it is measured there.
    const box = (near.matches ? track : scene).getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
    from = centre(start, box);
    to = centre(end, box);
    centres = discs.map((d) => centre(d, box));
    radius = (discs[0]?.offsetWidth ?? 0) / 2;
    coinRadius = coin.offsetWidth / 2;
  };

  /** A point on the road, `u` px from the terminal. */
  const along = (u: number): Point => {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const k = u / length;
    return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
  };
  const distance = (p: Point) => Math.hypot(p.x - from.x, p.y - from.y);

  // ---- a phone: the picture goes along with the coin ----
  let felt = Infinity; // gates the hand has felt; none at all until the visitor makes a try
  let eye = 0; // what stands in the middle of the screen, px along the row
  let before = 0;
  const drawNear = (k: number, t: number, lag: number) => {
    const ok = k === 0;
    const stopAt = STOP_AT[k] ?? -1;
    const time = t - lag;
    const length = tourLength(stopAt);
    const m = tour(time, stopAt);
    const after = Math.max(0, time - length);
    if (m.arrived && felt <= gates.length) {
      felt = Infinity;
      buzz(ok ? "yes" : "no");
    } else if (m.passed > felt) {
      felt = m.passed;
      buzz("tick");
    }
    const way = Math.sign(to.x - from.x) || 1;
    /** Where the coin waits before a gate; before all of them, at the terminal; after, at the bank. */
    const at = (i: number) =>
      i < 0
        ? from.x
        : i >= centres.length
          ? to.x
          : (centres[i] as Point).x - way * (radius + coinRadius + GAP);
    const bump = !ok && m.arrived ? -16 * Math.exp(-5 * after) * Math.abs(Math.sin(after * 15)) : 0;
    const x = lerp(at(m.gate - 1), at(m.gate), smooth(m.rolled)) + way * bump;
    const y = from.y;

    // The coin and the gate it goes to, side by side in the middle; at the end only the bank.
    const next = (m.gate < centres.length ? (centres[m.gate] as Point) : to).x;
    const goal = lerp((x + next) / 2, to.x, m.gate === centres.length ? smooth(m.rolled) : 0);
    const dt = clamp(t - before, 0, 0.05);
    before = t;
    eye = dt && t < 90 ? eye + (goal - eye) * (1 - Math.exp(-dt * 9)) : goal;
    const wide = scene.clientWidth;
    track.style.transform = `translateX(${(wide / 2 - eye).toFixed(1)}px)`;

    gates.forEach((gate, i) => {
      const stopped = i === stopAt && m.arrived;
      gate.classList.toggle("is-pass", i < m.passed);
      gate.classList.toggle("is-stop", stopped);
      gate.classList.toggle("is-asked", i === m.gate && m.checked > 0 && m.checked < 1);
      gate.classList.toggle("is-missed", stopAt >= 0 && i > stopAt && m.arrived);
      const shake = stopped ? 11 * Math.exp(-5 * after) * Math.sin(after * 30) : 0;
      gate.style.setProperty("--shake", `${shake.toFixed(1)}px`);
    });
    const paid = ok && m.arrived;
    bank.classList.toggle("is-pass", paid);
    root.classList.toggle("paid", paid);
    const states = [
      "pass",
      ...gates.map((_, i) => (i < m.passed ? "pass" : "")),
      paid ? "pass" : "",
    ];
    if (stopAt >= 0 && m.arrived) states[stopAt + 1] = "stop";
    dots.forEach((dot, i) => (dot.className = states[i] ?? ""));

    // Paid: the whole width of the screen smiles, and the bank lies in the smile.
    const bend = paid ? SMILE_NEAR * spring(span(after, 0, 1.1), 2.2, 5) : 0;
    bank.style.setProperty("--sink", `${bend.toFixed(1)}px`);
    rail.setAttribute("d", `M${from.x} ${y} L${to.x} ${to.y}`);
    const [l, r] = [eye - wide / 2 - 12, eye + wide / 2 + 12];
    line.setAttribute(
      "d",
      paid
        ? `M${l.toFixed(1)} ${y} Q${eye.toFixed(1)} ${(y + 2 * bend).toFixed(1)} ${r.toFixed(1)} ${y}`
        : `M${from.x} ${y} L${x.toFixed(1)} ${y}`,
    );
    line.style.stroke = paid ? "var(--sun)" : "#ffffff";
    // A turn for every leg: wherever the coin waits, its price stands upright.
    const turn = way * 360 * (m.gate + smooth(m.rolled));
    coin.style.transform = `translate(${(x - coinRadius).toFixed(1)}px, ${(y - coinRadius).toFixed(1)}px) rotate(${turn.toFixed(0)}deg)`;
    coin.style.opacity = paid ? "0" : "1";
    root.classList.toggle("waiting", !m.arrived);
    return time < length + AFTER;
  };

  const draw = (k: number, t: number, lag: number) => {
    if (near.matches) return drawNear(k, t, lag);
    const ok = k === 0;
    const stopAt = STOP_AT[k] ?? -1;
    const total = distance(to);
    const goal = ok ? total : distance(centres[stopAt] ?? to) - radius - coinRadius - GAP;
    const dur = DURATION[k] ?? 1;
    const p = smooth(span(t, lag, lag + dur));
    const u = goal * p;
    const after = Math.max(0, t - lag - dur);
    const arrived = t >= lag + dur;
    // The coin bounces off the gate that stops it, the gate shakes.
    const bump = !ok && arrived ? -10 * Math.exp(-6 * after) * Math.abs(Math.sin(after * 18)) : 0;
    const at = along(Math.max(0, u + bump));

    gates.forEach((gate, i) => {
      const reached = distance(centres[i] ?? to) <= u + coinRadius;
      const stopped = i === stopAt && arrived;
      gate.classList.toggle("is-pass", reached && !stopped && (ok || i < stopAt));
      gate.classList.toggle("is-stop", stopped);
      gate.classList.toggle("is-missed", stopAt >= 0 && i > stopAt && arrived);
      const shake = stopped ? 9 * Math.exp(-5 * after) * Math.sin(after * 30) : 0;
      gate.style.setProperty("--shake", `${shake.toFixed(1)}px`);
    });
    bank.classList.toggle("is-pass", ok && arrived);

    rail.setAttribute("d", `M${from.x} ${from.y} L${to.x} ${to.y}`);
    const bend = ok ? SMILE * spring(span(t, lag + dur, lag + dur + 1.1), 2.2, 5) : 0;
    line.setAttribute(
      "d",
      bend > 0
        ? `M${from.x} ${from.y} Q${(from.x + to.x) / 2} ${(from.y + 2 * bend).toFixed(1)} ${to.x} ${to.y}`
        : `M${from.x} ${from.y} L${at.x.toFixed(1)} ${at.y.toFixed(1)}`,
    );
    line.style.stroke = ok ? "var(--sun)" : "#ffffff";
    coin.style.transform = `translate(${(at.x - coinRadius).toFixed(1)}px, ${(at.y - coinRadius).toFixed(1)}px)`;
    coin.style.opacity = ok && arrived ? "0" : t > lag - 0.2 ? "1" : "0";
    root.classList.toggle("waiting", !arrived);
    return t < lag + dur + AFTER;
  };

  /** On a phone the buttons stand under the scene: whoever scrolled past it is led back to see it. */
  const showScene = () => {
    if (near.matches) leadTo(scene.getBoundingClientRect(), "top", 24);
  };

  const play = (k: number, lag: number) => {
    stop?.();
    current = k;
    before = 0;
    measure();
    if (reduce) {
      draw(k, 99, 0);
      return;
    }
    stop = animate((t) => draw(k, t, lag));
  };

  for (const input of inputs)
    input.addEventListener("change", () => {
      if (!input.checked) return;
      remember("try", input.value);
      showScene();
      play(Number(input.value), LAG_CHANGE);
      felt = 0;
    });
  new ResizeObserver(() => {
    measure();
    draw(current, 99, 0);
  }).observe(scene);

  // The page starts with a photo on a screen, played once the scene is in view.
  measure();
  draw(current, 0, 1);
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      measure();
      play(current, LAG_FIRST);
    },
    { threshold: 0.4 },
  );
  io.observe(scene);
}
