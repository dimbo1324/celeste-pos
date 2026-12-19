import { describe, expect, it } from "vitest";
import { shiftFor } from "../../src/lib/in-view";

const free = { top: 100, bottom: 600 };

describe("how far the page moves for something to be seen", () => {
  it("stays where it is when all of it is in sight", () => {
    expect(shiftFor({ top: 100, bottom: 600 }, free, "top")).toBe(0);
    expect(shiftFor({ top: 250, bottom: 400 }, free, "bottom")).toBe(0);
  });

  it("goes down just enough for what is below", () => {
    expect(shiftFor({ top: 400, bottom: 680 }, free, "top")).toBe(80);
  });

  it("goes up just enough for what is above", () => {
    expect(shiftFor({ top: -50, bottom: 300 }, free, "bottom")).toBe(-150);
  });

  it("keeps the end that matters when the window is too small for the whole", () => {
    const tall = { top: 50, bottom: 700 };
    expect(shiftFor(tall, free, "top")).toBe(-50);
    expect(shiftFor(tall, free, "bottom")).toBe(100);
  });
});
