/**
 * When a pointer that has gone from the page really wants to leave. The browser says the same thing
 * ("the pointer is gone") when it crosses the edge of the window and when it comes onto one of the
 * browser's own lists: saved names and addresses, spelling, the menu of the right button. Only the
 * place where it was lost tells the two apart.
 */
import type { Box, Spot } from "./room";

/** px from an edge that still count as the edge: a fast pointer is seen a little before it. */
const RIM = 14;

/** True when a pointer lost at `at` went out through an edge of `box`, not into the middle of it. */
export function throughEdge(at: Spot, box: Box, rim = RIM): boolean {
  return at.x <= box.l + rim || at.y <= box.t + rim || at.x >= box.r - rim || at.y >= box.b - rim;
}
