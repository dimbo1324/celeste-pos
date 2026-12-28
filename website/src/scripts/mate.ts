/**
 * The smiley in the form: what it thinks, what it says and where it stands. How it does it is told
 * elsewhere: the face in face.ts, the gestures in data/acts.ts, the bubble in say.ts.
 *
 * Its mood: a smile and a hello when the form opens; a smile while something is being written, the
 * wider the faster; a flat line a second and a half after the last letter; sad after that, then tears.
 * Then it wipes them, whistles, yawns and falls asleep, and starts up when somebody comes back.
 * Somebody who only reads gets more time. A form with nothing left to fill keeps it smiling.
 *
 * Its eyes follow the letters as they are written, the pointer when it comes near, the button when all
 * is ready. At a phone number it covers them.
 *
 * Its words: it asks to fill the form in, has a word and a gesture for every field that is filled, says
 * when all is ready and where something is missing. It is ticklish, and too much of that makes it dizzy.
 *
 * Its fright: a pointer goes to the cross, out of the form or out of the window. It jumps out onto the
 * page and runs after it wherever it goes (mate-loose.ts), and sighs with relief when the hand comes
 * back. After a while without hope it gives up and goes home in tears. The cross works at once all the
 * same, and nothing it does is in the way. On a phone it is frightened when the sheet is pulled down.
 *
 * Its place on a phone is the dock of the form. On a computer it is the emptiest spot in the part of
 * the form that is on the screen. The text, the fields and the buttons are measured, every spot of a
 * grid is tried, and the one with the most air around it wins; a spot near by and near the field in
 * use wins over an equal one far away. It keeps well away from words and fields, and it is as big as
 * the free room allows.
 *
 * Where a big zoom or a small screen leaves no room it does not hide: it steps onto the page where that
 * matters least, the contacts before the words, the words before the fields, and a patch in the colour
 * of the ground paints over what it stands on. It never stands on the field in use, nor on the cross,
 * and it steps aside for a pointer that comes for what is under it.
 */
import type { ActName, Manner } from "../data/acts";
import type { Dictionary } from "../i18n/types";
import { type Voice, hand, scrap } from "../lib/bubble";
import {
  type Cover,
  type Box,
  type Side,
  type Spot,
  cheapestPair,
  clearance,
  pickPair,
} from "../lib/room";
import { caretOf } from "./caret";
import { makeFace } from "./face";
import { type Loose, canRun, makeLoose } from "./mate-loose";
import { clamp, reducedMotion } from "./motion";
import { makeBubble } from "./say";

/** A phone: the form asks one thing at a time there, and the smiley has a seat. The same query as in
 * the styles of ContactForm.astro. */
export const PHONE = "(max-width: 47.99rem)";

const FLAT = 1500; // ms without writing until the line goes flat
const SAD = 4500; // and until it turns down
const TEARS = 6500; // and until it cries
const READING = { flat: 8000, sad: 16000, tears: 25000 }; // the same for somebody who only reads
/** After the tears, ms: it wipes them, whistles to itself, yawns, and is asleep. */
const ALONE = { sniff: 5500, hum: 8500, yawn: 21_000, sleep: 24_500 };
const HELLO_AFTER = 650; // ms: the sheet has slid in by then
const W = 120; // px, its full size (as in Mate.astro)
const H = 95;
const SIZES = [1, 0.84, 0.68, 0.52]; // tried in this order: the biggest that finds room wins
const STEP = 12; // px between the spots that are tried
const AIR = 96; // px of free space around it beyond which more is no better
const NEED = 24; // px it must keep from any word, field or button
const NEED_NARROW = 14; // the same in a narrow form, where room is short
const NARROW = 600; // px: a form this wide or less is narrow
const BETWEEN = 15; // px between it and the ink of its bubble: the tail goes there
const PAIR_NEED = 15; // px the two of them keep from the words; on a phone less
const PAIR_NEED_NARROW = 6;
const BIG = [1.75, 1.5, 1.3, 1.1]; // how big it gets when it is frightened
const ROOMY = [1, 0.84, 0.68]; // with a bubble it would rather cover something than be smaller
const ON_PAGE = 0.84; // its size when it stands on the page, and when it is frightened there
const ON_PAGE_BIG = 1.45;
const HOPE = 7000; // ms it begs while nobody moves; then it gives up
const ENOUGH = 260_000; // px² of visible form where nothing has to be made smaller
const ASIDE = 3500; // ms it keeps away from the place a pointer came for
const NEAR = 240; // px: a pointer this near is looked at
const MANY = 180; // letters: such a message impresses it
const RUBBED = 12; // letters rubbed out in a row: somebody starts afresh
const FAST = 4.5; // keys in a hurry, each a little forgotten in the next second
const TICKLES = 2400; // ms: touched again within this time, it is still laughing

