/**
 * "Look. Smile. Paid." on a phone (Steps.astro): the three words take turns in one place while the
 * page goes by, and the line under them is one and the same wire (src/lib/wire.ts): flat, then a smile
 * with its two dots, then a tick. The finger leads it, both ways; the wire follows a little late and
 * swings. Without motion the three stand under each other, each with a piece of line.
 */
import { nearest, wire } from "../lib/wire";
import { clamp, reducedMotion, smoothSpan } from "./motion";

const SPRING = 130; // how hard the wire follows the finger
const DAMP = 12; // and how soon it stops swinging

export function initWalk(root: HTMLElement): void {
  const walk = root.querySelector<HTMLElement>("[data-walk]");
  const stand = root.querySelector<HTMLElement>("[data-walk-stand]");
  const svg = root.querySelector<SVGSVGElement>("[data-wire]");
  const path = svg?.querySelector("path");
  const dots = [...(svg?.querySelectorAll("circle") ?? [])];
  const steps = [...root.querySelectorAll<HTMLElement>("[data-step]")];
  if (!walk || !stand || !svg || !path || reducedMotion()) return;

  let size = { w: 0, h: 0 };
  let at = 0;
  let speed = 0;
  let last = 0;
  let frame = 0;
  let near = false;

  /** Where the finger has led it: 0 a look, 1 a smile, 2 paid, with a rest at each. */
  const goal = () => {
    const room = walk.offsetHeight - stand.offsetHeight;
    const gone = stand.getBoundingClientRect().top - walk.getBoundingClientRect().top;
    const k = clamp(gone / Math.max(1, room));
    return smoothSpan(0.16, 0.42, k) + smoothSpan(0.58, 0.84, k);
  };
  const draw = () => {
    path.setAttribute("d", wire(at, size.w, size.h));
    const sign = clamp(1 - Math.abs(at - 1) * 3.2);
    dots.forEach((dot, i) => {
      dot.setAttribute("cx", (size.w * (i ? 0.585 : 0.415)).toFixed(1));
      dot.setAttribute("cy", (size.h * 0.2).toFixed(1));
      dot.setAttribute("r", (7 * sign).toFixed(2));
    });
    const now = nearest(at);
    steps.forEach((step, i) => {
      step.classList.toggle("on", i === now);
      step.classList.toggle("was", i < now);
    });
  };
  const tick = (now: number) => {
    frame = 0;
    if (!size.w) return;
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
    last = now;
    const to = goal();
    speed += ((to - at) * SPRING - speed * DAMP) * dt;
    at += speed * dt;
    const still = Math.abs(to - at) < 0.002 && Math.abs(speed) < 0.01;
    if (still) at = to;
    draw();
    if (still) last = 0;
    else schedule();
  };
  const schedule = () => {
    if (near) frame ||= requestAnimationFrame(tick);
  };
  const measure = () => {
    size = { w: svg.clientWidth, h: svg.clientHeight };
    const title = steps[0]?.querySelector("h2");
    if (!size.w || !title) return;
    // The line lies between the word and its sentence, wherever the language puts them.
    const top = title.getBoundingClientRect().bottom - stand.getBoundingClientRect().top;
    svg.style.top = `${top.toFixed(1)}px`;
    svg.setAttribute("viewBox", `0 0 ${size.w} ${size.h}`);
    at = goal();
    speed = 0;
    draw();
  };
  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      schedule();
    },
    { rootMargin: "20% 0px" },
  ).observe(walk);
  addEventListener("scroll", schedule, { passive: true });
  new ResizeObserver(measure).observe(stand);
  measure();
}
