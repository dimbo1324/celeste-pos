/**
 * The little company in the form (see Mate.astro): two dots and a line.
 *
 * Its mood: a smile while something is being written; a flat line a second and a half after the
 * last letter; sad after that, then tears. A form with nothing left to fill keeps it smiling.
 *
 * Its place: the emptiest spot in the part of the form that is on the screen. The text, the fields
 * and the buttons are measured, every spot of a grid is tried, and the one with the most air
 * around it wins; a spot near by and near the field in use wins over an equal one far away. It
 * keeps well away from words and fields, and it is as big as the free room allows: it shrinks
 * only where nothing else fits, and hides only where nothing fits at all.
 */
import { type Box, clearance } from "../lib/room";
import { clamp, reducedMotion } from "./motion";

const FLAT = 1500; // ms without writing until the line goes flat
const SAD = 4500; // and until it turns down
const TEARS = 6500; // and until it cries
const W = 120; // px, its full size (as in Mate.astro)
const H = 95;
const SIZES = [1, 0.84, 0.68, 0.52]; // tried in this order: the biggest that finds room wins
const STEP = 12; // px between the spots that are tried
const AIR = 96; // px of free space around it beyond which more is no better
const NEED = 24; // px it must keep from any word, field or button
const NEED_NARROW = 14; // the same in a narrow form, where room is short
const NARROW = 600; // px: a form this wide or less is narrow

export interface Mate {
  /** Something was written; `whole` when nothing is left to fill in. */
  wrote: (whole: boolean) => void;
  /** The form gave way to an outcome, or came back. */
  turn: (state: "form" | "sent" | "other") => void;
  /** The panel opened: find a place and start afresh. */
  wake: () => void;
  /** The panel closed. */
  sleep: () => void;
}

/** What must not be covered: elements by their box, and texts by the lines they really take. */
const THINGS =
  "input:not([type=radio], [type=checkbox]), .ta, .chip, .check, .btn, .qr img, .sent-line";
const TEXTS = "h1, h2, h3, p, legend, .field > label:not(.check), dt, dd, a";

