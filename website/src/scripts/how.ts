/**
 * How it works. The route draws itself from the counter to the bank, stopping at every station;
 * the coin rides on its tip and pops up over the bank. The switch turns Celeste POS off and on: off,
 * the smile goes flat. On narrow screens the route is a list and its line follows the scroll.
 */
import { animate, back, clamp, reducedMotion, smooth, span } from "./motion";

/** The switch shows itself once in view: off after this long, then on again. */
const SHOW_OFF = 1100; // ms
const SHOW_ON = 2300; // ms

const W = 1440;
const H = 260;

export function initHow(root: HTMLElement): void {
  initRoute(root);
  initSwitch(root);
}

function initRoute(root: HTMLElement): void {
  const route = root.querySelector<HTMLElement>("[data-route]");
  const path = route?.querySelector<SVGPathElement>("[data-route-path]");
  const coin = route?.querySelector<HTMLElement>("[data-route-coin]");
  if (!route || !path || !coin) return;
  const stops = [...route.querySelectorAll<HTMLElement>("[data-stop]")];
  const wide = matchMedia("(min-width: 72rem)");
  const total = path.getTotalLength();
  const xs = [220, 553, 887, 1220];
  // Where each stop lies along the path, as a share of its length.
  const at = xs.map((x) => {
    let a = 0;
    let b = total;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (path.getPointAtLength(m).x < x) a = m;
      else b = m;
    }
    return a / total;
  });

  const size = () => {
    const r = route.getBoundingClientRect();
    route.style.setProperty("--route-w", `${r.width}px`);
    route.style.setProperty("--route-h", `${r.height}px`);
    return r;
  };

  // Right to left the drawing is mirrored (How.astro), and so is the coin on it.
  const rtl = document.documentElement.dir === "rtl";
  const place = (p: number, up: number) => {
    const r = size();
    const pt = path.getPointAtLength(Math.min(p, at[3] ?? 1) * total);
    const along = (pt.x / W) * r.width;
    const x = rtl ? r.width - along : along;
    const y = (pt.y / H) * r.height - 84 * (r.height / H) * up;
    coin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    coin.style.opacity = p > 0.01 ? "1" : "0";
    path.style.strokeDasharray = "1 1";
    path.style.strokeDashoffset = (1 - p).toFixed(4);
    stops.forEach((s, i) => s.classList.toggle("on", p >= (at[i] ?? 1) - 0.004));
  };

  if (!wide.matches || reducedMotion()) {
    place(1, 1);
    addEventListener("resize", () => place(1, 1));
    return;
  }

  // The mockup's timing: draw to a stop, wait, draw to the next one.
  const keys: [number, number][] = [
    [0.7, 0],
    [1.35, at[0] ?? 0],
    [1.6, at[0] ?? 0],
    [2.25, at[1] ?? 0],
    [2.5, at[1] ?? 0],
    [3.2, at[2] ?? 0],
    [3.6, at[2] ?? 0],
    [4.25, at[3] ?? 0],
    [5, 1],
  ];
  const track = (t: number) => {
    const first = keys[0] as [number, number];
    if (t <= first[0]) return first[1];
    for (let i = 1; i < keys.length; i++) {
      const [b, v] = keys[i] as [number, number];
      const [a, u] = keys[i - 1] as [number, number];
      if (t <= b) return u + (v - u) * smooth(span(t, a, b));
    }
    return 1;
  };
  let done = false;
  place(0, 0);
  animate((t) => {
    const up = t > 4.3 ? back(clamp(span(t, 4.3, 4.75))) : 0;
    place(track(t), up);
    if (t < 5) return true;
    done = true;
    return false;
  });
  addEventListener("resize", () => done && place(1, 1));
}

function initSwitch(root: HTMLElement): void {
  const sw = root.querySelector<HTMLButtonElement>("[data-switch]");
  if (!sw) return;
  let touched = false;
  const set = (on: boolean) => sw.setAttribute("aria-pressed", on ? "true" : "false");
  sw.addEventListener("click", () => {
    touched = true;
    set(sw.getAttribute("aria-pressed") !== "true");
  });
  if (reducedMotion()) return;
  // Once in view, show it by itself: off, then on again.
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      setTimeout(() => !touched && set(false), SHOW_OFF);
      setTimeout(() => !touched && set(true), SHOW_ON);
    },
    { threshold: 0.6 },
  );
  io.observe(sw);
}
