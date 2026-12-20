/**
 * A phone answers the hand with a touch of its own: one soft tap for "yes", two short ones for "no", a
 * tick for a key or a gate. Android only: an iPhone gives a page no such thing, and nothing is said
 * about it. "Less motion" means less of this too.
 */
import { reducedMotion, touchScreen } from "./motion";

const FEEL = { yes: [24], no: [16, 70, 16], tick: [10] } as const;

export function buzz(kind: keyof typeof FEEL): void {
  if (!touchScreen() || reducedMotion()) return;
  // Until the page has been touched the browser refuses, and complains about it in the console.
  if (!navigator.userActivation?.hasBeenActive) return;
  navigator.vibrate?.([...FEEL[kind]]);
}
