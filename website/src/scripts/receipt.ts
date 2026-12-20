/**
 * The receipt of a payment with one's own smile: a picture the visitor can share. Night, a strip of paper,
 * and where a photo would be, a line bent like the smile that has just paid (src/lib/smile-line.ts).
 * It is drawn in this browser; there is no face in it and nothing is sent.
 */
import type { SmileLine } from "../lib/smile-line";
import { SUN } from "../lib/palette";

export interface Receipt {
  line: SmileLine;
  sum: string;
  when: string;
  /** Where one can do the same, as a person would write it. */
  address: string;
  words: Record<"demo" | "sum" | "smile" | "yes" | "note" | "title" | "call", string>;
  fonts: { text: string; mono: string };
  rtl: boolean;
}

const [W, H] = [1080, 1350];
const PAPER = { x: 170, y: 92, w: 740, h: 1046, tooth: 20 };
const INK = "#12123F";
const BLUE = "#2E8BFF";
const QUIET = "#4A4F7C";

export async function drawReceipt(canvas: HTMLCanvasElement, r: Receipt): Promise<void> {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { words } = r;
  const all = [...Object.values(words), r.sum, r.when, r.address, "Celeste POS"].join("");
  // The letters of this language have to be here before they are drawn.
  await Promise.all([
    document.fonts.load(`620 64px ${r.fonts.text}`, all),
    document.fonts.load(`500 32px ${r.fonts.mono}`, all),
  ]).catch(() => {});
  canvas.width = W;
  canvas.height = H;
  pen.lineCap = pen.lineJoin = "round";

  /** One line of text, smaller if it would not fit. */
  const text = (
    say: string,
    x: number,
    y: number,
    font: { size: number; weight?: number; mono?: boolean; fit?: number; colour?: string },
    align: CanvasTextAlign = "center",
  ) => {
    const { size, weight = 500, mono = false, fit = 620, colour = INK } = font;
    // Sums and addresses read from left to right in every language.
    pen.direction = r.rtl && /[^\u0000-\u024f\u2000-\u20bf]/.test(say) ? "rtl" : "ltr";
    const set = (px: number) =>
      (pen.font = `${weight} ${px}px ${mono ? r.fonts.mono : r.fonts.text}`);
    set(size);
    const wide = pen.measureText(say).width;
    if (wide > fit) set(Math.floor((size * fit) / wide));
    pen.textAlign = align;
    pen.fillStyle = colour;
    pen.fillText(say, x, y);
  };
  const dashes = (y: number) => {
    pen.save();
    pen.setLineDash([2, 16]);
    pen.strokeStyle = "#8A93AD";
    pen.lineWidth = 5;
    pen.beginPath();
    pen.moveTo(PAPER.x + 60, y);
    pen.lineTo(PAPER.x + PAPER.w - 60, y);
    pen.stroke();
    pen.restore();
  };

  // ---- the night, and the light of the paper on it ----
  const sky = pen.createLinearGradient(0, 0, 0, H);
  for (const [at, colour] of [
    [0, "#070B2B"],
    [0.52, "#1A1F63"],
    [1, "#4347A6"],
  ] as const)
    sky.addColorStop(at, colour);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, W, H);
  const glow = pen.createRadialGradient(W / 2, 600, 80, W / 2, 600, 760);
  glow.addColorStop(0, "#FFE7A366");
  glow.addColorStop(1, "#FFE7A300");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, W, H);

  // ---- the paper, torn at both ends ----
  pen.save();
  pen.translate(W / 2, H / 2);
  pen.rotate(-0.022);
  pen.translate(-W / 2, -H / 2);
  const { x, y, w, h, tooth } = PAPER;
  pen.beginPath();
  pen.moveTo(x, y);
  for (let i = 1; i <= w / tooth; i++) pen.lineTo(x + i * tooth, y + (i % 2 ? -12 : 0));
  for (let i = w / tooth; i >= 0; i--) pen.lineTo(x + i * tooth, y + h + (i % 2 ? 12 : 0));
  pen.closePath();
  pen.save();
  pen.shadowColor = "#05071F99";
  pen.shadowBlur = 70;
  pen.shadowOffsetY = 34;
  pen.fillStyle = "#FFFFFF";
  pen.fill();
  pen.restore();

  const middle = W / 2;
  text("Celeste POS", middle, y + 106, { size: 66, weight: 640 });
  text(words.demo, middle, y + 158, { size: 30, mono: true, colour: QUIET });
  dashes(y + 200);

  // ---- the smile: the one thing on it that is nobody else's ----
  const half = 214;
  const top = y + 400;
  const at = r.line.map(([px, py]) => [middle + px * half, top + py * half] as const);
  pen.strokeStyle = pen.fillStyle = BLUE;
  pen.lineWidth = 42;
  pen.beginPath();
  at.forEach(([px, py], i) => {
    const before = at[i - 1];
    if (!before) return pen.moveTo(px, py);
    const [bx, by] = before;
    // Through the middles of the pieces: eleven points, and no corner among them.
    if (i === 1) pen.lineTo((bx + px) / 2, (by + py) / 2);
    else pen.quadraticCurveTo(bx, by, (bx + px) / 2, (by + py) / 2);
    if (i === at.length - 1) pen.lineTo(px, py);
  });
  pen.stroke();
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.arc(middle + side * 88, top - 122, 32, 0, 7);
    pen.fill();
  }

  text(words.title, middle, y + 696, { size: 58, weight: 640 });
  const [from, to] = r.rtl ? [x + w - 60, x + 60] : [x + 60, x + w - 60];
  const [start, end]: CanvasTextAlign[] = r.rtl ? ["right", "left"] : ["left", "right"];
  const row = (name: string, value: string, line: number) => {
    text(name, from, line, { size: 34, mono: true, fit: 300, colour: QUIET }, start);
    text(value, to, line, { size: 36, weight: 700, mono: true, fit: 300 }, end);
  };
  dashes(y + 742);
  row(words.sum, r.sum, y + 806);
  row(words.smile, words.yes, y + 862);
  text(r.when, middle, y + 920, { size: 30, mono: true, colour: QUIET });
  text(words.note, middle, y + 982, { size: 32, weight: 700, mono: true, colour: "#C8372D" });
  pen.restore();

  // ---- where the next one pays ----
  text(words.call, middle, 1234, { size: 46, weight: 600, fit: 900, colour: "#FFFFFF" });
  text(r.address, middle, 1294, { size: 38, weight: 520, fit: 960, colour: SUN });
}
