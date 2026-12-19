/**
 * Lines that draw themselves as the page scrolls. Any SVG path with `data-draw` and
 * `pathLength="1"` is drawn while it rises from 90 % to 45 % of the screen height. Text never
 * waits for them. With reduced motion, or without JavaScript, the lines are simply there.
 */
import { clamp, reducedMotion, smooth } from "./motion";

export function initDraw(): void {
  layoutSteps();
  addEventListener("resize", layoutSteps);
  document.fonts?.ready.then(layoutSteps);
  if (reducedMotion()) return;

  // A long vertical thread (the journal): drawn down to the middle of the screen.
  const thread = document.querySelector<HTMLElement>("[data-thread]");
  if (thread) {
    const pull = () => {
      const r = thread.getBoundingClientRect();
      const k = clamp((innerHeight * 0.62 - r.top) / Math.max(1, r.height));
      thread.style.clipPath = `inset(0 0 ${((1 - k) * 100).toFixed(2)}% 0 round 99px)`;
    };
    addEventListener("scroll", pull, { passive: true });
    addEventListener("resize", pull);
    pull();
  }

  const paths = [...document.querySelectorAll<SVGPathElement>("path[data-draw]")];
  if (!paths.length) return;
  // A line stretched along its box would break into dashes: such a one is uncovered from above.
  const down = (p: SVGPathElement) => p.dataset.draw === "down";
  const ink = (p: SVGPathElement, k: number) => {
    if (down(p)) {
      if (p.ownerSVGElement)
        p.ownerSVGElement.style.clipPath = `inset(-12px -12px ${((1 - k) * 100).toFixed(2)}% -12px)`;
    } else p.style.strokeDashoffset = (1 - k).toFixed(4);
  };
  for (const p of paths) {
    if (!down(p)) p.style.strokeDasharray = "1 1";
    ink(p, 0);
  }

  /** How far down a long line has been read. */
  const reach = (p: SVGPathElement) => {
    const r = (p.ownerSVGElement ?? p).getBoundingClientRect();
    return clamp((innerHeight * 0.72 - r.top) / Math.max(1, r.height));
  };
  const live = new Set<SVGPathElement>();
  const update = () => {
    frame = 0;
    const vh = innerHeight;
    for (const p of live) {
      const top = p.getBoundingClientRect().top;
      const k = clamp((vh * 0.9 - top) / (vh * 0.45));
      ink(p, down(p) ? reach(p) : smooth(k));
    }
  };
  let frame = 0;
  const schedule = () => (frame ||= requestAnimationFrame(update));

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const path = e.target.querySelector<SVGPathElement>("path[data-draw]");
        if (!path) continue;
        if (e.isIntersecting) live.add(path);
        else live.delete(path);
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
 * The line of "Look. Smile. Paid." on wide screens is built from where the columns really are:
 * flat under the first word, a smile under the second, a tick under the third.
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
  const y = top + row * 0.5;
  const dip = row * 0.42;
  const down = row * 0.36;
  const up = row * 0.39;
  const c2 = second.getBoundingClientRect().left - box.left;
  const c3 = third.getBoundingClientRect().left - box.left;
  const P = c3 - c2;
  const x1 = c2 - 0.213 * P;
  const f = (n: number) => n.toFixed(1);

  svg.setAttribute("viewBox", `0 0 ${f(box.width)} ${f(box.height)}`);
  path.setAttribute(
    "d",
    `M-12 ${f(y)} L${f(x1)} ${f(y)} ` +
      `C${f(x1 + 0.17 * P)} ${f(y)} ${f(x1 + 0.223 * P)} ${f(y + dip)} ${f(x1 + 0.521 * P)} ${f(y + dip)} ` +
      `S${f(x1 + 0.872 * P)} ${f(y)} ${f(x1 + 1.043 * P)} ${f(y)} ` +
      `L${f(c3 + 0.009 * P)} ${f(y)} L${f(c3 + 0.19 * P)} ${f(y + down)} L${f(c3 + 0.557 * P)} ${f(y - up)}`,
  );
}