export function makeMate(root: HTMLElement, scroller: HTMLElement | null): Mate | null {
  const el = root.querySelector<HTMLElement>("[data-mate]");
  const mouth = el?.querySelector<SVGPathElement>("[data-mate-mouth]");
  const look = el?.querySelector<SVGGElement>("[data-mate-look]");
  if (!el || !mouth || !look) return null;
  const reduce = reducedMotion();

  // ---- the mood ----
  let bend = 0;
  let speed = 0;
  let aim = 0;
  let frame = 0;
  const shape = () => {
    const ends = (8 - 5 * bend).toFixed(2);
    mouth.setAttribute("d", `M-21 ${ends} Q0 ${(8 + 21 * bend).toFixed(2)} 21 ${ends}`);
  };
  const swing = () => {
    speed = (speed + (aim - bend) * 0.14) * 0.78;
    bend += speed;
    const still = Math.abs(aim - bend) < 0.004 && Math.abs(speed) < 0.004;
    if (still) bend = aim;
    shape();
    frame = still ? 0 : requestAnimationFrame(swing);
  };
  const feel = (to: number, tears = false) => {
    aim = to;
    el.classList.toggle("crying", tears);
    if (reduce) {
      bend = aim;
      shape();
    } else if (!frame) frame = requestAnimationFrame(swing);
  };

  let timers: number[] = [];
  const calm = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  const miss = () => {
    calm();
    timers = [
      window.setTimeout(() => feel(0), FLAT),
      window.setTimeout(() => feel(-0.82), SAD),
      window.setTimeout(() => feel(-1, true), TEARS),
    ];
  };

  // ---- the place ----
  let spot: { x: number; y: number; k: number } | null = null;
  let awake = false;

  /** The part of the form on the screen, in the coordinates of the form. */
  const view = (base: DOMRect): Box => {
    const seen = scroller?.getBoundingClientRect();
    const eye = window.visualViewport;
    const header = document.querySelector<HTMLElement>("[data-header]");
    const top = seen ? seen.top : (header?.offsetHeight ?? 0);
    // The keyboard of a phone covers the lower part of the screen.
    const low = eye ? eye.offsetTop + eye.height : innerHeight;
    const rim = base.width > NARROW ? 22 : 10;
    // With the contacts beside the form, it stays on the side of the form.
    const side = root.querySelector<HTMLElement>(".cf-side")?.getBoundingClientRect();
    const edge = side && side.left > base.left + 1 ? side.left - base.left : base.width;
    return {
      l: Math.max(0, (seen?.left ?? 0) - base.left) + rim + 2,
      t: Math.max(0, top - base.top) + rim,
      r: Math.min(edge, (seen?.right ?? innerWidth) - base.left) - rim,
      b: Math.min(base.height, Math.min(seen?.bottom ?? innerHeight, low) - base.top) - rim,
    };
  };

  const taken = (base: DOMRect): Box[] => {
    const boxes: Box[] = [];
    const add = (r: DOMRect) => {
      if (r.width && r.height)
        boxes.push({
          l: r.left - base.left,
          t: r.top - base.top,
          r: r.right - base.left,
          b: r.bottom - base.top,
        });
    };
    for (const thing of root.querySelectorAll<HTMLElement>(THINGS))
      add(thing.getBoundingClientRect());
    // Only the runs of text themselves: a heading's block wrapper is as wide as the column and
    // would leave no room beside a short title.
    const range = document.createRange();
    for (const text of root.querySelectorAll<HTMLElement>(TEXTS)) {
      if (text.closest(".ta, .btn, .check")) continue;
      const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (!node.textContent?.trim()) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) add(r);
      }
    }
    const close = scroller?.parentElement?.querySelector("[data-sheet-close]");
    if (close) add(close.getBoundingClientRect());
    // The seam between the form and the contacts beside it.
    const side = root.querySelector<HTMLElement>(".cf-side")?.getBoundingClientRect();
    if (side && side.left > base.left + 1)
      add(new DOMRect(side.left - 1, side.top, 2, side.height));
    return boxes;
  };

  const air = (x: number, y: number, k: number, boxes: Box[], need: number) =>
    clearance(x, y, W * k, H * k, boxes, AIR, need);

  const place = () => {
    if (!awake || !root.offsetWidth) return;
    const base = root.getBoundingClientRect();
    const seen = view(base);
    const boxes = taken(base);
    const need = base.width > NARROW ? NEED : NEED_NARROW;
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
    if (next && next !== spot) {
      // The first time it simply appears where it belongs.
      if (!spot) el.style.transition = "opacity 0.3s";
      el.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.k})`;
      if (!spot) {
        void el.offsetWidth;
        el.style.transition = "";
      }
      spot = next;
    }
    el.classList.toggle("here", Boolean(next));

    // The eyes follow the field in use.
    if (next && eye) {
      const a = Math.atan2(eye.y - next.y - H / 2, eye.x - next.x - W / 2);
      look.style.transform = `translate(${(Math.cos(a) * 3.2).toFixed(1)}px, ${(Math.sin(a) * 2.6).toFixed(1)}px)`;
    } else look.style.transform = "";
  };

  let soon = 0;
  const later = (ms = 110) => {
    clearTimeout(soon);
    soon = window.setTimeout(place, ms);
  };
  (scroller ?? window).addEventListener("scroll", () => awake && later(), { passive: true });
  window.visualViewport?.addEventListener("resize", () => awake && later(180));
  root.addEventListener("focusin", () => later(60));
  new ResizeObserver(() => awake && later(60)).observe(root);
  // A spot found before the fonts came was measured on other letters: look again.
  document.fonts?.addEventListener("loadingdone", () => awake && later(60));
  new MutationObserver(() => awake && later(30)).observe(root, {
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });

  let wrote = false;
  document.addEventListener("visibilitychange", () => {
    if (!awake || !wrote) return;
    // Nobody is missed while the page is out of sight.
    if (document.hidden) calm();
    else if (aim < 1) miss();
  });

  return {
    wrote(whole) {
      wrote = true;
      feel(1);
      if (whole) calm();
      else miss();
      if (!reduce && !el.getAnimations().some((a) => a.id === "nod"))
        el.firstElementChild?.animate(
          [
            { transform: "none" },
            { transform: "translateY(-4px) scale(1.05)" },
            { transform: "none" },
          ],
          { duration: 220, easing: "ease-out" },
        );
      later(160);
    },
    turn(state) {
      calm();
      feel(state === "sent" ? 1 : clamp(aim, 0, 1) * (state === "form" ? 1 : 0.5));
      wrote = false;
      later(30);
    },
    wake() {
      awake = true;
      wrote = false;
      feel(0);
      requestAnimationFrame(place);
    },
    sleep() {
      awake = false;
      calm();
      spot = null;
      el.classList.remove("here");
    },
  };
}
