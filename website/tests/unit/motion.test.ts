import { afterEach, describe, expect, it, vi } from "vitest";
import {
  animate,
  back,
  clamp,
  easeInOut,
  easeOut,
  lerp,
  mix,
  reducedMotion,
  smooth,
  smoothSpan,
  span,
  spring,
  touchScreen,
} from "../../src/scripts/motion";

describe("motion helpers", () => {
  it("clamps to 0..1 by default and to any range", () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(0.4)).toBe(0.4);
    expect(clamp(3)).toBe(1);
    expect(clamp(5, 2, 4)).toBe(4);
  });

  it("interpolates and measures progress", () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(span(5, 0, 10)).toBe(0.5);
    expect(span(-5, 0, 10)).toBe(0);
    expect(span(50, 0, 10)).toBe(1);
  });

  it("eases from 0 to 1", () => {
    for (const f of [easeInOut, easeOut, smooth, back]) {
      expect(f(0)).toBeCloseTo(0);
      expect(f(1)).toBeCloseTo(1);
    }
    expect(easeInOut(0.25)).toBeCloseTo(0.0625);
    expect(easeInOut(0.75)).toBeCloseTo(0.9375);
    expect(smoothSpan(0, 10, 5)).toBeCloseTo(0.5);
  });

  it("springs past 1 and settles", () => {
    expect(spring(0)).toBe(0);
    expect(spring(-1)).toBe(0);
    expect(spring(0.3)).toBeGreaterThan(1);
    expect(spring(10)).toBeCloseTo(1, 5);
  });

  it("mixes colours", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mix("#ff0000", "#0000ff", 0)).toBe("#ff0000");
    expect(mix("#ff0000", "#0000ff", 1)).toBe("#0000ff");
  });
});

describe("browser-facing helpers", () => {
  afterEach(() => vi.unstubAllGlobals());

  const stubPage = (calm: boolean, reduce: boolean) => {
    vi.stubGlobal("document", {
      documentElement: { classList: { contains: (c: string) => calm && c === "calm" } },
    });
    vi.stubGlobal("matchMedia", () => ({ matches: reduce }));
  };

  it("asks for less motion when the system or the visitor does", () => {
    stubPage(false, false);
    expect(reducedMotion()).toBe(false);
    stubPage(true, false);
    expect(reducedMotion()).toBe(true);
    stubPage(false, true);
    expect(reducedMotion()).toBe(true);
  });

  it("knows a screen without hover", () => {
    stubPage(false, true);
    expect(touchScreen()).toBe(true);
    stubPage(false, false);
    expect(touchScreen()).toBe(false);
  });

  it("runs frames until one says stop, and can be cancelled", () => {
    const queue: ((now: number) => void)[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: (now: number) => void) => queue.push(cb));
    const cancel = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancel);
    const seen: number[] = [];
    const stop = animate((t) => {
      seen.push(t);
      return seen.length < 3;
    });
    for (let now = 1000; queue.length; now += 500) queue.shift()?.(now);
    expect(seen).toEqual([0, 0.5, 1]);
    stop();
    expect(cancel).toHaveBeenCalled();
  });
});
