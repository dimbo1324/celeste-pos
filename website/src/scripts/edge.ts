/**
 * The place in a side panel, drawn on its own edge (see Sheet.astro): a yellow line starts in the
 * rounded corner at the top and runs down the left side as the panel is read; at the end the whole
 * side is yellow. It stands in for the scrollbar.
 */
import { clamp, lerp } from "./motion";

const WIDTH = 5; // px, the same as in the styles

export function initEdge(panel: HTMLElement): void {
  const scroller = panel.querySelector<HTMLElement>("[data-edge-scroll]");
  const svg = panel.querySelector<SVGSVGElement>("[data-edge]");
  const [track, fill] = [...(svg?.querySelectorAll("path") ?? [])];
  if (!scroller || !svg || !track || !fill) return;
  let length = 1;
  let corner = 1;

  const draw = () => {
    const room = scroller.scrollHeight - scroller.clientHeight;
    // Nothing to scroll: all of it is on the screen, so all of the side is yellow.
    const at = room > 1 ? clamp(scroller.scrollTop / room) : 1;
    const drawn = lerp(corner, length, at);
    fill.style.strokeDasharray = `${drawn.toFixed(1)} ${(length + 20).toFixed(1)}`;
  };

  const measure = () => {
    const w = panel.clientWidth;
    const h = panel.clientHeight;
    if (!w || !h) return;
    const inset = WIDTH / 2;
    const r = Math.max(0, parseFloat(getComputedStyle(panel).borderTopLeftRadius) - inset);
    const d = r
      ? `M${inset + r} ${inset} A${r} ${r} 0 0 0 ${inset} ${inset + r} V${h - inset - r} A${r} ${r} 0 0 0 ${inset + r} ${h - inset}`
      : `M${inset} ${inset} V${h - inset}`;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    track.setAttribute("d", d);
    fill.setAttribute("d", d);
    length = fill.getTotalLength();
    corner = r ? (r * Math.PI) / 2 : Math.min(48, length * 0.08);
    draw();
  };

  scroller.addEventListener("scroll", draw, { passive: true });
  const watch = new ResizeObserver(measure);
  watch.observe(panel);
  for (const child of scroller.children) watch.observe(child);
}
