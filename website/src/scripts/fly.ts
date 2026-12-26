/**
 * What flies through the picture while the camera goes from one language to the next (langs.ts), on one
 * canvas in front of the editors. Every change has its own: from Go to Kotlin the lamps run past in
 * streaks; into TypeScript the camera dives through the screen of the terminal, past the ovals in
 * which it looks for a face; and into Python the window breaks into blocks, types on this side and numbers
 * on the other. All of it hangs on the scroll alone: it stops when the finger stops, and runs back.
 */
import { type Pose, type View, spot } from "../lib/stage";
import { clamp, lerp, smoothSpan } from "./motion";

type Colour = readonly [r: number, g: number, b: number];
const CYAN: Colour = [95, 220, 255];
const PINK: Colour = [255, 110, 200];
const VIOLET: Colour = [186, 96, 255];
const BLUE: Colour = [107, 176, 255];
const GOLD: Colour = [255, 212, 59];

/** What the blocks say: types on this side of the change, numbers of a model on the other. */
const TYPES = ['"yes"', "string", "Step", "readonly", "boolean", "{ }", "=>", "Check", "true"];
const NUMBERS = 16;
const between = (a: Colour, b: Colour, t: number): Colour => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const ink = ([r, g, b]: Colour, alpha: number) =>
  `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${clamp(alpha).toFixed(3)})`;
