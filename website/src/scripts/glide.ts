/**
 * Leads the page to what matters next, smoothly. The visitor is always stronger: a touch, the wheel
 * or a key stops it at once.
 */
import { animate, clamp, easeInOut, lerp, reducedMotion } from "./motion";

const OWN = ["touchstart", "wheel", "keydown", "pointerdown"] as const;

let halt: (() => void) | null = null;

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
