/**
 * Inside: the languages. Four cables come in side by side, twist into one rope and bend into a smile. Then a
 * light runs along one cable after another, in the order in which a payment needs them, and the
 * language it belongs to is lit in the list. A mouse or a finger on a language or on its cable chooses it,
 * and the rope is a string: whoever runs into it sets it swinging.
 */
import { type BraidShape, along, braid, layerOf } from "../lib/braid";
import { parseJson } from "../lib/json";
import { stringed } from "../lib/string";
import { clamp, easeInOut, reducedMotion, smooth, span, touchScreen } from "./motion";

const STEP = 1 / 300;
const COMES = 2.1; // seconds until the rope is ready
const RUNS = 2.3; // seconds a light runs along a cable
const RESTS = 1.5; // seconds after the last one, before the first one begins again

export function initInside(root: HTMLElement): void {
  const rows = [...root.querySelectorAll<HTMLElement>("[data-row]")];
  const order = rows.map((row) => row.dataset.row ?? "");
  const ropes = [...root.querySelectorAll<SVGSVGElement>("[data-rope]")].map((svg) => ({
    svg,
    shape: parseJson<BraidShape | null>(svg.dataset.shape, null),
    ways: [...svg.querySelectorAll("[data-layer]")].map((layer) => [
      ...layer.querySelectorAll("[data-way]"),
    ]),
    eyes: svg.querySelector<SVGGElement>("[data-eyes]"),
    beads: [...svg.querySelectorAll<SVGCircleElement>("[data-bead]")],
  }));

  const light = (id: string | null) => {
    for (const el of root.querySelectorAll<HTMLElement>("[data-row], [data-cable]"))
      el.classList.toggle("on", (el.dataset.row ?? el.dataset.cable) === id);
  };
  let chosen: string | null = null;
  const choose = (id: string | null) => {
    chosen = id;
    if (id) root.dataset.on = id;
    else delete root.dataset.on;
    light(id);
  };
  for (const el of root.querySelectorAll<HTMLElement>("[data-row], [data-cable]")) {
    const id = el.dataset.row ?? el.dataset.cable ?? null;
    el.addEventListener("pointerenter", () => choose(id));
    el.addEventListener("pointerleave", (event) => {
      // A finger leaves as soon as it is lifted: what it chose stays until it touches something else.
      if (event.pointerType === "mouse") choose(null);
    });
  }
  document.addEventListener("pointerdown", (event) => {
    if (!(event.target as Element).closest("[data-row], [data-cable]")) choose(null);
  });
  if (reducedMotion()) return;

  const touch = touchScreen();
  const string = stringed();
  // A heavy rope: it swings slowly, in the units of a line one long.
  string.size({ width: 1, level: 0, waves: 1.5 });
  let time = 0;
  let twist = 0;
  let turn = -2.4;
  let run = -1; // which light is on its way, and since when
  let since = 0;
  let still = false; // the finished rope is drawn

  /** The rope that is on the screen: the wide one or that of a phone. */
  const rope = () => ropes.find(({ svg }) => svg.clientWidth > 0);

  const draw = () => {
    const one = rope();
    if (!one?.shape) return;
    const { shape, ways, beads, eyes } = one;
    const state = { twist, turn, wave: string.line };
    if (!still) {
      braid(shape, state).forEach((paths, layer) =>
        paths.forEach((d, i) => ways[layer]?.[i]?.setAttribute("d", d)),
      );
      // The eyes open when the smile is there.
      if (eyes) eyes.style.opacity = span(twist, 0.86, 1).toFixed(2);
    }
    const k = run < 0 ? 0 : clamp((time - since) / RUNS);
    const { x, y, z } = along(Math.max(0, run), smooth(k), shape, state);
    beads.forEach((bead, layer) => {
      const shows = run >= 0 && k > 0 && k < 1 && layerOf(z) === layer;
      bead.style.opacity = shows ? "1" : "0";
      if (!shows) return;
      bead.setAttribute("cx", x.toFixed(1));
      bead.setAttribute("cy", y.toFixed(1));
    });
  };

  const next = () => {
    if (run < 0 || time - since < RUNS + (run === order.length - 1 ? RESTS : 0.1)) return;
    if (run === order.length - 1 && !root.classList.contains("winks")) {
      root.classList.add("winks");
      setTimeout(() => root.classList.remove("winks"), 900);
    }
    run = (run + 1) % order.length;
    since = time;
    if (!chosen) light(order[run] ?? null);
  };

  let seen = false;
  let frame = 0;
  let before = 0;
  let odd = false;
  const tick = (ms: number) => {
    frame = 0;
    const dt = clamp(ms / 1000 - before, 0.001, 0.05);
    before = ms / 1000;
    time += dt;
    const k = easeInOut(span(time, 0.35, COMES));
    twist = k;
    turn = -2.4 * (1 - k);
    for (let t = 0; t < dt; t += STEP) string.step(STEP);
    if (run < 0 && time > COMES + 0.3) {
      run = 0;
      since = time;
      if (!chosen) light(order[0] ?? null);
    }
    next();
    // At rest it lies exactly where it was drawn at first.
    const rests = k === 1 && !string.moves;
    if (rests && !still) string.calm();
    odd = !odd;
    if (!touch || odd || k < 1 || rests !== still) draw();
    still = rests;
    if (seen) frame ||= requestAnimationFrame(tick);
  };

  new IntersectionObserver(([entry]) => {
    seen = Boolean(entry?.isIntersecting);
    before = performance.now() / 1000;
    if (seen) frame ||= requestAnimationFrame(tick);
  }).observe(root);
  new ResizeObserver(() => (still = false)).observe(root);

  // Whoever runs into the rope sets it swinging.
  let last: { y: number; t: number } | null = null;
  for (const { svg, shape } of ropes) {
    const strike = (event: PointerEvent, speed: number) => {
      const box = svg.getBoundingClientRect();
      const s = (event.clientX - box.left) / box.width;
      string.flick(s, clamp(speed, -9, 9) * (shape?.deep ?? 0) * 4.2);
      still = false;
    };
    svg.addEventListener("pointermove", (event) => {
      const now = { y: event.clientY, t: event.timeStamp };
      if (last && (event.target as Element).closest("[data-cable]"))
        strike(event, ((now.y - last.y) / Math.max(8, now.t - last.t)) * 0.9);
      last = now;
    });
    svg.addEventListener("pointerdown", (event) => strike(event, 1.6));
    svg.addEventListener("pointerleave", () => (last = null));
  }
  draw();
}
