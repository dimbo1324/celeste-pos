/**
 * A QR code for a short address, drawn by the page itself: the address is known only where the site is
 * open, and a package would be many times longer than this. ISO/IEC 18004: bytes, error correction
 * level M, versions 1 to 6, up to 106 bytes.
 */

/** For each version: bytes of data in a block, blocks, bytes of correction in a block. */
const VERSIONS = [
  [16, 1, 10],
  [28, 1, 16],
  [44, 1, 26],
  [32, 2, 18],
  [43, 2, 24],
  [27, 4, 16],
] as const;

/** Rows of modules, true for a dark one. */
export type Code = readonly (readonly boolean[])[];

const get = (list: ArrayLike<number>, i: number) => list[i] as number;

// Arithmetic of the correction: the field of 256 elements.
const EXP = new Uint8Array(510);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}

function correction(data: readonly number[], degree: number): number[] {
  let key = [1];
  for (let i = 0; i < degree; i++) {
    const next = [...key, 0];
    key.forEach((k, j) => (next[j + 1] = get(next, j + 1) ^ get(EXP, get(LOG, k) + i)));
    key = next;
  }
  const rest = [...data, ...new Array<number>(degree).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = get(rest, i);
    if (lead)
      key.forEach((k, j) => {
        rest[i + j] = get(rest, i + j) ^ get(EXP, get(LOG, k) + get(LOG, lead));
      });
  }
  return rest.slice(data.length);
}

/** The text as the bytes of the code: data of all blocks in turn, then their correction in turn. */
function bytesOf(text: readonly number[], [size, blocks, degree]: (typeof VERSIONS)[number]) {
  const nibbles = [4, text.length >> 4, text.length & 15];
  for (const byte of text) nibbles.push(byte >> 4, byte & 15);
  nibbles.push(0);
  const data: number[] = [];
  for (let i = 0; i < nibbles.length; i += 2)
    data.push((get(nibbles, i) << 4) | get(nibbles, i + 1));
  for (let i = 0; data.length < size * blocks; i++) data.push(i % 2 ? 0x11 : 0xec);
  const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size));
  const inTurn = (all: number[][], length: number) =>
    Array.from({ length }, (_, i) => all.map((part) => get(part, i))).flat();
  return [
    ...inTurn(parts, size),
    ...inTurn(
      parts.map((part) => correction(part, degree)),
      degree,
    ),
  ];
}

const MASKS: readonly ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** How hard a code is to read: long runs, squares, false corners, too much of one colour. */
function penalty(code: Code): number {
  const size = code.length;
  const turned = code.map((_, c) => code.map((row) => row[c] as boolean));
  let sum = 0;
  for (const row of [...code, ...turned].map((r) => r.map(Number).join(""))) {
    for (const run of row.match(/0{5,}|1{5,}/g) ?? []) sum += run.length - 2;
    sum += 40 * (row.match(/(?=00001011101|10111010000)/g) ?? []).length;
  }
  let dark = 0;
  code.forEach((row, r) =>
    row.forEach((cell, c) => {
      dark += Number(cell);
      const below = code[r + 1];
      if (
        below &&
        c + 1 < size &&
        cell === row[c + 1] &&
        cell === below[c] &&
        cell === below[c + 1]
      )
        sum += 3;
    }),
  );
  return sum + 10 * Math.floor(Math.abs((dark * 100) / size ** 2 - 50) / 5);
}

/** The code with one of the eight masks, or with the one that reads best. */
export function qr(text: string, mask?: number): Code {
  const bytes = [...new TextEncoder().encode(text)];
  const at = VERSIONS.findIndex(([size, blocks]) => bytes.length + 2 <= size * blocks);
  const version = VERSIONS[at];
  if (!version) throw new Error(`Too long for a QR code here: ${bytes.length} bytes`);
  if (mask === undefined)
    return MASKS.map((_, i) => qr(text, i)).reduce((a, b) => (penalty(b) < penalty(a) ? b : a));

  const size = 21 + 4 * at;
  const code = Array.from({ length: size }, () => new Array<boolean | null>(size).fill(null));
  const put = (r: number, c: number, dark: boolean) => {
    const row = code[r];
    if (row && c >= 0 && c < size) row[c] = dark;
  };
  // The three corners with their white rims, the fourth mark, the dotted lines between the corners.
  for (let i = 8; i < size - 8; i++) {
    put(6, i, i % 2 === 0);
    put(i, 6, i % 2 === 0);
  }
  const target = (row: number, column: number, reach: number, light: readonly number[]) => {
    for (let r = -reach; r <= reach; r++)
      for (let c = -reach; c <= reach; c++)
        put(row + r, column + c, !light.includes(Math.max(Math.abs(r), Math.abs(c))));
  };
  for (const [r, c] of [
    [3, 3],
    [3, size - 4],
    [size - 4, 3],
  ] as const)
    target(r, c, 4, [2, 4]);
  if (at > 0) target(size - 7, size - 7, 2, [1]);

  // Which mask it is and the level, twice, with a correction of their own.
  let check = mask;
  for (let i = 0; i < 10; i++) check = (check << 1) ^ ((check >> 9) * 0x537);
  const format = ((mask << 10) | check) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const dark = ((format >> i) & 1) === 1;
    if (i < 8) put(8, size - 1 - i, dark);
    else put(size - 15 + i, 8, dark);
    if (i < 6) put(i, 8, dark);
    else if (i < 8) put(i + 1, 8, dark);
    else put(8, i === 8 ? 7 : 14 - i, dark);
  }
  put(size - 8, 8, true);

  // The bytes go up and down in pairs of columns from the right, past everything that is there.
  const all = bytesOf(bytes, version);
  const hides = MASKS[mask] as (typeof MASKS)[number];
  let bit = 0;
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (const c of [right, right - 1]) {
        if (code[r]?.[c] !== null) continue;
        const on = (((all[bit >> 3] ?? 0) >> (7 - (bit & 7))) & 1) === 1;
        put(r, c, on !== hides(r, c));
        bit++;
      }
    }
  }
  return code.map((row) => row.map(Boolean));
}

/** The dark modules as one SVG path, a module is 1 × 1. */
export const qrPath = (code: Code): string =>
  code
    .flatMap((row, r) => row.map((dark, c) => (dark ? `M${c} ${r}h1v1h-1z` : "")))
    .filter(Boolean)
    .join("");
