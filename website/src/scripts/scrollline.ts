/**
 * The line of the scroll (see ScrollLine.astro): where the page is, the line bends into a smile and
 * two dots ride above it. The sign follows with a little inertia and bends deeper the faster it
 * goes; at the end of the page it opens wide. Over the languages the line is cut, and their emblem goes
 * in the gap. It draws only while something moves. On a touch screen it
 * lies at the very edge and is smaller, so it does not run through the words that are read; where the
 * bar of pages hangs over it, even its widest smile fits below the bar.
 */
import { clamp, lerp, reducedMotion, smooth, span, touchScreen } from "./motion";

/** Where the bar of pages is: the same query as in the styles of Dock.astro. */
const DOCK = "(max-width: 47.99rem) and (min-height: 30rem)";

/** A smile, px: how high the line lies over the edge of the window, how deep it bends and how much
 * deeper in a hurry, half its width; how far apart and how high its eyes are, and how big. */
interface Smile {
  lift: number;
  deep: number;
  more: number;
  half: number;
  apart: number;
  up: number;
  eye: number;
}
const ON_THE_WAY: Smile = { lift: 17, deep: 9, more: 5, half: 19, apart: 7, up: 8, eye: 2.5 };
const AT_THE_EDGE: Smile = { lift: 10, deep: 7, more: 2, half: 15, apart: 5.5, up: 6, eye: 2 };
const WIDE: Smile = { lift: 22, deep: 17, more: 0, half: 27, apart: 9.5, up: 11, eye: 3.3 };
/** The widest smile below the bar of pages: the strip there is 22 px high. */
const TUCKED: Smile = { lift: 10.5, deep: 8, more: 0, half: 23, apart: 8, up: 7, eye: 2.3 };

