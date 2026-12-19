/**
 * Try to fool it. The coin leaves the terminal and runs along the line through the four gates.
 * Every gate it passes lights up with a tick; the first one that does not let it through turns
 * coral, shows a cross and shakes, and the gates behind it stay dim. A real customer passes all
 * four, the coin reaches the bank, and the line smiles. The line, the coin and the shake follow
 * the discs as the page lays them out: across on a wide screen, down on a phone.
 */
import { recall, remember, returned } from "./memory";
import { animate, reducedMotion, smooth, span, spring } from "./motion";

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
const SMILE = 30; // px: how deep the line bends for a real customer, across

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
  const gates = [...root.querySelectorAll<HTMLElement>("[data-gate]")];
  const inputs = [...root.querySelectorAll<HTMLInputElement>("[data-try]")];
  if (!scene || !svg || !line || !rail || !coin || !start || !end || !bank || gates.length !== 4)
    return;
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
  let down = false;
  const centre = (el: HTMLElement, box: DOMRect): Point => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  };
  const measure = () => {
    const box = scene.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
    from = centre(start, box);
    to = centre(end, box);
    centres = discs.map((d) => centre(d, box));
    radius = (discs[0]?.offsetWidth ?? 0) / 2;
    coinRadius = coin.offsetWidth / 2;
    down = Math.abs(to.x - from.x) < Math.abs(to.y - from.y);
  };

  /** A point on the road, `u` px from the terminal. */
  const along = (u: number): Point => {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const k = u / length;
    return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
  };
  const distance = (p: Point) => Math.hypot(p.x - from.x, p.y - from.y);

  const draw = (k: number, t: number, lag: number) => {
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
    const bend = ok && !down ? SMILE * spring(span(t, lag + dur, lag + dur + 1.1), 2.2, 5) : 0;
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

  const play = (k: number, lag: number) => {
    stop?.();
    current = k;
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
      play(Number(input.value), LAG_CHANGE);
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
