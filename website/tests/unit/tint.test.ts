import { describe, expect, it } from "vitest";
import { ends, tint } from "../../src/lib/tint";

describe("the colour of the browser's bar", () => {
  it("is the background of the part, or the two ends of its gradient", () => {
    expect(ends("none", "rgb(255, 255, 255)")).toEqual([
      [255, 255, 255],
      [255, 255, 255],
    ]);
    const sky = "linear-gradient(rgb(0, 0, 0) 0%, rgb(9, 9, 9) 52%, rgb(120, 240, 12) 100%)";
    expect(ends(sky, "rgba(0, 0, 0, 0)")).toEqual([
      [0, 0, 0],
      [120, 240, 12],
    ]);
  });

  it("is unknown for a part that lets the page through", () => {
    expect(ends("none", "rgba(0, 0, 0, 0)")).toBeNull();
    expect(ends("none", "color(srgb 0.04 0.06 0.2 / 0.6)")).toBeNull();
    expect(ends("none", "rgb(none 0 0)")).toBeNull();
  });

  it("goes from one end to the other in steps", () => {
    const pair = [
      [0, 0, 0],
      [120, 240, 12],
    ] as const;
    expect(tint(pair, -1)).toBe("#000000");
    expect(tint(pair, 2)).toBe("#78f00c");
    expect(tint(pair, 0.5)).toBe("#3c7806");
    expect(tint(pair, 0.51)).toBe(tint(pair, 0.5));
  });
});