export function initScrollLine(root: HTMLElement): void {
  const rail = root.querySelector<SVGPathElement>("[data-sline-rail]");
  const done = [...root.querySelectorAll<SVGPathElement>("[data-sline-done]")];
  const dots = [...root.querySelectorAll<SVGCircleElement>("[data-sline-dot]")];
  const ink = root.querySelector<SVGLinearGradientElement>("[data-sline-ink]");
  const grip = root.querySelector<HTMLElement>("[data-sline-grip]");
  const strip = root.querySelector<HTMLElement>("[data-sline-strip]");
  if (!rail || !ink || !grip || !strip) return;
  const html = document.documentElement;
  const reduce = reducedMotion();

  const touch = touchScreen();
  const dock = matchMedia(DOCK);
  let way = ON_THE_WAY;
  let end = WIDE;
  let W = 1;
  let H = 52;
  let max = 0;
  let x = -1;
  let bend = way.deep;
  let wide = 0; // 0 on the way, 1 at the end of the page
  let sign = 0; // 1 over the languages: the smile lies flat, and the line opens for an emblem

  const PAD = 34;
  const goal = () => PAD + (W - 2 * PAD) * clamp(max ? scrollY / max : 0);

  const draw = (gap: number) => {
    const y = H - lerp(lerp(way.lift, end.lift, wide), touch ? 19 : 24, sign);
    const f = (n: number) => n.toFixed(1);
    const s = lerp(lerp(way.half, end.half, wide), touch ? 27 : 32, sign);
    const q = lerp(bend, end.deep, wide) * (1 - smooth(span(sign, 0, 0.45)));
    // The same curve as in the menu: the line comes in flat, dips between two corners, goes on.
    const dip = (from: number, to: number) =>
      `C${f(from + s * 0.42)} ${f(y + q * 1.33)} ${f(to - s * 0.42)} ${f(y + q * 1.33)} ${f(to)} ${f(y)}`;

    const cut = s * span(sign, 0.35, 0.9);
    const line =
      `M-10 ${f(y)} L${f(x - s)} ${f(y)} ` +
      (sign < 0.35
        ? dip(x - s, x + s)
        : cut < s
          ? `L${f(x - cut)} ${f(y)} M${f(x + cut)} ${f(y)} L${f(x + s)} ${f(y)}`
          : "");
    for (const p of done) p.setAttribute("d", line);
    rail.setAttribute("d", `M${f(x + s)} ${f(y)} L${W + 10} ${f(y)}`);
    const lag = clamp(gap * -0.08, -5, 5);
    dots.forEach((dot, i) => {
      const side = i ? 1 : -1;
      dot.setAttribute("cx", f(x + side * lerp(way.apart, end.apart, wide) + lag));
      dot.setAttribute("cy", f(y - lerp(way.up, end.up, wide)));
      dot.setAttribute("r", f(lerp(way.eye, end.eye, wide)));
      dot.style.opacity = f(1 - span(sign, 0, 0.35));
    });
    // The colours of a language lie on the part that is behind, the brightest at its emblem.
    ink.setAttribute("x2", f(lerp(W, Math.max(60, x), sign)));
    if (sign > 0) {
      grip.style.setProperty("--roll", ((x - PAD) / 15).toFixed(3));
      grip.style.setProperty("--lean", f(clamp(gap * 0.5, -16, 16)));
    }
    grip.style.transform = `translate(${f(x)}px, ${f(y - 9)}px)`;
  };

  let frame = 0;
  const tick = () => {
    frame = 0;
    const to = goal();
    const gap = to - x;
    x = reduce || x < 0 ? to : x + gap * 0.24;
    const deep = way.deep + Math.min(way.more, Math.abs(gap) * 0.12);
    const open = max > 0 && scrollY >= max - 2 ? 1 : 0;
    bend = reduce ? way.deep : lerp(bend, deep, 0.3);
    wide = reduce ? open : lerp(wide, open, 0.2);
    const over = html.dataset.shot ? 1 : 0;
    sign = reduce ? over : lerp(sign, over, 0.16);
    const still =
      Math.abs(to - x) < 0.15 &&
      Math.abs(bend - way.deep) < 0.05 &&
      Math.abs(wide - open) + Math.abs(sign - over) < 0.01;
    if (still) {
      x = to;
      bend = way.deep;
      wide = open;
      sign = over;
    } else schedule();
    draw(to - x);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const measure = () => {
    max = html.scrollHeight - innerHeight;
    way = touch || dock.matches ? AT_THE_EDGE : ON_THE_WAY;
    end = dock.matches ? TUCKED : WIDE;
    root.hidden = max < 160;
    if (root.hidden) return;
    W = root.clientWidth;
    H = root.clientHeight;
    x = goal();
    draw(0);
    schedule();
  };

  addEventListener("scroll", schedule, { passive: true });
  new MutationObserver(schedule).observe(html, {
    attributes: true,
    attributeFilter: ["data-shot"],
  });
  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(document.body);
  measure();

  // A mouse: click the line to go there, drag the smile to scroll.
  const place = (clientX: number) => clamp((clientX - PAD) / Math.max(1, W - 2 * PAD)) * max;
  let grab: { id: number; dx: number; moved: boolean } | null = null;
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const onGrip = grip.contains(e.target as Node);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    grab = { id: e.pointerId, dx: onGrip ? e.clientX - x : 0, moved: false };
    root.classList.add("dragging");
    if (!onGrip) scrollTo({ top: place(e.clientX), behavior: reduce ? "instant" : "smooth" });
  };
  const move = (e: PointerEvent) => {
    if (!grab || e.pointerId !== grab.id) return;
    if (!grab.moved && Math.abs(e.movementX) < 1) return;
    grab.moved = true;
    scrollTo({ top: place(e.clientX - grab.dx), behavior: "instant" });
  };
  const up = (e: PointerEvent) => {
    if (!grab || e.pointerId !== grab.id) return;
    grab = null;
    root.classList.remove("dragging");
  };
  for (const el of [grip, strip]) {
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }
}
