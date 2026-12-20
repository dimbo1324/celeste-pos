import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Code, qr, qrPath } from "../../src/lib/qr";

const flat = (code: Code) => code.map((row) => row.map((c) => (c ? "#" : ".")).join("")).join("\n");

/** The code of the Telegram channel in src/assets/brand: made by another program, and scanned. */
function ofTheChannel(): string {
  const svg = readFileSync("src/assets/brand/qr-telegram-channel.svg", "utf8");
  const rows = Array.from({ length: 25 }, () => new Array<boolean>(25).fill(false));
  for (const [, c, r] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
    const row = rows[Number(r)];
    if (row) row[Number(c)] = true;
  }
  return flat(rows);
}

describe("a QR code", () => {
  it("is the same, module for module, as another program makes it", () => {
    const masks = Array.from({ length: 8 }, (_, i) => flat(qr("https://t.me/celeste_pos", i)));
    expect(masks).toContain(ofTheChannel());
    expect(masks).toContain(flat(qr("https://t.me/celeste_pos")));
  });

  it("grows with the address", () => {
    const sizes = [14, 26, 42, 62, 84, 106].map((n) => qr("a".repeat(n)).length);
    expect(sizes).toEqual([21, 25, 29, 33, 37, 41]);
    expect(() => qr("a".repeat(107))).toThrow(/107 bytes/);
  });

  it("is another one for every address", () => {
    const all = Array.from({ length: 40 }, (_, i) =>
      flat(qr(`https://celeste-pos.pages.dev/${i}/pay/`, 0)),
    );
    expect(new Set(all).size).toBe(40);
  });

  it("has its three corners and the dotted lines between them", () => {
    const code = qr("https://celeste-pos.pages.dev/ru/pay/");
    expect(code).toHaveLength(29);
    for (const [r, c] of [
      [0, 0],
      [0, 22],
      [22, 0],
    ] as const) {
      expect(code[r]?.slice(c, c + 7)).toEqual(new Array(7).fill(true));
      expect(code[r + 1]?.[c + 1]).toBe(false);
      expect(code[r + 3]?.[c + 3]).toBe(true);
    }
    expect(code[6]?.slice(8, 13)).toEqual([true, false, true, false, true]);
  });

  it("is drawn as one path, a square for every dark module", () => {
    const code = qr("a");
    const dark = code.flat().filter(Boolean).length;
    expect(qrPath(code).match(/M/g)).toHaveLength(dark);
    expect(qrPath(code)).toMatch(/^M0 0h1v1h-1z/);
  });
});
