import { describe, expect, it } from "vitest";
import { throughEdge } from "../../src/lib/leaving";

const page = { l: 0, t: 0, r: 1440, b: 900 };

describe("a pointer that is gone", () => {
  it("has left when it was lost at an edge or beyond it", () => {
    for (const at of [
      { x: -30, y: 400 },
      { x: 2, y: 400 },
      { x: 700, y: -8 },
      { x: 1439, y: 500 },
      { x: 700, y: 896 },
    ])
      expect(throughEdge(at, page), JSON.stringify(at)).toBe(true);
  });

  it("has not left when it was lost in the middle: a list of the browser is open there", () => {
    expect(throughEdge({ x: 390, y: 418 }, page)).toBe(false);
    expect(throughEdge({ x: 40, y: 418 }, page)).toBe(false);
  });

  it("takes a wider or a narrower rim", () => {
    expect(throughEdge({ x: 40, y: 418 }, page, 50)).toBe(true);
    expect(throughEdge({ x: 2, y: 418 }, page, 1)).toBe(false);
  });
});