/** Always the same number for the same thing: the picture must not change when it runs back. */
const chance = (i: number, n: number) => {
  const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Nothing at the ends, all of it half way. */
const swell = (p: number) => Math.sin(Math.PI * clamp(p));

export interface Pane {
  readonly pose: Pose;
  readonly view: View;
  /** The size of the window in its own px. */
  readonly wide: number;
  readonly high: number;
}

export function makeFly(canvas: HTMLCanvasElement, touch: boolean, side: 1 | -1) {
  const pen = canvas.getContext("2d");
  const density = touch ? 1 : Math.min(devicePixelRatio, 1.25);
  let [W, H] = [1, 1];
  let clean = true;

  /** Streaks of light out of the point the camera goes to. */
  const streaks = (p: number) => {
    if (!pen) return;
    const power = swell(p) ** 0.8;
    const [x0, y0] = [W * (0.5 + side * 0.16 * (1 - 2 * p)), H * 0.46];
    const reach = Math.hypot(W, H) * 0.62;
    for (let i = 0; i < (touch ? 40 : 120); i++) {
      const angle = chance(i, 1) * 2 * Math.PI;
      const way = (chance(i, 2) + p * lerp(0.8, 1.9, chance(i, 3))) % 1;
      const from = (0.05 + way ** 2.1) * reach;
      const to = from * (1 + 0.95 * power);
      const [dx, dy] = [Math.cos(angle), Math.sin(angle) * 0.72];
      const light = power * Math.min(1, way * 1.5) * lerp(0.4, 1, chance(i, 4));
      const colour = between(CYAN, PINK, clamp(p * 1.5 - 0.25 + (chance(i, 5) - 0.5) * 0.5));
      const fade = pen.createLinearGradient(
        x0 + dx * from,
        y0 + dy * from,
        x0 + dx * to,
        y0 + dy * to,
      );
      fade.addColorStop(0, ink(colour, 0));
      fade.addColorStop(1, ink(colour, light));
      pen.strokeStyle = fade;
      pen.lineWidth = lerp(1, touch ? 4.4 : 7, way * chance(i, 6) ** 1.6);
      pen.beginPath();
      pen.moveTo(x0 + dx * from, y0 + dy * from);
      pen.lineTo(x0 + dx * to, y0 + dy * to);
      pen.stroke();
    }
  };

  /** The ovals of the camera, one after another, and the light of the screen the camera goes through. */
  const tunnel = (p: number, [x, y]: readonly [number, number]) => {
    if (!pen) return;
    const power = swell(p);
    const reach = Math.max(W, H) * 0.86;
    const colour = between(VIOLET, BLUE, smoothSpan(0.35, 0.7, p));
    for (let i = 0; i < 9; i++) {
      const way = (i / 9 + p * 1.7) % 1;
      const r = way ** 2.4 * reach;
      pen.strokeStyle = ink(colour, power * way * (1 - way) * 2.6);
      pen.lineWidth = 1 + way * (touch ? 7 : 12);
      pen.setLineDash([r * 0.5, r * 0.09]);
      pen.lineDashOffset = (i % 2 ? 1 : -1) * p * r * 2.4;
      pen.beginPath();
      pen.ellipse(x, y, r * 0.76, r, 0, 0, 2 * Math.PI);
      pen.stroke();
    }
    pen.setLineDash([]);
    const flash = smoothSpan(0.24, 0.49, p) * (1 - smoothSpan(0.52, 0.8, p));
    if (flash < 0.004) return;
    const glow = pen.createRadialGradient(x, y, 0, x, y, reach * lerp(0.3, 1.15, flash));
    glow.addColorStop(0, `rgba(255, 246, 255, ${clamp(flash * 1.1).toFixed(3)})`);
    glow.addColorStop(0.35, ink(between([255, 170, 232], [170, 210, 255], p), flash * 0.92));
    glow.addColorStop(1, ink(colour, 0));
    pen.fillStyle = glow;
    pen.fillRect(0, 0, W, H);
  };

  /**
   * The blocks, painted once: every word in the colour of its side, and a block without a word. After that
   * they are only carried: written anew at every size on the way they would cost a phone its frames.
   */
  let sheet: { image: HTMLCanvasElement; w: number; h: number; sharp: number } | null = null;
  const paintBlocks = (w: number, h: number) => {
    const image = document.createElement("canvas");
    const brush = image.getContext("2d");
    const sharp = touch ? 1.5 : 2;
    // A little room round each of them for its line.
    const [cw, ch] = [Math.ceil(w * sharp) + 6, Math.ceil(h * sharp) + 6];
    const numbers = Array.from({ length: NUMBERS }, (_, i) =>
      (chance(i, 7) * 2 - 1).toFixed(3).replace("-", "\u2212"),
    );
    const rows: [Colour, string[]][] = [
      [BLUE, ["", ...TYPES]],
      [GOLD, ["", ...numbers]],
    ];
    image.width = cw * (NUMBERS + 1);
    image.height = ch * rows.length;
    if (brush) {
      brush.textAlign = "center";
      brush.textBaseline = "middle";
      brush.lineWidth = 1.6 * sharp;
      const letter = Math.min(h * 0.4, w * 0.2) * sharp;
      brush.font = `600 ${letter.toFixed(1)}px "JetBrains Mono", monospace`;
      rows.forEach(([colour, words], row) =>
        words.forEach((word, i) => {
          brush.beginPath();
          brush.roundRect(i * cw + 3, row * ch + 3, cw - 6, ch - 6, Math.min(w, h) * 0.16 * sharp);
          brush.fillStyle = ink(colour, 0.2);
          brush.fill();
          brush.strokeStyle = ink(colour, 0.8);
          brush.stroke();
          brush.fillStyle = ink(between(colour, [255, 255, 255], 0.45), 1);
          brush.fillText(word, (i + 0.5) * cw, (row + 0.5) * ch);
        }),
      );
    }
    sheet = { image, w: cw, h: ch, sharp };
  };

  /** The window in pieces: they come apart, go round and find each other again as another window. */
  const blocks = (p: number, { pose, view, wide, high }: Pane) => {
    if (!pen) return;
    const [columns, rows] = touch ? [6, 8] : [15, 10];
    const [w, h] = [wide / columns, high / rows];
    if (!sheet) paintBlocks(w * 0.88, h * 0.84);
    if (!sheet) return;
    const { image, w: cw, h: ch, sharp } = sheet;
    /** Block `n` of a side, as bright as it is to be seen. */
    const lay = (side: 0 | 1, n: number, alpha: number, size: number) => {
      if (alpha < 0.01) return;
      pen.globalAlpha = Math.min(1, alpha);
      const [bw, bh] = [(cw / sharp) * size, (ch / sharp) * size];
      pen.drawImage(image, n * cw, side * ch, cw, ch, -bw / 2, -bh / 2, bw, bh);
    };
    for (let i = 0; i < columns * rows; i++) {
      const [column, row] = [i % columns, Math.floor(i / columns)];
      const [a, b, c] = [chance(i, 1), chance(i, 2), chance(i, 3)];
      // The breach begins at one side and closes at the other.
      const late = (column / columns) * 0.2 + a * 0.12;
      const t = clamp((p - 0.1 - late) / 0.5);
      const apart = swell(t);
      const shows = smoothSpan(0.06 + late * 0.4, 0.14 + late, p) * (1 - smoothSpan(0.8, 0.94, p));
      if (shows < 0.01) continue;
      const turn = (b - 0.5) * 3.4 * apart;
      const [x, y, size] = spot(pose, view, [
        (column + 0.5) * w - wide / 2 + (a - 0.5) * wide * 0.5 * apart,
        (row + 0.5) * h - high / 2 + (c - 0.5) * high * 0.9 * apart,
        apart * lerp(120, 760, b),
      ]);
      pen.save();
      pen.translate(x, y);
      pen.rotate(turn + ((pose.turn[2] * Math.PI) / 180) * (1 - apart));
      pen.scale(Math.max(0.08, Math.abs(Math.cos(turn * 1.7))), 1);
      // A type turns into a number on its way; on a phone every second block has a word.
      const says = i % 2 === 0 || !touch;
      const gold = smoothSpan(0.36, 0.64, t);
      const light = shows * lerp(0.45, 1.05, b);
      lay(0, says ? 1 + (i % TYPES.length) : 0, light * (1 - gold), size);
      lay(1, says ? 1 + (i % NUMBERS) : 0, light * gold, size);
      pen.restore();
    }
    pen.globalAlpha = 1;
  };

  return {
    size(width: number, height: number) {
      [W, H] = [width, height];
      canvas.width = Math.max(1, Math.round(width * density));
      canvas.height = Math.max(1, Math.round(height * density));
      clean = true;
      sheet = null; // another window, other blocks
    },
    /** Change number `i`, `p` of the way through; nothing at its ends. */
    draw(i: number, p: number, pane: Pane, to: readonly [number, number]) {
      if (!pen) return;
      const moves = p > 0.004 && p < 0.996;
      if (!moves && clean) return;
      pen.setTransform(density, 0, 0, density, 0, 0);
      pen.clearRect(0, 0, W, H);
      canvas.hidden = clean = !moves;
      if (!moves) return;
      pen.lineCap = "round";
      pen.globalCompositeOperation = "lighter";
      if (i === 0) streaks(p);
      else if (i === 1) tunnel(p, to);
      else blocks(p, pane);
    },
  };
}
