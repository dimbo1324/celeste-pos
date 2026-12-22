/**
 * The picture that changes as the page goes by (FaceMorph.astro): a snapshot, then numbers, then an ID.
 * On a phone its place on the screen says how far it is; on a wide screen it stands still beside the
 * sentences and the length of the section says it. Either way the scroll leads it, both ways. The
 * sentence that belongs to what is seen now stands out from the other two, and the line beside it fills.
 */
import { clamp, lerp, reducedMotion, smoothSpan, span, touchScreen } from "./motion";

/** Where on the screen it starts to change and where it is done, as shares of the height. */
const FROM = 0.84;
const UNTIL = 0.3;
/** When each sentence is told, in parts of the whole way. */
const TOLD = [
  [0, 0.28],
  [0.28, 0.76],
  [0.76, 1],
] as const;

export function initMorph(root: HTMLElement): void {
  if (reducedMotion()) return;
  const wrap = root.parentElement;
  const section = root.closest("section");
  const tilt = root.querySelector<HTMLElement>("[data-morph-tilt]");
  if (!wrap || !section || !tilt) return;
  const lines = [...wrap.querySelectorAll<HTMLElement>("[data-morph-line]")];
  let frame = 0;
  let near = false;
  let pinned = false;
  let now = -1;

  const far = () => {
    if (pinned) {
      const r = section.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - innerHeight));
    }
    const r = root.getBoundingClientRect();
    return clamp((FROM - (r.top + r.height / 2) / innerHeight) / (FROM - UNTIL));
  };
  const update = () => {
    frame = 0;
    const t = far();
    const a = smoothSpan(0.12, 0.46, t);
    const b = smoothSpan(0.62, 0.92, t);
    root.style.setProperty("--s", span(t, 0, 0.13).toFixed(3));
    root.style.setProperty("--a", a.toFixed(3));
    root.style.setProperty("--b", b.toFixed(3));
    const next = b > 0.5 ? 2 : a > 0.5 ? 1 : 0;
    lines.forEach((line, i) => {
      const [from, until] = TOLD[i] ?? [0, 1];
      line.style.setProperty("--told", span(t, from, until).toFixed(3));
      if (next !== now) line.classList.toggle("now", i === next);
    });
    now = next;
  };
  const schedule = () => {
    if (near) frame ||= requestAnimationFrame(update);
  };
  const measure = () => {
    pinned = getComputedStyle(wrap).position === "sticky";
    frame ||= requestAnimationFrame(update);
  };
  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      schedule();
    },
    { rootMargin: "20% 0px" },
  ).observe(section);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", measure);
  measure();

  // A mouse: the picture turns a little towards it.
  if (touchScreen()) return;
  let [x, y, toX, toY, turning] = [0, 0, 0, 0, false];
  const turn = () => {
    x = lerp(x, toX, 0.08);
    y = lerp(y, toY, 0.08);
    tilt.style.transform = `rotateX(${y.toFixed(2)}deg) rotateY(${x.toFixed(2)}deg)`;
    turning = Math.abs(x - toX) + Math.abs(y - toY) > 0.02;
    if (turning) requestAnimationFrame(turn);
  };
  section.addEventListener("pointermove", (event) => {
    toX = lerp(-13, 13, event.clientX / innerWidth);
    toY = lerp(9, -9, event.clientY / innerHeight);
    if (turning) return;
    turning = true;
    requestAnimationFrame(turn);
  });
}
