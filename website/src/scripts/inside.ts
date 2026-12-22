/**
 * Inside: the lines of code by language. A flat line of four colours bends, smiles and closes into
 * the ring when the page opens; a mouse or a finger on a language puts it into the middle.
 */
import { parseJson } from "../lib/json";
import { ring, type RingShape } from "../lib/ring";
import { animate, easeInOut, lerp, reducedMotion, span } from "./motion";

export function initInside(root: HTMLElement): void {
  const arcs = [...root.querySelectorAll<SVGPathElement>("[data-arc]")];
  const rows = [...root.querySelectorAll<HTMLElement>("[data-row]")];
  const middle = root.querySelector<HTMLElement>("[data-middle]");
  const [figure, label] = [middle?.querySelector("b"), middle?.querySelector("span")];
  if (!middle || !figure || !label) return;

  const choose = (id: string | null) => {
    if (id) root.dataset.on = id;
    else delete root.dataset.on;
    for (const el of [...arcs, ...rows])
      el.classList.toggle("on", (el.dataset.arc ?? el.dataset.row) === id);
    const row = rows.find((one) => one.dataset.row === id);
    figure.textContent = row?.dataset.percent ?? middle.dataset.whole ?? "";
    label.textContent = row?.dataset.name ?? middle.dataset.wholeLabel ?? "";
  };
  for (const el of [...arcs, ...rows]) {
    const id = el.dataset.arc ?? el.dataset.row ?? null;
    el.addEventListener("pointerenter", () => choose(id));
    el.addEventListener("pointerleave", (event) => {
      // A finger leaves as soon as it is lifted: what it chose stays until it touches something else.
      if ((event as PointerEvent).pointerType === "mouse") choose(null);
    });
  }
  document.addEventListener("pointerdown", (event) => {
    if (!(event.target as Element).closest("[data-arc], [data-row]")) choose(null);
  });

  const shape = parseJson<RingShape | null>(root.dataset.shape, null);
  if (!shape || reducedMotion()) return;
  const shares = arcs.map((arc) => Number(arc.dataset.share));
  const words = [middle, root.querySelector<SVGGElement>("[data-on-ring]")];
  const draw = (t: number) => {
    const bend = easeInOut(span(t, 0.45, 2));
    // The line comes in from its middle, thin, and grows to its full weight as it closes.
    const width = lerp(16, 46, bend);
    ring(shares, bend, shape).forEach((d, i) => arcs[i]?.setAttribute("d", d));
    for (const arc of arcs) arc.style.strokeWidth = width.toFixed(1);
    for (const el of words) if (el) el.style.opacity = span(t, 1.75, 2.15).toFixed(2);
    return t < 2.2;
  };
  draw(0);
  animate(draw);
}
