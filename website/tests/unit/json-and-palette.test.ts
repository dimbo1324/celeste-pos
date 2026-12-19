import { describe, expect, it } from "vitest";
import { parseJson, parsePoint } from "../../src/lib/json";
import { CORAL, LINE_IDLE, SUN } from "../../src/lib/palette";

describe("JSON from outside", () => {
  it("parses good JSON and falls back on anything else", () => {
    expect(parseJson('{"a":1}', {})).toEqual({ a: 1 });
    expect(parseJson("{oops", { a: 0 })).toEqual({ a: 0 });
    expect(parseJson(undefined, 7)).toBe(7);
    expect(parseJson("", 7)).toBe(7);
  });

  it("accepts only a point of finite numbers", () => {
    expect(parsePoint('{"x":10,"y":20}')).toEqual({ x: 10, y: 20 });
    expect(parsePoint('{"x":"10","y":20}')).toBeNull();
    expect(parsePoint("[1,2]")).toBeNull();
    expect(parsePoint("null")).toBeNull();
    expect(parsePoint("42")).toBeNull();
    expect(parsePoint("nope")).toBeNull();
    expect(parsePoint('{"x":1e999,"y":0}')).toBeNull();
  });
});

describe("the palette", () => {
  it("matches the CSS variables of the site", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/styles/global.css", "utf8").toLowerCase();
    expect(css).toContain(`--sun: ${SUN.toLowerCase()}`);
    expect(css).toContain(`--coral: ${CORAL.toLowerCase()}`);
    expect(LINE_IDLE).toMatch(/^#[0-9A-F]{6}$/);
  });
});