/** The price of covering a px² of each thing; a field costs more than words. */
const PRICE = { side: 0.45, text: 1, thing: 1.6, field: 2.6, area: 0.7, send: 4 };

/** How a line sounds; the others are plain speech. */
const VOICES: Partial<Record<string, Voice>> = {
  stay: "shout",
  typo: "thought",
  waiting: "thought",
  other: "thought",
  hum: "thought",
  dizzy: "thought",
};

type Line = keyof Dictionary["form"]["mate"];

/** How it moves with a line. */
const GESTURES: Partial<Record<Line, ActName>> = {
  hello: "wave",
  back: "wave",
  met: "nod",
  org: "wow",
  email: "nod",
  phone: "wink",
  message: "clap",
  long: "wow",
  erase: "shrug",
  consent: "bow",
  quick: "wow",
  invest: "music",
  integrate: "clap",
  work: "listen",
  other: "wonder",
  typo: "doubt",
  missed: "shake",
  ready: "cheer",
  phew: "wipe",
  hum: "whistle",
  woke: "start",
  tickle: "giggle",
  laugh: "roar",
  dizzy: "dizzy",
  sent: "cheer",
  bye: "wave",
};
/** Lines said with a wide open smile. */
const GRINS: ReadonlySet<Line> = new Set([
  "hello",
  "back",
  "integrate",
  "message",
  "ready",
  "sent",
]);
/** Lines that make no sense any more once something is being written. */
const STALE: ReadonlySet<Line> = new Set(["hello", "back", "waiting", "hum", "missed", "typo"]);
/** Nothing it says about a field lasts longer. */
const WORD = 2800; // ms

export interface Mate {
  /** Something was written; `whole` when nothing is left to fill in. `what` is the event of the field:
   * from it one knows a letter from one that is rubbed out. */
  wrote: (whole: boolean, what?: Event) => void;
  /** A field was filled (or a topic chosen, or "quick": the browser filled several at once), and
   * whether what stands in it can be right. */
  heard: (field: string, right: boolean) => void;
  /** Something is missing or wrong in the form. */
  missed: () => void;
  /**
   * A hand is on the cross or leaves the form, or has come back. `at` is where the pointer is, on the
   * screen: it runs after it; `gone`: there it left the window.
   */
  leaving: (on: boolean, at?: Spot, gone?: boolean) => void;
  /** A phone: the sheet of the form has been pulled down by `y` px, `strain` 0..1 of what it takes to
   * lose it; null: it is back where it was. */
  held: (pull: { y: number; strain: number; finger: Spot } | null) => void;
  /** The form gave way to an outcome, or came back. */
  turn: (state: "form" | "sent" | "other") => void;
  /** The panel opened: find a place and start afresh. */
  wake: () => void;
  /** The panel closed. */
  sleep: () => void;
}

/** What must not be covered: elements by their box, and texts by the lines they really take. */
const THINGS =
  "input:not([type=radio], [type=checkbox]), .ta, .chip, .check, .btn, .qr svg, .sent-line";
const TEXTS = "h1, h2, h3, p, legend, .field > label:not(.check), dt, dd, a";

