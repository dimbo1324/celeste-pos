/**
 * The two snakes of the 404 page and their ways around its digits, in a picture of 960 by 600 (see
 * src/lib/snake.ts, src/components/lost/House.astro). Both ways begin and end outside the page.
 */
import type { Point, Shape } from "../lib/snake";

interface Crawler {
  colour: string;
  shape: Shape;
  way: readonly Point[];
  /** Where it lies over the tubes of the digits, as x, y, width, height; elsewhere it is under them. */
  over: readonly (readonly [number, number, number, number])[];
  /** How far its head is on the way in the picture that does not move. */
  start: number;
}

export const SNAKES: readonly Crawler[] = [
  // From the left along the ground, up between the four and the nought, over the top and down again.
  {
    colour: "#58b2ff",
    shape: { length: 690, width: 38, wave: 11 },
    way: [
      [-1500, 470],
      [-900, 452],
      [-420, 472],
      [-120, 446],
      [70, 452],
      [236, 440],
      [322, 384],
      [328, 250],
      [366, 118],
      [480, 68],
      [594, 118],
      [630, 240],
      [634, 372],
      [716, 446],
      [836, 440],
      [980, 460],
      [1300, 444],
      [1800, 474],
      [2460, 452],
    ],
    over: [[176, 396, 120, 104]],
    start: 2090,
  },
  // From the right at the height of a window, and straight through the nought.
  {
    colour: "#ffd23f",
    shape: { length: 640, width: 38, wave: 12 },
    way: [
      [2460, 300],
      [1800, 262],
      [1360, 316],
      [1060, 236],
      [836, 232],
      [724, 196],
      [664, 288],
      [604, 344],
      [536, 408],
      [468, 432],
      [402, 398],
      [350, 322],
      [306, 252],
      [236, 210],
      [120, 150],
      [-60, 236],
      [-420, 214],
      [-900, 286],
      [-1500, 240],
    ],
    over: [
      [776, 180, 120, 104],
      [562, 262, 92, 164],
      [110, 110, 90, 130],
    ],
    start: 1500,
  },
];
