/**
 * The bubble the smiley speaks with (components/mate/Bubble.astro): the words come in one by one, and
 * the ink is drawn anew around them each time (src/lib/bubble.ts). Where it stands is up to its host.
 */
import { REACH, type Voice, ink } from "../lib/bubble";
import { parseJson } from "../lib/json";
import type { Side, Size } from "../lib/room";
import { reducedMotion } from "./motion";

const FIRST = 200; // ms until the first word is written (as in the styles of the bubble)
const WORD = 70; // and between one word and the next

export interface Bubble {
  readonly el: HTMLElement;
  /** Everything it knows how to say. */
  readonly lines: Partial<Record<string, string>>;
  readonly voice: Voice;
  /** How far the ink reaches outside the box of the words. */
  readonly reach: number;
  /** The box with the reach of its ink. */
  size: () => Size;
  /** Puts new words in, out of sight. How long it takes to write them, ms. */
  write: (text: string, voice?: Voice) => number;
  /** Draws the ink for where the speaker is: the bubble lies on that `side` of it, the tail `long` px
   * and `along` px from the middle of its side. */
  draw: (side: Side, long: number, along?: number) => void;
  show: (on: boolean) => void;
}

export function makeBubble(host: HTMLElement): Bubble | null {
  const el = host.querySelector<HTMLElement>("[data-mate-say]");
  const words = el?.querySelector<HTMLElement>("[data-mate-words]");
  const comic = el?.querySelector<SVGSVGElement>("[data-mate-comic]");
  if (!el || !words || !comic) return null;
  // Every bubble is drawn anew: the ticket is the hand that draws it.
  let ticket = 1;
  const voice = () => (el.dataset.voice ?? "speech") as Voice;
  return {
    el,
    lines: parseJson<Partial<Record<string, string>>>(el.dataset.lines, {}),
    get voice() {
      return voice();
    },
    get reach() {
      return REACH[voice()];
    },
    size() {
      const out = 2 * REACH[voice()];
      return { w: el.offsetWidth + out, h: el.offsetHeight + out };
    },
    write(text, how = "speech") {
      // Word by word; a language without spaces is cut by the browser's own knowledge of its words.
      const parts =
        typeof Intl.Segmenter === "function"
          ? [
              ...new Intl.Segmenter(document.documentElement.lang, {
                granularity: "word",
              }).segment(text),
            ].map((s) => s.segment)
          : [text];
      words.replaceChildren(
        ...parts.map((part, i) => {
          const word = document.createElement("span");
          word.textContent = part;
          word.style.setProperty("--i", String(i));
          return word;
        }),
      );
      el.classList.remove("here");
      el.dataset.voice = how;
      ticket = Math.floor(Math.random() * 1e6);
      return reducedMotion() ? 0 : FIRST + parts.length * WORD;
    },
    draw(side, long, along = 0) {
      const how = voice();
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const tail = REACH[how] + long;
      const shape = [w, h, side, how, ticket, Math.round(along), Math.round(tail)].join();
      el.dataset.side = side;
      if (comic.dataset.shape === shape) return;
      comic.dataset.shape = shape;
      comic.setAttribute("viewBox", `0 0 ${w} ${h}`);
      // Inside the border box, whatever the padding is.
      comic.style.cssText = `left:0;top:0;width:${w}px;height:${h}px`;
      const drawn = ink(how, w, h, side, tail, ticket, along);
      const again = ink(how, w, h, side, tail, ticket + 1, along);
      const lines = { outline: drawn.outline, again: again.outline, apart: drawn.apart };
      for (const path of comic.querySelectorAll<SVGPathElement>("[data-ink]"))
        path.setAttribute("d", lines[path.dataset.ink as keyof typeof lines]);
    },
    show(on) {
      el.classList.toggle("here", on);
    },
  };
}
