/**
 * The picture that changes as the page goes by (FaceMorph.astro): a snapshot, then numbers, then an ID.
 * Where it is on the screen says how far it is, so the finger leads it, both ways. The sentence that
 * belongs to what is seen now stands out from the other two.
 */
import { clamp, reducedMotion, smoothSpan } from "./motion";

/** Where on the screen it starts to change and where it is done, as shares of the height. */
const FROM = 0.84;
const UNTIL = 0.3;

export function initMorph(root: HTMLElement): void {
  if (reducedMotion()) return;
  const lines = [...(root.parentElement?.querySelectorAll<HTMLElement>("[data-morph-line]") ?? [])];
  let frame = 0;
  let near = false;
  const update = () => {
    frame = 0;
    const r = root.getBoundingClientRect();
    if (!r.height) return;
    const middle = (r.top + r.height / 2) / innerHeight;
    const t = clamp((FROM - middle) / (FROM - UNTIL));
    const a = smoothSpan(0.1, 0.46, t);
    const b = smoothSpan(0.62, 0.94, t);
    root.style.setProperty("--a", a.toFixed(3));
    root.style.setProperty("--b", b.toFixed(3));
    const now = b > 0.5 ? 2 : a > 0.5 ? 1 : 0;
    lines.forEach((line, i) => line.classList.toggle("now", i === now));
  };
  const schedule = () => {
    if (near) frame ||= requestAnimationFrame(update);
  };
  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      schedule();
    },
    { rootMargin: "20% 0px" },
  ).observe(root);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  update();
}
