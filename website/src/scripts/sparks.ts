/**
 * Sparks of the forge: thin hot streaks thrown from where the iron grinds. They fly, cool from
 * white to dark red, bounce off the floor and go out. A plain 2D canvas, a fixed number of sparks,
 * no work at all while the block is off screen.
 */
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  span: number;
  size: number;
}

const HEAT: [number, string][] = [
  [0.72, "#fff3cf"],
  [0.48, "#ffc457"],
  [0.22, "#ff7b2b"],
  [0, "#a8340f"],
];
const GRAVITY = 1150;

export interface Sparks {
  /** Throws `n` sparks from a point of the canvas, around a direction in radians. */
  strike: (x: number, y: number, n: number, angle: number, spread: number, speed: number) => void;
  /** Moves and draws; returns false when nothing is left to draw. */
  step: (dt: number) => boolean;
  resize: () => void;
  width: number;
  height: number;
}

export function makeSparks(
  canvas: HTMLCanvasElement,
  most: number,
  density: number,
): Sparks | null {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const alive: Spark[] = [];
  let dirty = false;

  const self: Sparks = {
    width: 1,
    height: 1,
    resize() {
      self.width = canvas.clientWidth || 1;
      self.height = canvas.clientHeight || 1;
      canvas.width = Math.round(self.width * density);
      canvas.height = Math.round(self.height * density);
      context.setTransform(density, 0, 0, density, 0, 0);
      context.lineCap = "round";
    },
    strike(x, y, n, angle, spread, speed) {
      for (let i = 0; i < n && alive.length < most; i++) {
        const a = angle + (Math.random() + Math.random() - 1) * spread;
        const v = speed * (0.35 + Math.random() * 0.9);
        const span = 0.45 + Math.random() * 0.85;
        alive.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: span,
          span,
          size: 0.8 + Math.random() * 1.7,
        });
      }
    },
    step(dt) {
      if (!alive.length && !dirty) return false;
      context.clearRect(0, 0, self.width, self.height);
      dirty = alive.length > 0;
      const floor = self.height - 3;
      const rows: Spark[][] = [[], [], [], []];
      for (let i = alive.length - 1; i >= 0; i--) {
        const s = alive[i] as Spark;
        s.life -= dt;
        if (s.life <= 0) {
          alive[i] = alive[alive.length - 1] as Spark;
          alive.pop();
          continue;
        }
        s.vy += GRAVITY * dt;
        s.vx *= 1 - 0.9 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y > floor && s.vy > 0) {
          s.y = floor;
          s.vy *= -0.34;
          s.vx *= 0.7;
          s.life *= 0.75;
        }
        const heat = s.life / s.span;
        rows[HEAT.findIndex(([from]) => heat >= from)]?.push(s);
      }
      context.globalCompositeOperation = "lighter";
      rows.forEach((row, i) => {
        if (!row.length) return;
        context.strokeStyle = (HEAT[i] as [number, string])[1];
        for (const s of row) {
          context.lineWidth = s.size;
          context.beginPath();
          context.moveTo(s.x, s.y);
          context.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022);
          context.stroke();
        }
      });
      return true;
    },
  };
  self.resize();
  return self;
}
