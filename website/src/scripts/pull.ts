/**
 * On a phone the form is a sheet that a finger can pull down, and the smiley does not want to let it
 * go: it holds on to the upper edge, so the sheet follows the finger unwillingly. Let go early and
 * the sheet springs back; pull on, or flick it, and it falls off the screen and the form is closed.
 * The cross and the "back" of the phone do the same by themselves.
 */
import { buzz } from "./buzz";
import type { Mate } from "./mate";
import { animate, clamp, easeOut, lerp, reducedMotion, span, spring } from "./motion";

const WEIGHT = 0.68; // px the sheet goes for a px of the finger: somebody is holding it
const GIVES = 190; // px of the sheet at which it can be held no longer
const FLICK = 0.9; // px/ms: a finger that flicks it away
const START = 6; // px that tell a pull from a touch

export interface Pull {
  /** The sheet comes up from below. */
  open: () => void;
  /** The smiley tries to hold it, and it goes. A second call lets it go at once. */
  fall: () => void;
}

export function makePull(
  sheet: HTMLDialogElement,
  scroller: HTMLElement,
  applies: () => boolean,
  mate: () => Mate | null,
  /** The sheet is gone from the screen. */
  gone: () => void,
): Pull {
  let y = 0;
  let halt: (() => void) | null = null;
  let falling = false;
  let finger = { x: innerWidth / 2, y: 0 };

  const put = (to: number) => {
    y = to;
    sheet.style.transform = y > 0 ? `translateY(${y.toFixed(1)}px)` : "";
    sheet.classList.toggle("pulled", y > 0);
    if (y > 0) mate()?.held({ y, strain: clamp(y / GIVES), finger });
  };
  const rest = () => {
    halt?.();
    halt = null;
    falling = false;
    put(0);
  };
  const run = (frame: (t: number) => boolean) => {
    halt?.();
    halt = animate(frame);
  };

  /** Off the screen, faster and faster. */
  const drop = () => {
    const from = y;
    const way = innerHeight + 160 - from;
    run((t) => {
      const k = clamp(t / 0.34);
      put(from + way * k * k);
      if (k < 1) return true;
      falling = false;
      halt = null;
      gone();
      put(0);
      return false;
    });
  };
  /** Back up: it was not meant. */
  const back = () => {
    const from = y;
    run((t) => {
      const k = t / 0.5;
      put(Math.max(0, from * (1 - spring(k, 1.4, 5.5))));
      if (k < 1 && y > 0.5) return true;
      rest();
      mate()?.held(null);
      return false;
    });
  };

  const fall = () => {
    if (falling) return drop();
    falling = true;
    if (reducedMotion()) {
      falling = false;
      return gone();
    }
    // It gives way slowly, is held for a moment, and then it goes.
    const from = y;
    const held = Math.max(from, GIVES * 0.78);
    run((t) => {
      put(lerp(from, held, easeOut(span(t, 0, 0.42))) + 3 * Math.sin(t * 46) * span(t, 0.2, 0.5));
      if (t < 0.72) return true;
      drop();
      return false;
    });
  };

  // ---- the finger ----
  let touch: { x: number; y: number; free: boolean } | null = null;
  let pulls = false;
  /** px the sheet would be down with the finger where it touched the screen. */
  let from = 0;
  let track: { y: number; t: number }[] = [];

  /** A pull starts at the very top of the form, and not in a text that scrolls by itself. */
  const free = (target: Element) => {
    if (target.closest("[data-cf-bar]")) return true;
    const text = target.closest("textarea");
    if (text && text.scrollHeight > text.clientHeight + 2) return false;
    return scroller.scrollTop <= 0;
  };

  sheet.addEventListener(
    "touchstart",
    (e) => {
      const one = e.touches[0];
      if (!one || e.touches.length > 1 || falling || !applies() || reducedMotion()) return;
      // Caught on its way back up, it stays under the finger.
      pulls = y > 0;
      if (pulls) halt?.();
      from = y;
      touch = { x: one.clientX, y: one.clientY, free: pulls || free(e.target as Element) };
      track = [];
    },
    { passive: true },
  );
  sheet.addEventListener(
    "touchmove",
    (e) => {
      const one = e.touches[0];
      if (!touch?.free || !one) return;
      const [dx, dy] = [one.clientX - touch.x, one.clientY - touch.y];
      if (!pulls) {
        // Sideways or upwards: the form scrolls, or nothing happens.
        if (dy <= 0 || Math.abs(dx) > dy) {
          if (Math.hypot(dx, dy) > START) touch = null;
          return;
        }
        if (!e.cancelable) return;
        e.preventDefault();
        if (dy < START) return;
        pulls = true;
        from = -dy * WEIGHT;
        (document.activeElement as HTMLElement | null)?.blur();
      }
      e.preventDefault();
      finger = { x: one.clientX, y: one.clientY };
      track.push({ y: one.clientY, t: e.timeStamp });
      if (track.length > 6) track.shift();
      const was = y;
      put(Math.max(0.01, from + dy * WEIGHT));
      // From here on it closes when it is let go: the hand feels where.
      if (was < GIVES && y >= GIVES) buzz("tick");
    },
    { passive: false },
  );
  const lift = () => {
    touch = null;
    if (!pulls) return;
    pulls = false;
    const [first, last] = [track[0], track.at(-1)];
    const speed = first && last && last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
    if (y >= GIVES || (speed > FLICK && y > 36)) {
      falling = true;
      drop();
    } else back();
  };
  sheet.addEventListener("touchend", lift);
  sheet.addEventListener("touchcancel", lift);

  return {
    open: () => {
      rest();
      if (reducedMotion()) return;
      sheet.animate([{ transform: "translateY(100%)" }, { transform: "none" }], {
        duration: 620,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
    },
    fall,
  };
}
