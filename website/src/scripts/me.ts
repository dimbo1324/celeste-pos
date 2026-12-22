/**
 * The photo rolls in like the coin and the line takes its weight; on hover (or a tap) Dmitrii
 * turns to the visitor. The line is laid out under wherever the photo really is.
 */
import { animate, clamp, lerp, reducedMotion, span, smooth } from "./motion";

export function initMe(root: HTMLElement): void {
  const photo = root.querySelector<HTMLButtonElement>("[data-me-photo]");
  const roll = root.querySelector<HTMLElement>("[data-me-roll]");
  const svg = root.querySelector<SVGSVGElement>("[data-me-line]");
  const path = svg?.querySelector("path");
  if (!photo || !roll || !svg || !path) return;

  let sag = 1; // 0: the line flat, 1: bent under the photo
  const draw = () => {
    const box = root.getBoundingClientRect();
    const pic = photo.getBoundingClientRect();
    const D = pic.width;
    const k = D / 440;
    const cx = pic.left + D / 2 - box.left;
    const h = svg.getBoundingClientRect().height || 60;
    const y = h / 6;
    const q = y + 36 * k * sag;
    // The bent part rests just under the photo's lowest point.
    svg.style.top = `${(pic.bottom - box.top - 28 * k - y).toFixed(1)}px`;
    svg.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${h.toFixed(1)}`);
    const f = (n: number) => n.toFixed(1);
    path.setAttribute(
      "d",
      `M-10 ${f(y)} L${f(cx - 0.577 * D)} ${f(y)} C${f(cx - 0.305 * D)} ${f(y)} ${f(cx - 0.264 * D)} ${f(q)} ${f(cx)} ${f(q)} ` +
        `S${f(cx + 0.305 * D)} ${f(y)} ${f(cx + 0.577 * D)} ${f(y)} L${f(box.width + 10)} ${f(y)}`,
    );
  };
  draw();
  addEventListener("resize", draw);

  // A tap turns him; hover does it with CSS.
  photo.addEventListener("click", () => {
    photo.setAttribute(
      "aria-pressed",
      photo.getAttribute("aria-pressed") === "true" ? "false" : "true",
    );
  });

  if (reducedMotion()) return;

  const R = () => photo.getBoundingClientRect().width / 2;
  // It comes in over the edge that its column is at, never across the words: from the right in Arabic.
  const outside = () => {
    const { left, right } = photo.getBoundingClientRect();
    return document.documentElement.dir === "rtl" ? innerWidth - left + 40 : -(right + 40);
  };
  const before = outside();
  roll.style.transform = `translateX(${before}px) rotate(${before / R()}rad)`;
  sag = 0;
  draw();

  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      const away = outside();
      animate((t) => {
        const p = span(t, 0, 1.55);
        const e = 1 - (1 - p) ** 2.4;
        const landed = Math.max(0, t - 1.55);
        const wob = p >= 1 ? 30 * Math.exp(-3 * landed) * Math.sin(landed * 7) * (R() / 220) : 0;
        const dx = lerp(away, 0, e) + wob;
        sag = smooth(span(p, 0.55, 1));
        const lift = (1 - sag) * 36 * (R() / 220);
        roll.style.transform = `translate(${dx.toFixed(1)}px, ${(-lift).toFixed(1)}px) rotate(${(dx / R()).toFixed(3)}rad)`;
        draw();
        if (t < 2.6) return true;
        roll.style.transform = "";
        sag = 1;
        draw();
        return false;
      });
    },
    { threshold: clamp(0.35) },
  );
  io.observe(photo);
}
