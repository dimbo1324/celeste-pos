/**
 * The house with the number 404 (components/lost/House.astro): the snakes crawl round and round, and the
 * gopher in the nought keeps an eye on them. When one comes through its window it ducks, waits, looks
 * out to see whether the air is clear, and comes up again. It also looks at a pointer, and a tap
 * startles it.
 */
import { SNAKES } from "../data/snakes";
import { follow } from "../lib/face";
import type { Spot } from "../lib/room";
import { guide, snake, trail } from "../lib/snake";
import { clamp, reducedMotion } from "./motion";

const SPEED = 118; // units of the picture a second
const PAUSE = 260; // units between the end of a snake and its next round
const DOWN = 268; // how far the gopher ducks
const EYES: Spot = { x: 480, y: 298 };
const LONG = 1.3; // seconds it only peeps, once the danger is over
const POINTER = 2.6; // seconds it looks at a pointer that has stopped

/** The nought, with some air around it. */
const near = ({ x, y }: Spot) => ((x - 480) / 142) ** 2 + ((y - 302) / 222) ** 2 < 1;

export function initLost(svg: HTMLElement | SVGSVGElement): void {
  const find = (sel: string) => svg.querySelector<SVGGraphicsElement>(sel);
  const gopher = find("[data-lost-gopher]");
  const pupils = find("[data-lost-pupils]");
  const paws = find("[data-lost-paws]");
  if (!gopher || !pupils || !paws || reducedMotion()) return;

  const all = SNAKES.map((one, i) => {
    const way = guide(one.way);
    // The part of its way through the nought.
    let [from, to] = [Infinity, -Infinity];
    for (let d = 0; d < way.length; d += 12)
      if (near(way.at(d))) [from, to] = [Math.min(from, d), d];
    return {
      ...one,
      way,
      from,
      to,
      head: one.start,
      round: way.length + one.shape.length + PAUSE,
      parts: ["body", "back", "head"].map((part) => find(`[data-lost-${part}="${i}"]`)),
    };
  });

  let time = 0;
  let last = 0;
  let frame = 0;
  let clear = -LONG;
  let startled = 0;
  let hand: (Spot & { at: number }) | null = null;
  const up = { at: 1, v: 0 };
  const look = { x: 0, y: 0 };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    let danger = time < startled;
    let closest: Spot | null = null;
    let far = 900;
    for (const one of all) {
      one.head = (one.head + SPEED * dt) % one.round;
      const at = snake(one.way, one.head, trail(one.head, one.shape), one.shape);
      const [body, back, head] = one.parts;
      body?.setAttribute("d", at.body);
      back?.setAttribute("d", at.back);
      const nod = Math.sin(time * 1.7 + one.start) * 5;
      head?.setAttribute(
        "transform",
        `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${(at.angle + nod).toFixed(1)})`,
      );
      // It hides a moment before the head is there, and until the tail is gone.
      if (one.head > one.from - 90 && one.head - one.shape.length < one.to) danger = true;
      const away = Math.hypot(at.x - EYES.x, at.y - EYES.y);
      if (away < far) [far, closest] = [away, at];
    }
    if (danger) clear = time;
    const goal = danger ? 0 : time - clear < LONG ? 0.44 : 1;
    follow(up, goal, danger ? [2.4, 0.95] : [1.25, 0.72], dt);
    const down = (1 - clamp(up.at, 0, 1.06)) * DOWN;
    gopher.setAttribute("transform", `translate(0 ${down.toFixed(1)})`);
    // The paws hold on to the edge a little longer than the head stays up.
    const held = clamp(up.at * 4 - 0.5);
    paws.setAttribute("transform", `translate(0 ${((1 - held) * 34).toFixed(1)})`);
    paws.style.opacity = held.toFixed(2);

    const seen = hand && time - hand.at < POINTER ? hand : closest;
    const [dx, dy] = seen ? [seen.x - EYES.x, seen.y - EYES.y - down] : [0, 0];
    const k = 25 / Math.max(120, Math.hypot(dx, dy));
    look.x += (dx * k - look.x) * Math.min(1, dt * 9);
    look.y += (dy * k - look.y) * Math.min(1, dt * 9);
    pupils.setAttribute("transform", `translate(${look.x.toFixed(1)} ${look.y.toFixed(1)})`);
    frame = requestAnimationFrame(tick);
  };

  /** A place of the page in the picture. */
  const place = (e: PointerEvent): Spot => {
    const r = svg.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 960, y: ((e.clientY - r.top) / r.height) * 600 };
  };
  addEventListener("pointermove", (e) => (hand = { ...place(e), at: time }), { passive: true });
  svg.addEventListener("pointerdown", (e) => {
    if (near(place(e as PointerEvent))) startled = time + 0.9;
  });

  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
  }).observe(svg);
}
