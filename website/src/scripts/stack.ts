/**
 * The cards "Who I'd like to meet" on a phone lie down one on another as the page goes by
 * (People.astro). The browser holds them by itself (position: sticky); here is where each one stops,
 * so the titles of those below stay in sight in every language, and how far a covered one sinks.
 */
import { clamp, reducedMotion } from "./motion";

const ROOF = 84; // px from the top of the screen to the first card: the menu passes there
const SHOWN = 14; // px of a covered card that show under its title
const SINK = 0.045; // how much smaller a covered card gets

export function initStack(list: HTMLElement): void {
  const items = [...list.children] as HTMLElement[];
  const narrow = matchMedia("(max-width: 63.99rem)");
  if (reducedMotion() || items.length < 2) return;
  let tops: number[] = [];
  let frame = 0;
  let near = false;

  const measure = () => {
    let top = ROOF;
    tops = items.map((item) => {
      const here = top;
      const title = item.querySelector<HTMLElement>("[data-card-title]");
      top += (title ? title.offsetTop + title.offsetHeight : 0) + SHOWN;
      return here;
    });
    // A screen too low for the pile: the last card must be seen whole, so they simply go by.
    const whole = (tops.at(-1) ?? 0) + (items.at(-1)?.offsetHeight ?? 0);
    const piles = narrow.matches && whole <= innerHeight - 8;
    list.classList.toggle("piles", piles);
    items.forEach((item, i) => {
      item.style.top = piles ? `${tops[i]}px` : "";
      if (!piles) item.style.transform = "";
    });
    schedule();
  };

  const tick = () => {
    frame = 0;
    if (!list.classList.contains("piles")) return;
    const at = items.map((item) => item.getBoundingClientRect().top);
    items.forEach((item, i) => {
      const next = at[i + 1];
      if (next === undefined) return;
      const height = item.offsetHeight;
      const rest = (tops[i + 1] ?? 0) - (tops[i] ?? 0);
      // 0 while the next card is below it, 1 when it lies where it stays.
      const under = clamp((height - (next - (tops[i] ?? 0))) / Math.max(1, height - rest));
      item.style.transform = under ? `scale(${(1 - SINK * under).toFixed(4)})` : "";
    });
  };
  const schedule = () => {
    if (near) frame ||= requestAnimationFrame(tick);
  };
  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      schedule();
    },
    { rootMargin: "20% 0px" },
  ).observe(list);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", measure);
  document.fonts?.ready.then(measure);
  measure();
}
