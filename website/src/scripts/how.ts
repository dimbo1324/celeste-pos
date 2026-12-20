/**
 * How it works. The route draws itself from the counter to the bank, stopping at every station;
 * the coin rides on its tip and pops up over the bank. On narrow screens the route goes down the page
 * and the scroll leads the coin: it rolls from stop to stop, each lights up as it comes, and scrolling
 * back brings it back. The switch turns Celeste POS off and on: off, the smile goes flat.
 */
import { animate, back, clamp, reducedMotion, smooth, span } from "./motion";

/** The switch shows itself once in view: off after this long, then on again. */
const SHOW_OFF = 1100; // ms
const SHOW_ON = 2300; // ms

const W = 1440;
const H = 260;
/** Where on the screen the coin of the narrow route is, as a share of its height. */
const EYE = 0.66;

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

  /** The way is drawn, and the coin is over the bank. */
  const finish = () => place(1, 1);
  if (reducedMotion()) {
    finish();
    addEventListener("resize", finish);
    return;
  }
  rollDown(route, coin, stops, wide);
  let halt: (() => void) | null = null;
  // A tablet is turned round, and the other layout is there: the drawn way is finished by then.
  wide.addEventListener("change", () => {
    halt?.();
    halt = null;
    if (wide.matches) finish();
  });
  addEventListener("resize", () => {
    if (wide.matches && !halt) finish();
  });
  if (!wide.matches) return;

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
  place(0, 0);
  halt = animate((t) => {
    const up = t > 4.3 ? back(clamp(span(t, 4.3, 4.75))) : 0;
    place(track(t), up);
    if (t < 5) return true;
    halt = null;
    return false;
  });
}

/** The narrow route: the coin goes down the line with the page, a little behind the finger. */
function rollDown(
  route: HTMLElement,
  coin: HTMLElement,
  stops: readonly HTMLElement[],
  wide: MediaQueryList,
): void {
  const line = route.querySelector<SVGSVGElement>("[data-route-down]");
  if (!line) return;
  const rtl = document.documentElement.dir === "rtl";
  let y = -1; // px down the line
  let frame = 0;
  let near = false;
  const tick = () => {
    frame = 0;
    if (wide.matches) return;
    const box = line.getBoundingClientRect();
    const marks = stops.map((s) => s.querySelector(".dot")?.getBoundingClientRect());
    const last = marks.at(-1);
    // The way ends in the bank, not under it.
    const end = last ? last.top + last.height / 2 - box.top : box.height;
    const goal = clamp(innerHeight * EYE - box.top, 0, end);
    y = y < 0 ? goal : y + (goal - y) * 0.16;
    if (Math.abs(goal - y) < 0.4) y = goal;
    const k = y / Math.max(1, box.height);
    line.style.clipPath = `inset(-12px -12px ${((1 - k) * 100).toFixed(2)}% -12px)`;
    const r = coin.offsetWidth / 2 || 18;
    coin.style.transform = `translateY(${y.toFixed(1)}px) rotate(${((rtl ? -1 : 1) * (y / r)).toFixed(3)}rad)`;
    // A stop lights up when the coin has gone in, not when it touches the rim.
    marks.forEach((dot, i) => {
      if (dot) stops[i]?.classList.toggle("on", box.top + y >= dot.top + dot.height * 0.4);
    });
    if (y !== goal) schedule();
  };
  const schedule = () => {
    if (near) frame ||= requestAnimationFrame(tick);
  };
  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      // Gone past in one swipe: the coin is where it belongs, though nobody saw it roll.
      if (!near) y = -1;
      frame ||= requestAnimationFrame(tick);
    },
    { rootMargin: "20% 0px" },
  ).observe(route);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  // Back from the wide layout: the coin is at once where the page is.
  wide.addEventListener("change", () => {
    y = -1;
    coin.style.opacity = "";
    frame ||= requestAnimationFrame(tick);
  });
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
