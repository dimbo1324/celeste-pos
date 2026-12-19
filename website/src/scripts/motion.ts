/** Small motion helpers shared by the scenes. Times are in seconds. */

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of `t` between `a` and `b`, clamped to 0..1. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const easeOut = (x: number) => 1 - (1 - x) ** 4;
export const smooth = (x: number) => x * x * (3 - 2 * x);
/** Smoothstep of `x` between `a` and `b`. */
export const smoothSpan = (a: number, b: number, x: number) => smooth(span(x, a, b));
/** Overshoots a little and settles: the "yes" of a line that bends. */
export const back = (x: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};
/** A damped spring from 0 to 1: `f` oscillations, `k` damping. */
export const spring = (x: number, f = 2.4, k = 5) =>
  x <= 0 ? 0 : 1 - Math.exp(-k * x) * Math.cos(f * Math.PI * x);

const hex = (c: string) =>
  [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
/** Mix two #rrggbb colours. */
export const mix = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return `#${x
    .map((v, i) =>
      Math.round(lerp(v, y[i] as number, t))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};

/** A screen without hover (a phone, a tablet): the scenes draw lighter versions there. */
export const touchScreen = () => matchMedia("(hover: none)").matches;

/** The system asks for less motion, or the visitor pressed "Less motion" on the site. */
export const reducedMotion = () =>
  document.documentElement.classList.contains("calm") ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs `frame(t)` every animation frame until it returns false. `t` is seconds since start. */
export function animate(frame: (t: number) => boolean | void): () => void {
  let id = 0;
  let start = -1;
  const tick = (now: number) => {
    if (start < 0) start = now;
    if (frame((now - start) / 1000) === false) return;
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
