/**
 * The lens of the liquid glass. Chromium can run an SVG displacement on what lies behind an
 * element, so for every [data-glass] a map the size of the element is drawn: flat in the middle,
 * bending towards the edge like a drop. A number in the attribute makes that edge narrower. Other browsers, phones and low-power choices keep the plain
 * blurred glass from global.css.
 */
import { clamp } from "./motion";

const NS = "http://www.w3.org/2000/svg";
const BEZEL = 20; // width of the bending edge, px
const POWER = 46; // how far the edge pulls the picture, px

const chromium = () =>
  "userAgentData" in navigator && CSS.supports("backdrop-filter", "url(#lens) blur(1px)");

/** Red pushes left or right, green up or down; 128 is "stay". */
function lensMap(w: number, h: number, radius: number, bezel: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(w, h);
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Distance to the edge of a rounded rectangle, and the direction to it.
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = r - (corner + Math.min(Math.max(qx, qy), 0));
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        nx = (qx / corner) * Math.sign(px);
        ny = (qy / corner) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const bend = (1 - clamp(inside / bezel)) ** 2;
      const i = (y * w + x) * 4;
      image.data[i] = 128 - nx * bend * 127;
      image.data[i + 1] = 128 - ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

const node = (name: string, attributes: Record<string, string | number>) => {
  const el = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  return el;
};

export function initGlass(): void {
  if (!chromium()) return;
  if (!matchMedia("(min-width: 64rem) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-transparency: reduce)").matches) return;

  const defs = node("svg", { width: 0, height: 0, "aria-hidden": "true" });
  defs.style.position = "absolute";
  document.body.append(defs);

  document.querySelectorAll<HTMLElement>("[data-glass]").forEach((el, n) => {
    const id = `lens-${n}`;
    const bezel = Number(el.dataset.glass) || BEZEL;
    const filter = node("filter", {
      id,
      filterUnits: "userSpaceOnUse",
      "color-interpolation-filters": "sRGB",
      x: 0,
      y: 0,
    });
    const map = node("feImage", { x: 0, y: 0, result: "map", preserveAspectRatio: "none" });
    filter.append(
      map,
      node("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "map",
        scale: (POWER * bezel) / BEZEL,
        xChannelSelector: "R",
        yChannelSelector: "G",
      }),
    );
    defs.append(filter);

    let size = "";
    new ResizeObserver(() => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w || !h || size === `${w}x${h}`) return;
      size = `${w}x${h}`;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      for (const target of [filter, map]) {
        target.setAttribute("width", String(w));
        target.setAttribute("height", String(h));
      }
      map.setAttribute("href", lensMap(w, h, radius, bezel));
      el.style.setProperty("--lens", `url(#${id})`);
      el.classList.add("lens");
    }).observe(el);
  });
}