export function makeMate(root: HTMLElement, scroller: HTMLElement | null): Mate | null {
  const layer = root.querySelector<HTMLElement>("[data-mate-layer]");
  const el = root.querySelector<HTMLElement>("[data-mate]");
  const body = el?.querySelector<HTMLElement>("[data-mate-body]");
  const patch = el?.querySelector<SVGPathElement>("[data-mate-patch]");
  const bubble = makeBubble(root);
  const face = el && body && makeFace(el, body);
  if (!layer || !el || !body || !patch || !bubble || !face) return null;
  const say = bubble.el;
  const phone = matchMedia(PHONE);
  const reduce = reducedMotion();
  const lines = bubble.lines as Partial<Record<Line, string>>;

  // ---- the mood ----
  let asleep = false;
  let peeking = false;
  /** What it does all the time: whatever is the strongest reason. */
  const stance = (): Manner | null => {
    if (frightened) return phone.matches ? "clings" : "scared";
    if (asleep) return "sleep";
    if (peeking) return "peek";
    return phone.matches ? "grips" : null;
  };
  const pose = () => face.keep(stance());
  const feel = (to: number, tears = false) => {
    el.classList.toggle("crying", tears);
    face.feel(to);
  };

  let timers: number[] = [];
  const calm = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  /** Nobody comes for a long time: it pulls itself together, passes the time, and nods off. */
  const alone = (from: number) => {
    const then = (ms: number, what: () => void) =>
      timers.push(window.setTimeout(() => !document.hidden && what(), from + ms));
    then(ALONE.sniff, () => {
      face.act("sniff");
      feel(0.3);
    });
    then(ALONE.hum, () => {
      feel(0.55);
      tell("hum", 4200);
      face.act("whistle");
    });
    then(ALONE.yawn, () => face.act("yawn"));
    then(ALONE.sleep, () => {
      hush();
      asleep = true;
      pose();
    });
  };
  /** Somebody is back. */
  const rouse = () => {
    if (!asleep) return;
    asleep = false;
    pose();
    feel(1);
    face.act("start");
    tell("woke", 2600, true);
  };
  const miss = (after = { flat: FLAT, sad: SAD, tears: TEARS }) => {
    calm();
    timers = [
      window.setTimeout(() => feel(0), after.flat),
      window.setTimeout(() => {
        feel(-0.82);
        tell("waiting", 5000);
      }, after.sad),
      window.setTimeout(() => feel(-1, true), after.tears),
    ];
    alone(after.tears);
  };

  // ---- the words ----
  let speaking: Line | null = null;
  let quiet = 0;
  /** What was said already: only the cry and the sigh may be heard twice. */
  const said = new Set<Line>();
  const hush = () => {
    clearTimeout(quiet);
    el.classList.remove("puzzled");
    face.grin(false);
    if (!speaking) return;
    speaking = null;
    bubble.show(false);
    if (!loose.on()) later();
  };
  /** Says a line for `ms`, or until it is told to stop. */
  const tell = (line: Line, ms = 0, again = false) => {
    const text = lines[line];
    if (!awake || !text || (said.has(line) && !again)) return;
    said.add(line);
    clearTimeout(quiet);
    speaking = line;
    const time = bubble.write(text, VOICES[line]);
    face.grin(GRINS.has(line));
    // A thought is not said aloud.
    if (bubble.voice !== "thought") face.talk(time);
    el.classList.toggle("puzzled", line === "typo" || line === "missed");
    if (frightened && loose.on()) {
      // Out on the page: the window is its room, and the script that moves it finds the place.
      const m = clamp(Math.sqrt((innerWidth * innerHeight) / ENOUGH), 0.62, 1);
      say.style.setProperty("--m", phone.matches ? "0.9" : m.toFixed(3));
      const room = phone.matches ? loose.beside() : Math.min(320, innerWidth * 0.5);
      say.style.setProperty("--room", `${Math.round(room)}px`);
      loose.reword();
      void say.offsetWidth;
      bubble.show(!phone.matches);
    } else place();
    if (ms) quiet = window.setTimeout(hush, ms);
    const move = GESTURES[line];
    if (move) face.act(move);
  };

  // ---- the place ----
  let spot: { x: number; y: number; k: number } | null = null;
  let awake = false;
  let frightened = false;
  /** Nobody came back for a long time: it begs no more until somebody does. */
  let gaveUp = false;
  let hope = 0;

  /** A place a pointer came for: it keeps off it for a while. */
  let aside: { x: number; y: number; until: number } | null = null;

  /** The part of the form on the screen, in the coordinates of the form; `whole` with the contacts. */
  const view = (base: DOMRect, whole = false): Box => {
    const seen = scroller?.getBoundingClientRect();
    const eye = window.visualViewport;
    const header = document.querySelector<HTMLElement>("[data-header]");
    const top = seen ? seen.top : (header?.offsetHeight ?? 0);
    // The keyboard of a phone covers the lower part of the screen.
    const low = eye ? eye.offsetTop + eye.height : innerHeight;
    const rim = base.width > NARROW ? 22 : 10;
    // With the contacts beside the form, its own room is on the side of the form.
    const side = root.querySelector<HTMLElement>(".cf-side")?.getBoundingClientRect();
    const beside = side && side.left > base.left + 1 && !whole;
    const edge = beside ? side.left - base.left : base.width;
    return {
      l: Math.max(0, (seen?.left ?? 0) - base.left) + rim + 2,
      t: Math.max(0, top - base.top) + rim,
      r: Math.min(edge, (seen?.right ?? innerWidth) - base.left) - rim,
      b: Math.min(base.height, Math.min(seen?.bottom ?? innerHeight, low) - base.top) - rim,
    };
  };

  /** Everything that stands in the form, and what it costs to cover it. */
  const taken = (base: DOMRect): Cover[] => {
    const boxes: Cover[] = [];
    const add = (r: DOMRect, cost: number, more = 0) => {
      if (r.width && r.height)
        boxes.push({
          l: r.left - base.left - more,
          t: r.top - base.top - more,
          r: r.right - base.left + more,
          b: r.bottom - base.top + more,
          cost,
        });
    };
    const active = document.activeElement;
    // A fright lasts a moment: then even the field in use may be covered.
    const inUse =
      !frightened && active && root.contains(active) && active.matches("input, textarea");
    for (const thing of root.querySelectorAll<HTMLElement>(THINGS)) {
      const cost = thing.matches(".cf-side *")
        ? PRICE.side
        : thing.matches("[data-cf-send]")
          ? PRICE.send
          : thing.matches(".ta")
            ? PRICE.area
            : thing.matches("input")
              ? PRICE.field
              : PRICE.thing;
      add(thing.getBoundingClientRect(), inUse && thing.contains(active) ? Infinity : cost);
    }
    // Only the runs of text themselves: a heading's block wrapper is as wide as the column and
    // would leave no room beside a short title.
    const range = document.createRange();
    for (const text of root.querySelectorAll<HTMLElement>(TEXTS)) {
      if (text.closest(".ta, .btn, .check")) continue;
      const cost = text.matches(".cf-side *")
        ? PRICE.side
        : inUse && text.closest("[data-field]")?.contains(active)
          ? Infinity
          : PRICE.text;
      const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (!node.textContent?.trim()) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) add(r, cost);
      }
    }
    const close = scroller?.parentElement?.querySelector("[data-sheet-close]");
    if (close) add(close.getBoundingClientRect(), Infinity, 4);
    // The seam between the form and the contacts beside it: the patch has one colour.
    const side = root.querySelector<HTMLElement>(".cf-side")?.getBoundingClientRect();
    if (side && side.left > base.left + 1)
      add(new DOMRect(side.left - 1, side.top, 2, side.height), 45);
    return boxes;
  };

  /** The colour of the page at a point of the screen, under the two of them. */
  const ground = (x: number, y: number): string => {
    for (const under of document.elementsFromPoint(x, y)) {
      if (el.contains(under) || say.contains(under)) continue;
      const colour = getComputedStyle(under).backgroundColor;
      if (colour !== "transparent" && !/[,/]\s*0\)$/.test(colour)) return colour;
    }
    return "";
  };

  const air = (x: number, y: number, k: number, boxes: Box[], need: number) =>
    clearance(x, y, W * k, H * k, boxes, AIR, need);

  const stand = (next: { x: number; y: number; k: number }) => {
    // Still out on the page: it runs home first (see `settle`).
    if (loose.on()) {
      spot = next;
      return;
    }
    // The first time it simply appears where it belongs.
    if (!spot) el.style.transition = "opacity 0.3s";
    el.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.k})`;
    if (!spot) {
      void el.offsetWidth;
      el.style.transition = "";
    }
    spot = next;
    el.classList.add("here");
  };
  /** `at` is the corner of the bubble with the reach of its ink; `along`: how far from the middle of its
   * side the tail is. */
  const speak = (at: Spot, side: Side, along = 0) => {
    const out = bubble.reach;
    bubble.draw(side, BETWEEN - 3, along);
    says = { x: at.x + out, y: at.y + out };
    if (!loose.on()) say.style.translate = `${says.x.toFixed(1)}px ${says.y.toFixed(1)}px`;
    bubble.show(true);
  };
  /** The corner of the words in the form, once they have a place there. */
  let says: Spot | null = null;

  /** On the page, over something: the patch takes the colour of the ground there. */
  const cover = (base: DOMRect, at: Spot, k: number, price: number) => {
    const colour = ground(base.left + at.x + (W * k) / 2, base.top + at.y + (H * k) / 2);
    el.style.setProperty("--ground", colour);
    el.classList.toggle("over", price > 0);
    if (spot && at.x === spot.x && at.y === spot.y && patch.hasAttribute("d")) return;
    patch.setAttribute("d", scrap(W, H, hand(Math.random() * 1e9)));
  };

  /** Finds a place for it together with its bubble. False when even the page has none. */
  const placePair = (base: DOMRect, seen: Box, boxes: Cover[]): boolean => {
    const narrow = base.width <= NARROW;
    const all = view(base, true);
    const [width, height] = [all.r - all.l, all.b - all.t];
    // A big zoom: a small window in big pixels. The two of them give way a little.
    const m = clamp(Math.sqrt((width * height) / ENOUGH), 0.62, 1);
    say.style.setProperty("--m", m.toFixed(3));
    say.style.setProperty("--room", `${Math.round(width * 0.72)}px`);
    const cloud = bubble.size();
    const need = narrow ? PAIR_NEED_NARROW : PAIR_NEED;
    const step = narrow ? STEP / 2 : STEP;
    for (const k of frightened ? BIG : ROOMY) {
      const who = { w: W * k, h: H * k };
      const pair = pickPair(seen, who, cloud, BETWEEN, boxes, spot, need, step);
      if (!pair) continue;
      el.classList.remove("over");
      stand({ ...pair.who, k });
      speak(pair.bubble, pair.side);
      return true;
    }
    for (const less of [1, 0.8, 0.62]) {
      const k = (frightened ? ON_PAGE_BIG : ON_PAGE) * m * less;
      const who = { w: W * k, h: H * k };
      if (less < 1) {
        // The words give way too, but stay readable.
        say.style.setProperty("--m", Math.max(0.6, m * less).toFixed(3));
        Object.assign(cloud, bubble.size());
      }
      const pair = cheapestPair(all, who, cloud, BETWEEN, boxes, spot, STEP);
      if (!pair) continue;
      cover(base, pair.who, k, pair.toll);
      stand({ ...pair.who, k });
      speak(pair.bubble, pair.side);
      return true;
    }
    return false;
  };

  /** On a phone: in the dock, at the end of the line where reading starts, the words beside it. */
  const sit = () => {
    loose.home();
    const base = layer.getBoundingClientRect();
    if (!base.width || !base.height) return;
    const rtl = document.documentElement.dir === "rtl";
    const k = Math.min(0.86, base.width / 440, (base.height + 4) / H);
    const x = rtl ? base.width - 12 - W * k : 12;
    stand({ x, y: base.height - H * k, k });
    el.classList.remove("over");
    pose();
    if (speaking) {
      const coin = root.querySelector("[data-cf-next]")?.getBoundingClientRect();
      const end = coin?.width ? (rtl ? base.right - coin.right : coin.left - base.left) : 0;
      const out = bubble.reach;
      // With the whole screen to itself it talks over its head, across the dock; above a keyboard
      // there is only the place beside it, up to the coin.
      const tall = base.height > 120;
      const free = tall ? base.width - 36 : (end || base.width - 6) - W * k - 12 - 10;
      const room = free - 2 * out;
      say.style.setProperty("--m", "1");
      say.style.setProperty("--room", `${Math.round(room)}px`);
      // The longest word has to fit, whatever the language.
      say.style.width = "min-content";
      const word = say.offsetWidth;
      say.style.width = "";
      const m = word > room ? clamp(room / word, 0.72, 1) : 1;
      say.style.setProperty("--m", m.toFixed(3));
      // Above the dock are the fields: words of many lines are smaller, which makes them fewer.
      if (!tall && bubble.size().h > base.height)
        say.style.setProperty("--m", Math.max(0.72, m * 0.84).toFixed(3));
      const cloud = bubble.size();
      if (tall) {
        const left = rtl ? base.width - 18 - cloud.w : 18;
        const mouth = x + (W * k) / 2;
        const end = cloud.w / 2 - out - 34;
        speak(
          { x: left, y: base.height - H * k - cloud.h - 6 },
          "above",
          clamp(mouth - left - cloud.w / 2, -end, end),
        );
      } else {
        // A word or two beside the eyes; more lines grow upwards, over what is above the dock.
        const low = base.height - cloud.h + out - 6;
        speak(
          {
            x: rtl ? x - cloud.w - 2 : x + W * k + 2,
            y: Math.min(low, base.height - (H * k) / 2 - cloud.h / 2 - 8),
          },
          rtl ? "left" : "right",
        );
      }
    } else bubble.show(false);
    watch();
  };

  const place = () => {
    if (!awake || !root.offsetWidth || (frightened && loose.on())) return;
    if (phone.matches) return sit();
    pose();
    find();
    settle();
  };

  /** Back from the page to the place it has just found in the form: it runs there, then the form has it
   * again. */
  const settle = () => {
    if (!loose.on() || !spot) return;
    const base = root.getBoundingClientRect();
    const here = spot;
    const middle = {
      x: base.left + here.x + (W * here.k) / 2,
      y: base.top + here.y + (H * here.k) / 2,
    };
    const word = speaking && says;
    const cloud = word
      ? {
          x: base.left + word.x + say.offsetWidth / 2,
          y: base.top + word.y + say.offsetHeight / 2,
        }
      : null;
    loose.bring(middle, here.k, cloud, () => {
      loose.home();
      el.style.transition = "none";
      stand(here);
      if (word) say.style.translate = `${word.x.toFixed(1)}px ${word.y.toFixed(1)}px`;
      void el.offsetWidth;
      el.style.transition = "";
    });
  };

  const find = () => {
    const base = root.getBoundingClientRect();
    const seen = view(base);
    const boxes = taken(base);
    const need = base.width > NARROW ? NEED : NEED_NARROW;
    if (aside && aside.until > performance.now())
      boxes.push({
        l: aside.x - 60,
        t: aside.y - 45,
        r: aside.x + 60,
        b: aside.y + 45,
        cost: Infinity,
      });
    if (speaking && placePair(base, seen, boxes)) {
      watch();
      return;
    }
    bubble.show(false);
    const active = document.activeElement;
    const near =
      active && root.contains(active) && active.matches("input, textarea")
        ? active.getBoundingClientRect()
        : null;
    const eye = near
      ? { x: near.left + near.width / 2 - base.left, y: near.top + near.height / 2 - base.top }
      : null;

    const value = (x: number, y: number, k: number) => {
      const free = air(x, y, k, boxes, need);
      if (free < 0) return -Infinity;
      const cx = x + (W * k) / 2;
      const cy = y + (H * k) / 2;
      const toEye = eye ? Math.hypot(cx - eye.x, cy - eye.y) : 0;
      const toOld = spot ? Math.hypot(x - spot.x, y - spot.y) : 0;
      return free * 3 + k * 90 - toEye * 0.05 - toOld * 0.03;
    };

    // It stays where it is while the place is free, on the screen and about as good as any.
    const fits =
      spot &&
      spot.x >= seen.l &&
      spot.y >= seen.t &&
      spot.x + W * spot.k <= seen.r &&
      spot.y + H * spot.k <= seen.b;
    const now = fits && spot ? value(spot.x, spot.y, spot.k) : -Infinity;
    let best = now;
    let next = now > -Infinity ? spot : null;
    for (const k of SIZES) {
      for (let y = seen.t; y + H * k <= seen.b; y += STEP)
        for (let x = seen.l; x + W * k <= seen.r; x += STEP) {
          const v = value(x, y, k);
          if (v > best + (next === spot && spot ? 22 : 0)) {
            best = v;
            next = { x, y, k };
          }
        }
      if (next) break;
    }
    if (next) el.classList.remove("over");
    else {
      // No room at all: on the page, where it matters least.
      const k = ON_PAGE * 0.8;
      const all = view(base, true);
      const alone = cheapestPair(all, { w: W * k, h: H * k }, null, 0, boxes, spot, STEP);
      if (alone) {
        cover(base, alone.who, k, alone.toll);
        next = { ...alone.who, k };
      }
    }
    if (next && next !== spot) stand(next);
    el.classList.toggle("here", Boolean(next));
    watch();
  };

  /** Where a pointer was seen last, on the screen. */
  let pointer: Spot | null = null;
  const middleOf = (thing: Element | null | undefined): Spot | null => {
    const r = thing?.getBoundingClientRect();
    return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  };
  /** The eyes: on the cross when it is frightened, on the button when all is ready, else where somebody
   * writes, or on a pointer that comes near. With nothing to look at they wander. */
  const watch = () => {
    if (!spot || loose.on()) return;
    const base = (phone.matches ? layer : root).getBoundingClientRect();
    const me = {
      x: base.left + spot.x + (W * spot.k) / 2,
      y: base.top + spot.y + H * spot.k * 0.36,
    };
    const field = document.activeElement;
    const writes =
      field && root.contains(field) && field.matches("input:not([type=radio]), textarea")
        ? caretOf(field as HTMLInputElement)
        : null;
    const near =
      pointer && Math.hypot(pointer.x - me.x, pointer.y - me.y) < NEAR * (writes ? 0.45 : 1)
        ? pointer
        : null;
    const at = frightened
      ? middleOf(scroller?.parentElement?.querySelector("[data-sheet-close]"))
      : speaking === "ready"
        ? middleOf(root.querySelector("[data-cf-send]"))
        : (near ?? writes);
    face.look(at && { x: at.x - me.x, y: at.y - me.y });
  };

  const loose: Loose = makeLoose({
    layer,
    el,
    say,
    look: face.look,
    reach: face.reach,
    size: { w: W, h: H },
    between: BETWEEN,
    bubble: bubble.size,
    draw: (side) => bubble.draw(side, BETWEEN - 3),
  });

  let soon = 0;
  const later = (ms = 110) => {
    clearTimeout(soon);
    soon = window.setTimeout(place, ms);
  };
  let rolled = 0;
  (scroller ?? window).addEventListener(
    "scroll",
    () => {
      if (!awake || phone.matches) return;
      later();
      // The form flies past under it: it sways.
      const y = scroller?.scrollTop ?? scrollY;
      if (!asleep && Math.abs(y - rolled) < 300) face.push(clamp((y - rolled) * 1.6, -70, 70));
      rolled = y;
    },
    { passive: true },
  );
  window.visualViewport?.addEventListener("resize", () => awake && later(180));
  const isPhone = (field: EventTarget | null) =>
    field instanceof HTMLInputElement && Boolean(field.closest('[data-field="phone"]'));
  root.addEventListener("focusin", (e) => {
    later(60);
    if (!awake) return;
    rouse();
    // A number is a private thing: it does not look.
    if (peeking === isPhone(e.target)) return;
    peeking = isPhone(e.target);
    pose();
    if (peeking) tell("peek", WORD);
  });
  root.addEventListener("focusout", (e) => {
    if (!peeking || !isPhone(e.target)) return;
    peeking = false;
    pose();
  });
  // Day or night has come while it stands there.
  new MutationObserver(() => {
    if (!awake || asleep || frightened) return;
    face.act(document.documentElement.dataset.theme === "dark" ? "wow" : "wince");
  }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  new ResizeObserver(() => awake && later(60)).observe(root);
  // A spot found before the fonts came was measured on other letters: look again.
  document.fonts?.addEventListener("loadingdone", () => awake && later(60));
  new MutationObserver(() => awake && later(30)).observe(root, {
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });

  // Somebody comes for what is under it: it steps aside.
  let seen = 0;
  root.addEventListener("pointermove", (e) => {
    if (!awake || frightened || !spot || e.pointerType === "touch") return;
    pointer = { x: e.clientX, y: e.clientY };
    seen ||= requestAnimationFrame(() => {
      seen = 0;
      watch();
    });
    if (asleep) {
      const r = el.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < 110) {
        rouse();
        miss(wrote ? undefined : READING);
      }
    }
    if (!el.classList.contains("over")) return;
    const inside = (r: DOMRect) =>
      e.clientX > r.left - 8 &&
      e.clientX < r.right + 8 &&
      e.clientY > r.top - 8 &&
      e.clientY < r.bottom + 8;
    const speaks = say.classList.contains("here") && inside(say.getBoundingClientRect());
    if (!speaks && !inside(el.getBoundingClientRect())) return;
    const base = root.getBoundingClientRect();
    aside = {
      x: e.clientX - base.left,
      y: e.clientY - base.top,
      until: performance.now() + ASIDE,
    };
    later(0);
  });

  // A finger or a pointer on it: it laughs, and more each time, until its head goes round. The field in
  // use keeps the keyboard.
  let tickles = 0;
  let touched = 0;
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (frightened) return;
    if (asleep) {
      rouse();
      miss(wrote ? undefined : READING);
      return;
    }
    const t = performance.now();
    tickles = t - touched < TICKLES ? tickles + 1 : 1;
    touched = t;
    feel(1);
    if (tickles === 4) tell("laugh", 2100, true);
    else if (tickles === 7) {
      tell("dizzy", 2700, true);
      face.act("tease", 2900);
      tickles = 0;
      touched = t + 3200;
    } else if (tickles === 1) tell("tickle", 1800, true);
    else if (tickles !== 5 && tickles !== 6) face.act("giggle");
    // Somebody who plays with it is not gone.
    miss(READING);
  });

  /** Is the pointer on the cross? It must stay in sight under all that begging. */
  const onCross = (at: Spot) => {
    const r = scroller?.parentElement?.querySelector("[data-sheet-close]")?.getBoundingClientRect();
    return Boolean(r && at.x >= r.left && at.x <= r.right && at.y >= r.top && at.y <= r.bottom);
  };

  let outcome: "form" | "sent" | "other" = "form";
  let finished = false;
  let wrote = false;
  document.addEventListener("visibilitychange", () => {
    if (!awake || !wrote) return;
    // Nobody is missed while the page is out of sight.
    if (document.hidden) calm();
    else if (face.mood() < 1) miss();
  });

  /** How fast somebody types, and how many letters in a row have been rubbed out. */
  let heat = 0;
  let struck = 0;
  let rubbed = 0;
  return {
    wrote(whole, what) {
      wrote = true;
      const t = performance.now();
      heat = clamp(heat - (t - struck) / 260, 0, 8) + 1;
      struck = t;
      const field = what?.target;
      const long = field instanceof HTMLTextAreaElement ? field.value.length : 0;
      const back = what instanceof InputEvent && what.inputType.startsWith("delete");
      rubbed = back ? rubbed + 1 : 0;
      if (asleep) rouse();
      feel(heat > FAST ? 1.14 : 1);
      if (speaking && STALE.has(speaking)) hush();
      if (whole) calm();
      else miss();
      if (whole && !finished) tell("ready", 4500);
      else if (rubbed === RUBBED) tell("erase", WORD);
      else if (long > MANY) tell("long", WORD);
      finished = whole;
      if (!face.busy() && !peeking) face.act(back ? "wince" : "key");
      later(160);
      watch();
    },
    heard(field, right) {
      // "All done" is the better news.
      if (frightened || speaking === "ready") return;
      if (!right) {
        feel(0.1);
        tell("typo", WORD, true);
        return;
      }
      const line = field === "given" || field === "family" ? "met" : field;
      if (line in lines) tell(line as Line, WORD);
    },
    missed() {
      feel(-0.45);
      tell("missed", 4000, true);
    },
    leaving(on, at, gone = false) {
      if (!awake) return;
      if (on) {
        if (gaveUp) return;
        if (outcome === "sent") return tell("bye");
        const runs = Boolean(at) && !reduce && !phone.matches && canRun();
        const run = () => at && loose.chase(at, gone, onCross(at) ? 56 : 0);
        if (!frightened) {
          calm();
          frightened = true;
          asleep = false;
          el.classList.remove("crying");
          el.classList.add("scared");
          pose();
          if (runs) run();
          tell("stay", 0, true);
        } else if (runs) run();
        clearTimeout(hope);
        hope = window.setTimeout(() => {
          gaveUp = true;
          frightened = false;
          el.classList.remove("scared");
          pose();
          feel(-1, true);
          hush();
          later(0);
        }, HOPE);
        return;
      }
      if (!frightened && !gaveUp) return;
      clearTimeout(hope);
      frightened = gaveUp = false;
      el.classList.remove("scared");
      pose();
      feel(1);
      tell("phew", 2400, true);
      miss(wrote ? undefined : READING);
    },
    held(pull) {
      if (!awake || outcome === "sent") return;
      if (pull) {
        if (!frightened) {
          calm();
          frightened = true;
          asleep = false;
          el.classList.remove("crying");
          el.classList.add("scared");
          pose();
          loose.hold(pull.y, pull.strain, pull.finger);
          tell("stay", 0, true);
        }
        loose.hold(pull.y, pull.strain, pull.finger);
        return;
      }
      if (!frightened) return;
      frightened = false;
      el.classList.remove("scared");
      pose();
      loose.home();
      // From the edge of the sheet back onto its seat: it comes up there.
      spot = null;
      feel(1);
      tell("phew", 2400, true);
      face.push(-150);
      miss(wrote ? undefined : READING);
    },
    turn(state) {
      outcome = state;
      calm();
      hush();
      feel(state === "sent" ? 1 : clamp(face.mood(), 0, 1) * (state === "form" ? 1 : 0.5));
      wrote = false;
      if (state === "sent") tell("sent", 5200, true);
      if (state === "other") face.act("shrug", 260);
      later(30);
    },
    wake() {
      awake = true;
      wrote = false;
      finished = false;
      said.clear();
      face.live(true);
      feel(1);
      requestAnimationFrame(place);
      // Something was written here before: it has kept it.
      const kept = [
        ...root.querySelectorAll<HTMLInputElement>("[data-field] :is(input, textarea)"),
      ];
      const again = kept.some(
        (field) => !["radio", "checkbox"].includes(field.type) && field.value.trim(),
      );
      miss(READING);
      // On a phone its place for words stays open, so the hello stays too, until the next word.
      const hello = phone.matches ? 0 : READING.flat - HELLO_AFTER;
      timers.push(window.setTimeout(() => tell(again ? "back" : "hello", hello), HELLO_AFTER));
    },
    sleep() {
      clearTimeout(hope);
      loose.home();
      hush();
      awake = false;
      frightened = gaveUp = asleep = peeking = false;
      calm();
      pose();
      face.live(false);
      spot = aside = pointer = null;
      el.classList.remove("here", "scared", "over");
    },
  };
}
