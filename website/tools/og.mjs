// Social images for every page (1200 × 630, no text inside: they are the same in every language).
// Run: node tools/og.mjs   (writes public/og/*.jpg; sharp comes with Astro; Node 22.18 or newer,
// which reads the TypeScript of the site: the rope is twisted by src/lib/braid.ts)
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { braid } from "../src/lib/braid.ts";
import { mix } from "../src/scripts/motion.ts";

const OUT = new URL("../public/og/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const mark = readFileSync(
  new URL("../src/assets/brand/celeste-mark-color-on-dark.svg", import.meta.url),
  "utf8",
)
  .replace(/^<svg[^>]*>/, "")
  .replace(/<\/svg>\s*$/, "");
const markWhite = readFileSync(
  new URL("../src/assets/brand/celeste-mark-white.svg", import.meta.url),
  "utf8",
)
  .replace(/^<svg[^>]*>/, "")
  .replace(/<\/svg>\s*$/, "");
const emblem = (inner, x = 64, y = 56, s = 72) =>
  `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 1024 1024">${inner}</svg>`;
const sky = (a, b, c) =>
  `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>` +
  `<radialGradient id="glow"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".95"/><stop offset=".35" stop-color="#FFE7A3" stop-opacity=".38"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient></defs>` +
  `<rect width="1200" height="630" fill="url(#sky)"/>`;
const check = (cx, cy, r) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFC83D"/><path d="M${cx - r * 0.36} ${cy + r * 0.02} L${cx - r * 0.08} ${cy + r * 0.3} L${cx + r * 0.4} ${cy - r * 0.28}" fill="none" stroke="#12123F" stroke-width="${r * 0.14}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** The four languages twisted into one smile: the same drawing as on the page (Braid.astro). */
const CABLES = ["#E5A800", "#E0368C", "#00A0C8", "#3A5FC8"];
const R = 19;
const rope = braid(
  { width: 1330, deep: 300, radius: R, gap: 52, turns: 4.3 },
  { twist: 1, turn: 0.4 },
)
  .map((cables, layer) =>
    cables
      .map((d, i) => {
        const colour = CABLES[i];
        const body = layer ? colour : mix(colour, "#0A1A52", 0.3);
        const lines = [
          [mix(colour, "#0A1A52", 0.54), R * 2, 0, "butt", 1],
          [body, R * 1.56, -R * 0.08, "round", 1],
          [mix(colour, "#FFFFFF", 0.58), R * 0.36, -R * 0.42, "round", layer ? 0.85 : 0.3],
        ];
        return lines
          .map(
            ([stroke, width, up, cap, alpha]) =>
              `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" opacity="${alpha}" transform="translate(0 ${up})"/>`,
          )
          .join("");
      })
      .join(""),
  )
  .join("");

const IMAGES = {
  home: `${sky("#78C1FF", "#BDE2FF", "#F3FAFF")}<circle cx="600" cy="470" r="330" fill="url(#glow)"/>
    <path d="M-20 400 Q600 640 1220 400 L1220 640 L-20 640Z" fill="#fff"/>
    <path d="M-20 400 Q600 640 1220 400" fill="none" stroke="#2E8BFF" stroke-width="12" stroke-linecap="round"/>
    ${check(600, 455, 62)}${emblem(mark)}`,
  how: `${sky("#78C1FF", "#BDE2FF", "#F3FAFF")}
    <path d="M-10 330 C60 330 90 330 190 330 C330 330 330 410 470 410 C610 410 610 290 750 290 C890 290 890 360 1030 360 C1120 360 1160 360 1220 360" fill="none" stroke="#2E8BFF" stroke-width="12" stroke-linecap="round"/>
    ${[
      [190, 330],
      [470, 410],
      [750, 290],
      [1030, 360],
    ]
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="36" fill="#fff" stroke="#2E8BFF" stroke-width="6"/>`,
      )
      .join("")}
    <circle cx="1030" cy="282" r="28" fill="#FFC83D"/>${emblem(mark)}`,
  security: `${sky("#0B1038", "#141A55", "#1D2370")}
    <path d="M-10 330 L1210 330" stroke="#ffffff30" stroke-width="4"/>
    <path d="M-10 330 L322 330" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
    ${[360, 580, 800, 1020].map((g, i) => `<path d="M${g} 250 Q${g + 30} 330 ${g} 410" fill="none" stroke="${i === 0 ? "#FF6B5E" : "#7F89D6"}" stroke-width="10" stroke-linecap="round"/>`).join("")}
    <circle cx="322" cy="330" r="30" fill="#FFC83D"/>${emblem(markWhite)}`,
  inside: `${sky("#78C1FF", "#BDE2FF", "#F3FAFF")}<g transform="translate(600 370)">${rope}
    <circle cx="-104" cy="-96" r="20" fill="#12123F"/><circle cx="104" cy="-96" r="20" fill="#12123F"/></g>${emblem(mark)}`,
  pay: `${sky("#0B1038", "#1A2A72", "#1A1350")}
    <path d="M330 150 V90 H390 M810 90 H870 V150 M870 480 V540 H810 M390 540 H330 V480" fill="none" stroke="#BFE4FF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="600" cy="315" rx="168" ry="210" fill="#2B4EA84D" stroke="#9FDCFF" stroke-width="10"/>
    <circle cx="552" cy="256" r="15" fill="#FFC83D"/><circle cx="648" cy="256" r="15" fill="#FFC83D"/>
    <path d="M500 340 Q600 462 700 340" fill="none" stroke="#FFC83D" stroke-width="22" stroke-linecap="round"/>${emblem(markWhite)}`,
  contact: `<rect width="1200" height="630" fill="#E3F3FF"/>
    <path d="M140 230 Q600 520 1060 230" fill="none" stroke="#FFC83D" stroke-width="22" stroke-linecap="round"/>${emblem(mark)}`,
};

for (const [name, body] of Object.entries(IMAGES)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">${body}</svg>`;
  await sharp(Buffer.from(svg))
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(fileURLToPath(new URL(`${name}.jpg`, OUT)));
  console.log(`og/${name}.jpg`);
}
