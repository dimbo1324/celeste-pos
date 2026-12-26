/**
 * The sun of the first screen, its glow and its rays, painted once on a small canvas that the graphics
 * card only moves and scales (src/scripts/hero.ts). The same picture in CSS stands there without scripts
 * (`.glow` and `.beams` in Hero.astro: keep the two equal); painted anew for every frame of a flight it
 * would cost a phone more than everything else on the screen.
 */

/** The canvas is as wide as the rays reach: how much of that the glow takes. */
const GLOW = 1 / 1.84;
/** One ray and the next, in degrees of the 45 they repeat after, and how bright they are there. */
const RAYS = [
  [0, 1],
  [3, 1],
  [11, 0],
  [17, 0],
  [21, 0.6],
  [23, 0.6],
  [30, 0],
  [45, 0],
] as const;

export function paintRays(canvas: HTMLCanvasElement, touch: boolean): void {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const size = touch ? 440 : 840;
  canvas.width = canvas.height = size;
  const c = size / 2;
  const fill = (paint: CanvasGradient) => {
    pen.fillStyle = paint;
    pen.fillRect(0, 0, size, size);
  };
  const round = (reach: number, stops: readonly (readonly [number, string])[]) => {
    const paint = pen.createRadialGradient(c, c, 0, c, c, reach);
    for (const [at, colour] of stops) paint.addColorStop(at, colour);
    return paint;
  };

  const rays = pen.createConicGradient(-Math.PI / 2, c, c);
  for (let i = 0; i < 8; i++)
    for (const [deg, bright] of RAYS)
      rays.addColorStop((i * 45 + deg) / 360, `rgba(255, 246, 217, ${bright})`);
  fill(rays);
  // They begin at the rim of the coin and are lost in the sky.
  pen.globalCompositeOperation = "destination-in";
  fill(
    round(c, [
      [0.08, "rgba(0, 0, 0, 0)"],
      [0.17, "rgba(0, 0, 0, 0.3)"],
      [0.66, "rgba(0, 0, 0, 0)"],
    ]),
  );
  pen.globalCompositeOperation = "destination-over";
  fill(
    round(c * GLOW, [
      [0, "rgba(255, 231, 163, 0.95)"],
      [0.35, "rgba(255, 231, 163, 0.38)"],
      [1, "rgba(255, 231, 163, 0)"],
    ]),
  );
}
