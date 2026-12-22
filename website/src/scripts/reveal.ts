/**
 * Small scenes that play once when they come into view: the coins of "Any doubt" (one turns over to a
 * tick, the others to a cross), the coins of the status, the signs of the three questions. With reduced
 * motion everything is already there.
 */
import { reducedMotion, touchScreen } from "./motion";

function once(el: Element, play: () => void, threshold: number): void {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      play();
    },
    { threshold },
  );
  io.observe(el);
}

export function initReveal(): void {
  if (reducedMotion()) return;

  // Quiet background motion runs only while its section is on screen.
  const awake = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle("awake", e.isIntersecting);
  });
  // A phone keeps its frames for the scroll: there only the small things move.
  const touch = touchScreen();
  for (const el of document.querySelectorAll<HTMLElement>("[data-awake]"))
    if (!touch || el.offsetHeight < 200) awake.observe(el);

  for (const el of document.querySelectorAll("[data-reveal]"))
    once(el, () => el.classList.add("in"), 0.3);

  const doubt = document.querySelector<HTMLElement>("[data-doubt] .rows");
  if (doubt)
    once(
      doubt,
      () =>
        [...doubt.children].forEach((row, i) =>
          setTimeout(() => row.classList.add("answered"), i * 340),
        ),
      0.4,
    );
}
