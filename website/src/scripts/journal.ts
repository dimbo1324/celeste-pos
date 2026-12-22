/**
 * Inside: the journal is a receipt. The page itself feeds the paper out of the terminal, in CSS; here
 * the terminal lives along with it: its screen counts the lines of code and names the day that is
 * being printed, the roller turns, and at the end the paper is cut off.
 */
import { lerp, reducedMotion, smoothSpan } from "./motion";

interface Mark {
  /** How much paper is out when this day appears. */
  readonly at: number;
  readonly lines: number;
  readonly when: string;
}

export function initJournal(root: HTMLElement): void {
  const roll = root.querySelector<HTMLElement>("[data-roll]");
  const paper = root.querySelector<HTMLElement>("[data-paper]");
  const printer = root.querySelector<HTMLElement>("[data-printer]");
  const count = root.querySelector<HTMLElement>("[data-count]");
  const when = root.querySelector<HTMLElement>("[data-now]");
  if (!roll || !paper || !printer || !count || !when || reducedMotion()) return;

  const num = new Intl.NumberFormat(root.dataset.intl);
  const days = [...root.querySelectorAll<HTMLElement>("[data-day]")];
  let marks: Mark[] = [];
  let end = 0;
  let near = false;
  let frame = 0;
  let rest = 0;

  const measure = () => {
    marks = days.map((day) => ({
      at: day.offsetTop + (day.offsetParent === roll ? 0 : paper.offsetTop),
      lines: Number(day.dataset.lines),
      when: day.dataset.when ?? "",
    }));
    end = paper.offsetTop + paper.offsetHeight;
    tick();
  };

  const name = (text: string) => {
    if (when.textContent === text) return;
    when.textContent = text;
    when.animate(
      { transform: ["translateY(90%)", "none"], opacity: [0, 1] },
      { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  };

  const tick = () => {
    frame = 0;
    const out = printer.offsetTop;
    const i = Math.max(
      0,
      marks.findLastIndex((mark) => mark.at <= out - 12),
    );
    const [now, next] = [marks[i], marks[i + 1]];
    if (!now) return;
    const way = next ? (out - 12 - now.at) / (next.at - now.at) : 0;
    const lines = next ? lerp(now.lines, next.lines, smoothSpan(0.25, 1, way)) : now.lines;
    const text = num.format(Math.round(lines / 100) * 100);
    if (count.textContent !== text) count.textContent = text;
    name(now.when);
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
