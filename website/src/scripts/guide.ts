/**
 * The smiley at the two buttons of "Try it yourself" (components/how/Guide.astro). It shows the way:
 * first to the button on the terminal, then, when the terminal waits for an answer, to the two buttons
 * in turn; it holds its breath while the terminal looks, and is glad or shrugs with the outcome. On a
 * computer it stands over the buttons among the words, on a phone over those under the terminal.
 */
import type { Side, Spot } from "../lib/room";
import { makeFace } from "./face";
import { clamp } from "./motion";
import { makeBubble } from "./say";
import type { State } from "./terminal";

type Line = "first" | "look" | "choose" | "hurry" | "paid" | "refused";

const BETWEEN = 9; // px between the smiley and the ink of its words
const REST = 900; // ms it is in sight before it speaks up
const HOP = 480; // ms: it lands, and starts to point
const HURRY = 5200; // ms without an answer; the terminal waits ten seconds
const LONG = 6500; // ms its longer words stay

export interface Guide {
  /** The terminal is in another state now. */
  to: (state: State) => void;
}

/** `again` takes the terminal back to the amount. */
export function makeGuide(root: HTMLElement, again: () => void): Guide | null {
  const host = root.querySelector<HTMLElement>("[data-guide]");
  const body = host?.querySelector<HTMLElement>("[data-mate-body]");
  const beside = root.querySelector<HTMLElement>("[data-demo-beside]");
  const dock = root.querySelector<HTMLElement>("[data-demo-dock]");
  const terminal = root.querySelector<HTMLElement>("[data-terminal]");
  const face = host && body && makeFace(host, body);
  const bubble = host && makeBubble(host);
  if (!host || !body || !beside || !dock || !terminal || !face || !bubble) return null;

  const wide = matchMedia("(min-width: 64rem)");
  const rtl = getComputedStyle(root).direction === "rtl";
  let state: State = "entry";
  let seen = false;
  /** It has shown where to begin, or the visitor found it alone. */
  let known = false;
  let timers: number[] = [];
  const then = (ms: number, what: () => void) => timers.push(window.setTimeout(what, ms));

  const sit = () => {
    const seat = wide.matches ? beside : dock;
    if (host.parentElement !== seat) seat.prepend(host);
  };

  /** Looks at something on the page. */
  const watch = (what: Element) => {
    const [a, b] = [host.getBoundingClientRect(), what.getBoundingClientRect()];
    const middle = (r: DOMRect): Spot => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    face.look({ x: middle(b).x - middle(a).x, y: middle(b).y - middle(a).y });
  };

  // ---- the words ----
  const hush = () => {
    bubble.show(false);
    root.classList.remove("calls");
  };
  const place = () => {
    const say = bubble.el;
    const out = bubble.reach;
    const [w, h, sw, sh] = [host.offsetWidth, host.offsetHeight, say.offsetWidth, say.offsetHeight];
    let at: Spot;
    let side: Side;
    if (wide.matches) {
      side = rtl ? "left" : "right";
      at = { x: rtl ? -(BETWEEN + out + sw) : w + BETWEEN + out, y: (h - sh) / 2 };
    } else {
      side = "above";
      const [seat, me] = [dock.getBoundingClientRect(), host.getBoundingClientRect()];
      const [from, to] = [seat.left - me.left + out, seat.right - me.left - out - sw];
      at = { x: clamp((w - sw) / 2, Math.min(from, to), to), y: -(BETWEEN + out + sh) };
    }
    say.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`;
    bubble.draw(side, BETWEEN - 3, side === "above" ? w / 2 - (at.x + sw / 2) : 0);
  };
  const tell = (line: Line, ms: number) => {
    const text = bubble.lines[line];
    if (!text) return;
    face.talk(bubble.write(text));
    place();
    bubble.show(true);
    then(ms, hush);
  };

  // ---- what it does ----
  /** Where to begin: the button on the terminal calls as well. */
  const first = () => {
    known = true;
    fresh();
    root.classList.add("calls");
    watch(terminal);
    face.act(wide.matches ? (rtl ? "left" : "right") : "up");
    tell("first", LONG);
  };
  /** One of these two: a finger of each hand in turn, and the button gives way under it. */
  const ask = () => {
    face.look(null);
    face.grin(false);
    face.feel(1);
    face.keep("choose");
    root.classList.add("asks");
  };
  const fresh = () => {
    timers.forEach(clearTimeout);
    timers = [];
    root.classList.remove("asks");
    hush();
    face.keep(null);
    face.grin(false);
  };
  const play = () => {
    fresh();
    watch(terminal);
    if (state === "entry") {
      face.feel(0.85);
      if (!known) then(REST, first);
    }
    if (state === "look") {
      face.feel(0.6);
      face.keep("shush");
      tell("look", LONG);
    }
    if (state === "smile") {
      face.feel(1);
      face.act("hop");
      tell("choose", HURRY - 500);
      then(HOP, ask);
      then(HURRY, () => tell("hurry", LONG));
    }
    if (state === "check") face.feel(0.5);
    if (state === "paid") {
      face.feel(1);
      face.act("cheer");
      tell("paid", LONG);
    }
    if (state === "refused") {
      face.feel(0.1);
      face.act("shrug");
      tell("refused", LONG);
      then(2400, () => face.feel(0.85));
    }
  };

  // Over a button it shows what that one means: a smile, or none.
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-demo-smile]")) {
    const yes = button.dataset.demoSmile === "yes";
    const over = () => {
      if (state !== "smile" || !button.matches(":hover, :focus-visible")) return;
      root.classList.remove("asks");
      face.keep(null);
      watch(button);
      face.grin(yes);
      face.feel(yes ? 1 : 0);
    };
    const off = () => state === "smile" && ask();
    button.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && over());
    button.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && off());
    button.addEventListener("focus", over);
    button.addEventListener("blur", off);
  }
  // Not yet: the pale buttons let the press through, and it shows where to begin.
  beside.addEventListener("click", (e) => {
    if (
      state === "smile" ||
      state === "look" ||
      state === "check" ||
      body.contains(e.target as Node)
    )
      return;
    if (state !== "entry") again();
    first();
  });
  terminal.addEventListener("click", (e) => {
    const key = (e.target as Element).closest("[data-key]");
    if (!key || state !== "entry") return;
    watch(key);
    face.act("key");
  });
  body.addEventListener("click", () => {
    if (!face.busy()) face.act("giggle");
  });

  sit();
  wide.addEventListener("change", () => {
    sit();
    play();
  });
  new IntersectionObserver(
    ([entry]) => {
      const now = Boolean(entry?.isIntersecting);
      if (now === seen) return;
      seen = now;
      face.live(now);
      // It comes into sight in the middle of a payment on a phone: it does its part then.
      if (now) play();
      else fresh();
    },
    { threshold: 0.6 },
  ).observe(host);

  return {
    to(next) {
      state = next;
      if (next !== "entry") known = true;
      if (seen) play();
    },
  };
}
