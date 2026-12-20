/**
 * Leads the page to what matters next, smoothly. The visitor is always stronger: a touch, the wheel
 * or a key stops it at once.
 */
import { type Stretch, shiftFor } from "../lib/in-view";
import { animate, clamp, easeInOut, lerp, reducedMotion } from "./motion";

const OWN = ["touchstart", "wheel", "keydown", "pointerdown"] as const;

const AIR = 12; // px between what is shown and the menu

let halt: (() => void) | null = null;

/**
 * Moves the page so that something stands in the free part of the window, only as far as needed.
 * `hold` is the end that stays in sight when the window is too small for the whole, `foot` the px at
 * the bottom that stay free.
 */
export function leadTo(it: Stretch, hold: keyof Stretch, foot = 48): void {
  const header = document.querySelector<HTMLElement>("header");
  const shift = (roof: number) =>
    shiftFor(it, { top: roof + AIR, bottom: innerHeight - foot }, hold);
  const by = shift(Math.max(0, header?.getBoundingClientRect().bottom ?? 0));
  // On the way up the menu comes back (header.ts) and needs its place.
  glide(by < 0 ? shift(header?.offsetHeight ?? 0) : by);
}

export function glide(by: number): void {
  halt?.();
  if (Math.abs(by) < 2) return;
  const go = (top: number) => scrollTo({ top, behavior: "instant" });
  const from = scrollY;
  if (reducedMotion()) return go(from + by);
  const long = clamp(0.5 + Math.abs(by) / 900, 0.6, 1.1); // seconds
  const still = animate((t) => {
    const k = clamp(t / long);
    go(lerp(from, from + by, easeInOut(k)));
    if (k === 1) halt?.();
    return k < 1;
  });
  halt = () => {
    halt = null;
    still();
    for (const name of OWN) removeEventListener(name, stop);
  };
  const stop = () => halt?.();
  for (const name of OWN) addEventListener(name, stop, { passive: true });
}
