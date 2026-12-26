/**
 * Inside: the journal is a receipt. The page itself feeds the paper out of the terminal, in CSS; here
 * the terminal lives along with it: its screen names what is being printed and shows how much of the
 * receipt is out, the roller turns, and at the end the paper is cut off.
 */
import { clamp, reducedMotion } from "./motion";

interface Mark {
  /** How much paper is out when this day appears. */
  readonly at: number;
  readonly when: string;
  readonly title: string;
}

export function initJournal(root: HTMLElement): void {
  const roll = root.querySelector<HTMLElement>("[data-roll]");
  const paper = root.querySelector<HTMLElement>("[data-paper]");
  const printer = root.querySelector<HTMLElement>("[data-printer]");
  const title = root.querySelector<HTMLElement>("[data-title-now]");
  const when = root.querySelector<HTMLElement>("[data-now]");
  const printed = root.querySelector<HTMLElement>("[data-printed]");
  if (!roll || !paper || !printer || !title || !when || !printed || reducedMotion()) return;

  const days = [...root.querySelectorAll<HTMLElement>("[data-day]")];
  let marks: Mark[] = [];
  let end = 0;
  let near = false;
  let frame = 0;
  let rest = 0;

  const measure = () => {
    marks = days.map((day) => ({
      at: day.offsetTop + (day.offsetParent === roll ? 0 : paper.offsetTop),
      when: day.dataset.when ?? "",
      title: day.dataset.title ?? "",
    }));
    end = paper.offsetTop + paper.offsetHeight;
    tick();
  };

  /** New words come up from below, as on a real till. */
  const write = (el: HTMLElement, text: string) => {
    if (el.textContent === text) return;
    el.textContent = text;
    el.animate(
      { transform: ["translateY(60%)", "none"], opacity: [0, 1] },
      { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  };

  const tick = () => {
    frame = 0;
    const out = printer.offsetTop;
    const now =
      marks[
        Math.max(
          0,
          marks.findLastIndex((mark) => mark.at <= out - 12),
        )
      ];
    if (!now) return;
    write(when, now.when);
    write(title, now.title);
    printed.style.setProperty(
      "--printed",
      clamp((out - paper.offsetTop) / (end - paper.offsetTop)).toFixed(4),
    );
    printer.style.setProperty("--feed", `${(-out % 5).toFixed(1)}px`);
    roll.classList.toggle("fed", out > paper.offsetTop);
    roll.classList.toggle("done", out > end);
  };

  const scrolled = () => {
    if (!near) return;
    frame ||= requestAnimationFrame(tick);
    roll.classList.add("feeding");
    clearTimeout(rest);
    rest = window.setTimeout(() => roll.classList.remove("feeding"), 140);
  };

  // A jump (a link, the End key, a page that comes back) is over before this is told: it counts too.
  new IntersectionObserver((entries) => {
    near = entries.some((e) => e.isIntersecting);
    if (near) frame ||= requestAnimationFrame(tick);
  }).observe(roll);
  new ResizeObserver(measure).observe(paper);
  addEventListener("scroll", scrolled, { passive: true });
  measure();
}
