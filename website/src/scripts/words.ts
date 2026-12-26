/**
 * The words of the heading on the first screen are things as well: a coin that flies past pushes them
 * aside, and they swing back to their places (src/scripts/hero.ts).
 */
import { clamp } from "./motion";

const STIFF = 210;
const SOFT = 11;
const SHOVE = 74; // for a word right under the coin, in radii of the coin a second a second
const FAR = 0.24; // no word goes further from its place, in radii of the coin

interface Word {
  readonly el: HTMLElement;
  left: number;
  top: number;
  right: number;
  bottom: number;
  x: number;
  y: number;
  turn: number;
  vx: number;
  vy: number;
  vt: number;
}

/** Puts every word of the lines into a box of its own; the text stays the same. */
function cut(line: HTMLElement): HTMLElement[] {
  const parts = (line.textContent ?? "").split(/( +)/);
  const words: HTMLElement[] = [];
  line.replaceChildren(
    ...parts.map((part) => {
      if (!part.trim()) return document.createTextNode(part);
      const word = document.createElement("span");
      word.className = "word";
      word.textContent = part;
      words.push(word);
      return word;
    }),
  );
  return words;
}

export function makeWords(lines: readonly HTMLElement[]) {
  const words: Word[] = lines.flatMap(cut).map((el) => {
    const still = { x: 0, y: 0, turn: 0, vx: 0, vy: 0, vt: 0 };
    return { el, left: 0, top: 0, right: 0, bottom: 0, ...still };
  });
  let foot = 0; // the lowest edge of the words
  let swings = false;
  return {
    /** Where the words are, in px from the corner of the stage. */
    measure(stage: DOMRect) {
      foot = -Infinity;
      for (const word of words) {
        word.el.style.transform = "";
        const box = word.el.getBoundingClientRect();
        Object.assign(word, {
          left: box.left - stage.left,
          right: box.right - stage.left,
          // The letters are lower than their line.
          top: box.top - stage.top + box.height * 0.2,
          bottom: box.bottom - stage.top - box.height * 0.16,
        });
        foot = Math.max(foot, word.bottom);
      }
    },
    /** The coin is at `x`, `y`; false when every word is back in its place. */
    step(dt: number, x: number, y: number, r: number): boolean {
      if (!swings && y - r * 1.12 > foot) return false;
      let moves = false;
      for (const word of words) {
        const { left, right, top, bottom } = word;
        const [dx, dy] = [clamp(x, left, right) - x, clamp(y, top, bottom) - y];
        const away = Math.hypot(dx, dy);
        const reach = r * 1.12;
        let [ax, ay, at] = [-STIFF * word.x, -STIFF * word.y, -STIFF * word.turn];
        if (away < reach) {
          const middle = [(left + right) / 2, (top + bottom) / 2] as const;
          const push = SHOVE * r * (1 - away / reach);
          // Inside the word it goes away from the middle of the coin.
          const [ux, uy] = [middle[0] - x, middle[1] - y];
          const far = Math.hypot(ux, uy) || 1;
          ax += (ux / far) * push * 0.55;
          ay += (uy / far) * push;
          at += (clamp((x - middle[0]) / (right - left), -0.5, 0.5) * push * 3) / r;
        }
        word.vx += (ax - SOFT * word.vx) * dt;
        word.vy += (ay - SOFT * word.vy) * dt;
        word.vt += (at - SOFT * word.vt) * dt;
        word.x = clamp(word.x + word.vx * dt, -FAR * r, FAR * r);
        word.y = clamp(word.y + word.vy * dt, -FAR * r, FAR * r);
        word.turn = clamp(word.turn + word.vt * dt, -6, 6);
        const calm =
          Math.abs(word.x) + Math.abs(word.y) + Math.abs(word.turn) < 0.05 &&
          Math.abs(word.vx) + Math.abs(word.vy) + Math.abs(word.vt) < 1;
        if (calm) {
          if (word.el.style.transform) word.el.style.transform = "";
          Object.assign(word, { x: 0, y: 0, turn: 0, vx: 0, vy: 0, vt: 0 });
          continue;
        }
        moves = true;
        word.el.style.transform = `translate(${word.x.toFixed(2)}px, ${word.y.toFixed(2)}px) rotate(${word.turn.toFixed(2)}deg)`;
      }
      swings = moves;
      return moves;
    },
  };
}
