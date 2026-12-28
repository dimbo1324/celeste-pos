/**
 * Lines that draw themselves as the page scrolls. Any SVG path with `data-draw` and
 * `pathLength="1"` is drawn while it rises from 90 % to 45 % of the screen height. Text never
 * waits for them. With reduced motion, or without JavaScript, the lines are simply there.
 * A picture of several lines draws them in turn: `data-draw="0.8 1"` is the last fifth of the way.
 */
import { stepsLine } from "../lib/steps-line";
import { clamp, reducedMotion, smooth, span } from "./motion";

export function initDraw(): void {
  layoutSteps();
  addEventListener("resize", layoutSteps);
  document.fonts?.ready.then(layoutSteps);
  if (reducedMotion()) return;

  const paths = [...document.querySelectorAll<SVGPathElement>("path[data-draw]")];
  if (!paths.length) return;
  const ink = (p: SVGPathElement, k: number) => {
    const [from = 0, to = 1] = p.dataset.draw ? p.dataset.draw.split(" ").map(Number) : [];
    const part = span(k, from, to);
    p.style.strokeDashoffset = (1 - part).toFixed(4);
    // A round cap would leave a dot where a line has not begun yet.
    p.style.visibility = part ? "" : "hidden";
  };
  for (const p of paths) {
    p.style.strokeDasharray = "1 1";
    ink(p, 0);
  }

  const live = new Set<Element>();
  const update = () => {
    frame = 0;
    const vh = innerHeight;
    for (const picture of live) {
      const own = picture.querySelectorAll<SVGPathElement>("path[data-draw]");
      const top = Math.min(...[...own].map((p) => p.getBoundingClientRect().top));
      const k = smooth(clamp((vh * 0.9 - top) / (vh * 0.45)));
      for (const p of own) ink(p, k);
    }
  };
  let frame = 0;
  const schedule = () => (frame ||= requestAnimationFrame(update));

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) live.add(e.target);
        else live.delete(e.target);
      }
      schedule();
    },
    { rootMargin: "15% 0px" },
  );
  for (const p of paths) if (p.ownerSVGElement) io.observe(p.ownerSVGElement);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
}

/**
 * The line of "Look. Smile. Paid." on wide screens is built from where the columns really are
 * (its shape: src/lib/steps-line.ts).
 */
function layoutSteps(): void {
  const section = document.querySelector<HTMLElement>("[data-steps]");
  const svg = section?.querySelector<SVGSVGElement>("[data-steps-svg]");
  const path = section?.querySelector<SVGPathElement>("[data-steps-path]");
  if (!section || !svg || !path || getComputedStyle(svg).display === "none") return;
  const steps = [...section.querySelectorAll<HTMLElement>("[data-step]")];
  const [first, second, third] = steps;
  if (!first || !second || !third) return;

  const box = section.getBoundingClientRect();
  const title = first.querySelector("h2")?.getBoundingClientRect();
  const text = first.querySelector("p")?.getBoundingClientRect();
  if (!title || !text) return;
  const top = title.bottom - box.top;
  const row = text.top - title.bottom;
  const rtl = getComputedStyle(section).direction === "rtl";
  /** How far a word begins from the edge the reading starts at. */
  const start = (step: HTMLElement) => {
    const r = step.getBoundingClientRect();
    return rtl ? box.right - r.right : r.left - box.left;
  };
  const { line, tick } = stepsLine({
    width: box.width,
    second: start(second),
    third: start(third),
    y: top + row * 0.5,
    dip: row * 0.42,
    down: row * 0.36,
    up: row * 0.39,
    rtl,
  });
  svg.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
  path.setAttribute("d", line);
  svg.querySelector("[data-steps-tick]")?.setAttribute("d", tick);
}
