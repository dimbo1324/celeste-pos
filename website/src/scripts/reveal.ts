/**
 * Small scenes that play once when they come into view: the "Any doubt" lines (one smiles, the
 * others try and fall flat, then their answers appear), the underline of "0.3 seconds", the line
 * of the footer that bends under its own weight. With reduced motion everything is already there.
 */
import { LINE_IDLE, SUN } from "../lib/palette";
import {
  animate,
  back,
  clamp,
  lerp,
  mix,
  reducedMotion,
  smooth,
  spring,
  touchScreen,
} from "./motion";

const smile = (w: number, h: number, y: number) =>
  `M6 ${y.toFixed(2)} C${w * 0.26} ${(y + h * 1.3).toFixed(2)} ${w * 0.74} ${(y + h * 1.3).toFixed(2)} ${w - 6} ${y.toFixed(2)}`;
const footLine = (q: number) =>
  `M-10 20 L520 20 C600 20 620 ${q.toFixed(2)} 720 ${q.toFixed(2)} S840 20 920 20 L1450 20`;

function once(el: Element, play: () => void, threshold = 0.35): void {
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

  const doubt = document.querySelector<HTMLElement>("[data-doubt]");
  if (doubt) {
    const rows = [...doubt.querySelectorAll<HTMLElement>("[data-row]")];
    for (const row of rows) row.querySelector("path")?.setAttribute("d", smile(160, 0, 20));
    const list = doubt.querySelector(".rows") ?? doubt;
    once(list, () => rows.forEach((row, i) => setTimeout(() => playRow(row, i), i * 260)), 0.4);
  }

  // Rows of smiles (the three questions): each line starts flat and grey and smiles in turn.
  for (const group of document.querySelectorAll<HTMLElement>("[data-smiles]")) {
    const paths = [...group.querySelectorAll<SVGPathElement>("path[data-smile]")];
    const w = 150;
    for (const p of paths) {
      p.setAttribute("d", smile(w, 0, 22));
      p.style.stroke = LINE_IDLE;
    }
    once(
      group.querySelector("ul") ?? group,
      () =>
        paths.forEach((p, i) =>
          setTimeout(
            () =>
              animate((t) => {
                const k = clamp(t / 0.7);
                p.setAttribute("d", smile(w, 36 * back(k), lerp(22, 6, clamp(k * 1.4))));
                p.style.stroke = mix(LINE_IDLE, SUN, smooth(k));
                return k < 1;
              }),
            i * 420,
          ),
        ),
      0.35,
    );
  }

  const foot = document.querySelector<SVGPathElement>("[data-foot-line] path");
  const footSvg = foot?.ownerSVGElement;
  if (foot && footSvg) {
    foot.setAttribute("d", footLine(20));
    once(
      footSvg,
      () =>
        animate((t) => {
          const p = clamp(t / 1.3);
          foot.setAttribute("d", footLine(20 + 50 * spring(p, 2.2, 5)));
          return p < 1;
        }),
      0.8,
    );
  }
}

function playRow(row: HTMLElement, i: number): void {
  const path = row.querySelector("path");
  if (!path) return;
  animate((t) => {
    const p = clamp(t / 0.6);
    if (i === 0) {
      path.setAttribute("d", smile(160, Math.max(0, 32 * back(p)), lerp(20, 6, clamp(p * 1.4))));
    } else {
      path.setAttribute("d", smile(160, 17 * Math.sin(Math.PI * p) * (1 - p * 0.2), 20));
    }
    if (p > 0.45) row.classList.add("answered");
    return p < 1;
  });
}
