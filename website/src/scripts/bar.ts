/**
 * On a phone the browser's own bar, or the status bar of the installed terminal, takes the colour of
 * what is at the top of the screen: night, sky, white, the ground of a language. The small screen ends where the
 * phone does. A form, the terminal or a photo on the whole screen colours it as well.
 */
import { ends, tint } from "../lib/tint";

const OVER = "dialog[open], [data-menu]:popover-open";

export function initBar(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const parts = [...document.querySelectorAll<HTMLElement>("[data-anchor]")];
  if (!meta || !parts.length || !matchMedia("(hover: none)").matches) return;
  const html = document.documentElement;
  const night = meta.content;
  let boxes: { top: number; height: number }[] = [];
  let frame = 0;

  const measure = () => {
    boxes = parts.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, height: r.height };
    });
  };
  const colour = (el: Element, k: number) => {
    const { backgroundImage, backgroundColor } = getComputedStyle(el);
    const pair = ends(backgroundImage, backgroundColor);
    return pair ? tint(pair, k) : night;
  };
  const update = () => {
    frame = 0;
    const over = [...document.querySelectorAll(OVER)].at(-1);
    let now = night;
    if (over) now = colour(over, 0);
    else {
      const at = Math.max(
        0,
        boxes.findLastIndex((box) => box.top <= scrollY + 1),
      );
      const part = parts[at];
      const box = boxes[at];
      // The day of the first screen lies over its night in a layer of its own.
      const day = html.dataset.top === "sky" ? part?.querySelector(".sky-day") : null;
      if (part && box) now = colour(day ?? part, (scrollY - box.top) / Math.max(1, box.height));
    }
    if (meta.content !== now) meta.content = now;
  };
  const schedule = () => (frame ||= requestAnimationFrame(update));

  addEventListener("scroll", schedule, { passive: true });
  document.addEventListener("toggle", schedule, true);
  new MutationObserver(schedule).observe(html, {
    attributes: true,
    attributeFilter: ["data-theme", "data-top"],
  });
  const opened = new MutationObserver(schedule);
  for (const dialog of document.querySelectorAll("dialog"))
    opened.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  new ResizeObserver(() => {
    measure();
    schedule();
  }).observe(document.body);
  measure();
  schedule();
}
