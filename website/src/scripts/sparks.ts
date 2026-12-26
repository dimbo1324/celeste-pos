/**
 * The light that the coin of the first screen leaves behind: a tail while it flies, sparks where it
 * strikes, a glint that runs along the line from there, and at night its glow on the line and in the
 * dark water under it. Drawn on one canvas, only while something moves (src/scripts/hero.ts).
 */
import { clamp, lerp } from "./motion";

export interface SparkScene {
  /** The coin, in px of the stage. */
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly vx: number;
  readonly vy: number;
  readonly on: boolean;
  /** 0 the night, 1 the day. */
  readonly day: number;
  readonly thick: number;
  readonly line: (x: number) => number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  readonly long: number;
  readonly wide: number;
}

const TAIL = 0.34; // seconds the tail lives
const GLINT = 0.75; // seconds a glint runs
const FALL = 1150; // px/s²: sparks are light

export function makeSparks(canvas: HTMLCanvasElement, touch: boolean) {
  const pen = canvas.getContext("2d");
  const most = touch ? 44 : 110;
  const sparks: Spark[] = [];
  const tail: { x: number; y: number; age: number }[] = [];
  const glints: { x: number; age: number; power: number }[] = [];
  let [width, height, lift, density] = [1, 1, 0, 1];

  const sun = (alpha: number) => `rgba(255, 200, 61, ${clamp(alpha).toFixed(3)})`;
  const hot = (alpha: number) => `rgba(255, 240, 190, ${clamp(alpha).toFixed(3)})`;

  const along = (from: number, to: number, line: (x: number) => number) => {
    if (!pen) return;
    pen.beginPath();
    for (let i = 0; i <= 18; i++) {
      const x = lerp(from, to, i / 18);
      if (i) pen.lineTo(x, line(x));
      else pen.moveTo(x, line(x));
    }
    pen.stroke();
  };

  /** The tail: one shape, as wide as the coin at its head and a point at its end. */
  const comet = (r: number) => {
    const [head, end] = [tail.at(-1), tail[0]];
    if (!pen || !head || !end || tail.length < 3) return;
    for (const [part, light] of [
      [0.94, sun],
      [0.46, hot],
    ] as const) {
      const fill = pen.createLinearGradient(end.x, end.y, head.x, head.y);
      fill.addColorStop(0, light(0));
      fill.addColorStop(1, light(0.42));
      pen.fillStyle = fill;
      const there: [number, number][] = [];
      const back: [number, number][] = [];
      tail.forEach((dot, i) => {
        const next = tail[Math.min(i + 1, tail.length - 1)] ?? dot;
        const before = tail[Math.max(i - 1, 0)] ?? dot;
        const long = Math.hypot(next.x - before.x, next.y - before.y) || 1;
        const half = r * part * (1 - dot.age / TAIL) ** 0.8;
        const [nx, ny] = [
          (-(next.y - before.y) / long) * half,
          ((next.x - before.x) / long) * half,
        ];
        there.push([dot.x + nx, dot.y + ny]);
        back.unshift([dot.x - nx, dot.y - ny]);
      });
      pen.beginPath();
      for (const [x, y] of [...there, ...back]) pen.lineTo(x, y);
      pen.fill();
    }
  };

  return {
    /** The canvas covers the whole first screen; the stage begins `up` px under its top. */
    size(wide: number, high: number, up: number) {
      density = touch ? 1 : Math.min(devicePixelRatio, 1.5);
      [width, height, lift] = [wide, high, up];
      canvas.width = Math.round(wide * density);
      canvas.height = Math.round(high * density);
    },
    /** Sparks fly from `x`, `y`: how many, how fast, and in which direction they fan out. */
    burst(x: number, y: number, count: number, speed: number, [dx, dy]: readonly [number, number]) {
      for (let i = 0; i < count && sparks.length < most; i++) {
        const fast = speed * lerp(0.25, 1, Math.random());
        const aside = (Math.random() - 0.5) * 2.1;
        sparks.push({
          x,
          y,
          vx: (dx - dy * aside) * fast,
          vy: (dy + dx * aside) * fast,
          age: 0,
          long: lerp(0.35, 0.95, Math.random()),
          wide: lerp(1, 2.8, Math.random()),
        });
      }
    },
    /** A glint runs along the line to both sides of `x`. */
    glint(x: number, power: number) {
      glints.push({ x, age: 0, power: clamp(power) });
    },
    /** Draws what there is; false when nothing of it will move any more. */
    draw(dt: number, { x, y, r, vx, vy, on, day, thick, line }: SparkScene): boolean {
      if (!pen) return false;
      if (!on && Math.hypot(vx, vy) > 260) tail.push({ x, y, age: 0 });
      for (const list of [tail, sparks, glints]) for (const one of list) one.age += dt;
      while (tail[0] && tail[0].age >= TAIL) tail.shift();
      while (glints[0] && glints[0].age >= GLINT) glints.shift();
      for (let i = sparks.length - 1; i >= 0; i--)
        if ((sparks[i] as Spark).age >= (sparks[i] as Spark).long) sparks.splice(i, 1);

      pen.setTransform(density, 0, 0, density, 0, lift * density);
      pen.clearRect(0, -lift, width, height);
      pen.lineCap = "round";
      const night = 1 - day;
      const near = clamp(1 - (line(x) - y - r) / (r * 5));
      if (night > 0.02 && near > 0.01) {
        // Its light on the line, and what of it falls into the water.
        const reach = r * lerp(4.6, 2.6, near);
        const shine = pen.createLinearGradient(x - reach, 0, x + reach, 0);
        shine.addColorStop(0, sun(0));
        shine.addColorStop(0.5, sun(0.95 * night * near));
        shine.addColorStop(1, sun(0));
        pen.strokeStyle = shine;
        pen.lineWidth = thick;
        along(x - reach, x + reach, line);
        const foot = line(x) + thick / 2;
        pen.save();
        pen.beginPath();
        pen.rect(x - r * 2, foot, r * 4, r * 5);
        pen.clip();
        pen.translate(x, foot);
        pen.scale(0.72, 2);
        const water = pen.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
        water.addColorStop(0, sun(0.34 * night * near));
        water.addColorStop(1, sun(0));
        pen.fillStyle = water;
        pen.fillRect(-r * 2, 0, r * 4, r * 2);
        pen.restore();
      }
      pen.globalCompositeOperation = day < 0.6 ? "lighter" : "source-over";
      comet(r);
      for (const { x: from, age, power } of glints) {
        const [k, far] = [age / GLINT, Math.max(width * 1.1, 760) * age];
        for (const side of [-1, 1]) {
          const head = from + side * far;
          const end = head - side * 150;
          const light = pen.createLinearGradient(end, 0, head, 0);
          light.addColorStop(0, sun(0));
          light.addColorStop(1, hot(power * (1 - k)));
          pen.strokeStyle = light;
          pen.lineWidth = thick;
          along(end, head, line);
        }
      }
      for (const one of sparks) {
        one.vy += FALL * dt;
        one.x += one.vx * dt;
        one.y += one.vy * dt;
        // They jump off the line as well.
        if (one.vy > 0 && one.y > line(one.x) - 3) {
          one.y = line(one.x) - 3;
          one.vy *= -0.36;
        }
        const k = 1 - one.age / one.long;
        pen.strokeStyle = k > 0.6 ? hot(k) : sun(k * 1.3);
        pen.lineWidth = one.wide * lerp(0.5, 1, k);
        pen.beginPath();
        pen.moveTo(one.x, one.y);
        pen.lineTo(one.x - one.vx * 0.02, one.y - one.vy * 0.02);
        pen.stroke();
      }
      pen.globalCompositeOperation = "source-over";
      return tail.length + sparks.length + glints.length > 0;
    },
  };
}
