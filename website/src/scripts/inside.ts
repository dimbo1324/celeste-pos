/** Inside: the two bars of lines of code grow from the left when the page opens. */
import { reducedMotion } from "./motion";

export function initInside(root: HTMLElement): void {
  if (reducedMotion()) return;
  const bars = [...root.querySelectorAll<HTMLElement>("[data-bar]")];
  bars.forEach((bar, i) =>
    bar.animate(
      [{ clipPath: "inset(0 100% 0 0 round 999px)" }, { clipPath: "inset(0 0 0 0 round 999px)" }],
      {
        duration: 1400 - i * 400,
        delay: 500 + i * 400,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "backwards",
      },
    ),
  );
}
