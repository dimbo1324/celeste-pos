/** A real barcode, Code 128 (ISO/IEC 15417, set B): any scanner reads the word back. */

export interface Bar {
  readonly x: number;
  readonly width: number;
}

/**
 * Widths of bar, space, bar, space, bar, space for every sign, by its number in the standard; the
 * last one stops the code and has a bar more.
 */
export const SIGNS: readonly string[] = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 " +
  "122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 " +
  "321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 " +
  "211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 " +
  "213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 " +
  "121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 " +
  "241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 " +
  "412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 " +
  "211214 211232 2331112"
).split(" ");

const START = 104;
const STOP = 106;

/** The bars of a word and the length of the whole code, in the narrowest widths it has. */
export function barcode(word: string): { bars: Bar[]; width: number } {
  const signs = [...word].map((sign) => sign.charCodeAt(0) - 32);
  const check = signs.reduce((sum, sign, i) => sum + sign * (i + 1), START) % 103;
  const bars: Bar[] = [];
  let x = 0;
  for (const sign of [START, ...signs, check, STOP])
    [...(SIGNS[sign] ?? "")].forEach((digit, i) => {
      const width = Number(digit);
      if (i % 2 === 0) bars.push({ x, width });
      x += width;
    });
  return { bars, width: x };
}
