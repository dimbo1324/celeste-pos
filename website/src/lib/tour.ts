/**
 * The way of the coin on a phone, where one gate fills the screen (src/scripts/security.ts): it rolls
 * up to a gate, waits while the gate checks, and rolls on to the next, until one stops it. A real
 * customer passes them all and rolls on to the bank.
 */
import { clamp } from "../scripts/motion";

/** Seconds from one gate to the next, seconds a gate thinks, seconds from the last one to the bank. */
export const ROLL = 0.54;
export const CHECK = 0.36;
export const HOME = 0.8;

export interface Moment {
  /** The gate it rolls to or stands at, from 0; on the way to the bank, the number of gates. */
  gate: number;
  /** 0..1 of the way there. */
  rolled: number;
  /** 0..1 of the check of that gate. */
  checked: number;
  /** How many gates have let it through. */
  passed: number;
  /** It has got as far as it gets: stopped, or at the bank. */
  arrived: boolean;
}

/** Seconds until it has got as far as it gets. `stop` is the gate that stops it, -1 for none. */
export const tourLength = (stop: number, gates = 4): number =>
  stop < 0 ? gates * (ROLL + CHECK) + HOME : (stop + 1) * (ROLL + CHECK);

/** Where it is `t` seconds after it left the terminal. */
export function tour(t: number, stop: number, gates = 4): Moment {
  const leg = ROLL + CHECK;
  const all = gates * leg;
  if (stop < 0 && t >= all) {
    const rolled = clamp((t - all) / HOME);
    return { gate: gates, rolled, checked: 0, passed: gates, arrived: rolled === 1 };
  }
  const last = stop < 0 ? gates - 1 : stop;
  const gate = clamp(Math.floor(t / leg), 0, last);
  const local = t - gate * leg;
  const checked = clamp((local - ROLL) / CHECK);
  return {
    gate,
    rolled: clamp(local / ROLL),
    checked,
    passed: gate,
    arrived: gate === stop && checked === 1,
  };
}
