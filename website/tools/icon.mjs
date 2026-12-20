// The icon a phone may cut to its own shape, a circle or a squircle: the emblem on a night without
// corners of its own, inside the middle 80 % that no phone cuts (https://www.w3.org/TR/appmanifest/).
// The other icons come from brand/emblem. Run: node tools/icon.mjs   (sharp comes with Astro)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const SIZE = 512;
const MARK = Math.round(SIZE * 0.58);
const night =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><defs>` +
  `<linearGradient id="n" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#141C5C"/><stop offset="1" stop-color="#05071F"/></linearGradient>` +
  `</defs><rect width="${SIZE}" height="${SIZE}" fill="url(#n)"/></svg>`;
const mark = await sharp(readFileSync(at("../src/assets/brand/celeste-mark-color-on-dark.svg")), {
  density: 144,
})
  .resize(MARK)
  .png()
  .toBuffer();
await sharp(Buffer.from(night))
  .composite([{ input: mark, gravity: "centre" }])
  .png({ compressionLevel: 9 })
  .toFile(at("../public/brand/icon-maskable-512.png"));
console.log("brand/icon-maskable-512.png");
