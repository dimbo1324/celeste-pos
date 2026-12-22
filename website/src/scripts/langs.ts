/**
 * The film of the languages (see Languages.astro and langs/Shot.astro). The scroll is the camera: it
 * flies in over the first lines of Go, then swings sideways from one editor to the next, with a
 * little weight of its own; a scroll that stops half way is carried on to the next shot, and a
 * sideways swipe goes there as well. A shot plays once when the camera comes to it: the lamp in its
 * corner is lit, the code types itself, and then the scene does what the language is about.
 */
import { slideAt, settle, stopOf } from "../lib/slides";
import { clamp, easeInOut, lerp, reducedMotion, smooth, span, touchScreen } from "./motion";
import { Terminal } from "./terminal";
import { makeWall } from "./wall";

/** Where the editor stands and how it is turned, in the frame of Shot.astro: keep them equal. */
const WIDE = {
  /** How far the ring is. */
  ring: 1480,
  at: [330, -34, 0],
  /** With the editor on the left. */
  other: 206,
  turn: [25, -24, 7],
  size: 1,
  from: { at: [-430, 120, 820], turn: [42, -40, 15] },
} as const;
const SLIM = {
  ring: 560,
  at: [26, -66, 0],
  other: 26,
  turn: [22, -21, 6],
  size: 0.66,
  from: { at: [90, 40, 330], turn: [34, -36, 11] },
} as const;

/** The camera stands in the middle of a ring of editors: how many degrees one is from the next. */
const STEP = 64;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** How bright a lamp burns `t` seconds after it was switched on: it takes two tries. */
const burn = (t: number) => {
  if (t < 0) return 0;
  if (t < 0.06) return t / 0.06;
  if (t < 0.12) return 0.12;
  if (t < 0.2) return 0.8;
  if (t < 0.26) return 0.2;
  return 1 + 0.55 * Math.exp(-(t - 0.26) * 3.2);
};

/** The page line takes the emblem of the language that is on the screen, and its colours. */
function dressLine(root: HTMLElement): (id: string | undefined) => void {
  const html = document.documentElement;
  const grip = document.querySelector<HTMLElement>("[data-sline-grip]");
  const signs = new Map<string, HTMLElement>();
  for (const shot of root.querySelectorAll<HTMLElement>("[data-shot]")) {
    const sign = shot.querySelector("[data-sign]")?.cloneNode() as HTMLImageElement | undefined;
    if (!grip || !sign) continue;
    sign.loading = "eager";
    grip.append(sign);
    signs.set(shot.dataset.shot ?? "", sign);
  }
  return (id) => {
    for (const [one, sign] of signs) sign.classList.toggle("now", one === id);
    if (id) html.dataset.shot = id;
    else delete html.dataset.shot;
  };
}

export function initLangs(root: HTMLElement): void {
  const line = dressLine(root);
  if (reducedMotion()) {
    // The shots stand one under another: the one in the middle of the window counts.
    const middle = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const id = (target as HTMLElement).dataset.shot;
          if (isIntersecting) line(id);
          else if (document.documentElement.dataset.shot === id) line(undefined);
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const shot of root.querySelectorAll("[data-shot]")) middle.observe(shot);
    return;
  }
  const pin = root.querySelector<HTMLElement>("[data-pin]");
  const canvas = root.querySelector<HTMLCanvasElement>("[data-wall]");
  if (!pin || !canvas) return;
  const html = document.documentElement;
  const touch = touchScreen();
  const side = html.dir === "rtl" ? -1 : 1;
  const slim = matchMedia("(max-aspect-ratio: 4/5)");
  const bars = [...root.querySelectorAll<HTMLElement>("[data-bar]")];

  const shots = [...root.querySelectorAll<HTMLElement>("[data-shot]")].map((el) => {
    const q = <T extends Element>(selector: string) => el.querySelector<T>(selector) as T;
    return {
      el,
      id: el.dataset.shot ?? "",
      /** 1: the editor on the right, the words on the left. */
      m: (el.dataset.x === "end" ? -1 : 1) * side,
      /** 1: the camera looks from above. */
      v: el.dataset.y === "bottom" ? -1 : 1,
      rig: q<HTMLElement>("[data-rig]"),
      column: q<HTMLElement>("[data-column]"),
      veil: q<HTMLElement>("[data-veil]"),
      lamp: q<HTMLElement>(".lamp"),
      badge: q<HTMLElement>("[data-badge]"),
      words: q<HTMLElement>("[data-words]"),
      win: q<HTMLElement>("[data-win]"),
      /** How far above or below the middle its editor stands, in the frame. */
      y: 0,
      caret: q<HTMLElement>("[data-caret]"),
      rows: [...el.querySelectorAll<HTMLElement>("[data-row]")],
      /** Where its lamp hangs on the screen, 0..1. */
      hangs: { x: 0, y: 0 },
      /** When it was switched on, in seconds of the page. */
      on: Infinity,
      /** When its scene began. */
      began: Infinity,
    };
  });
  type Shot = (typeof shots)[number];
  const count = shots.length;
  const wall = makeWall(canvas, touch ? 0.8 : Math.min(devicePixelRatio, 1.25), side);
  if (wall) root.classList.add("walled");

  let W = 1;
  let H = 1;
  let top = 0;
  let run = 1;
  /** How much further out an editor on the left stands where it is smaller than the screen. */
  let aside = 0;
  let place = -1;
  let speed = 0;
  let enter = 0;
  let now = -1;
  let seen = false;
  let wrong = 0;
  let mistaken = false;

  /* ---------- the scenes ---------- */

  const part = (shot: Shot, name: string) =>
    shot.rows.filter((row) => row.dataset.part === name && row.offsetParent !== null);

  /** The code types itself, line after line, the caret in front. */
  const type = async (shot: Shot) => {
    const rows = shot.rows.filter((row) => row.offsetParent !== null);
    const first = rows[0];
    if (!first) return;
    const frames: Keyframe[] = [];
    let total = 0;
    const plan = rows.map((row) => {
      const text = row.querySelector<HTMLElement>(".ct") as HTMLElement;
      const long = (text.textContent ?? "").trim().length;
      const from = total;
      const takes = long ? 45 + long * 5.2 : 40;
      total += takes;
      const y = row.offsetTop - first.offsetTop;
      return { row, text, from, takes, y, wide: long ? text.offsetWidth : 0 };
    });
    for (const { row, text, from, takes, y, wide } of plan) {
      if (wide)
        text.animate(
          [{ clipPath: "inset(-4px 100% -4px -2px)" }, { clipPath: "inset(-4px -4px)" }],
          {
            duration: takes,
            delay: from,
            fill: "backwards",
          },
        );
      row.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 1,
        delay: from,
        fill: "backwards",
      });
      // The rows of the output lie in a box of their own: the caret stays in the code.
      if (row.closest(".term")) continue;
      frames.push(
        { offset: from / total, opacity: 1, transform: `translate(0px, ${y}px)` },
        {
          offset: Math.min(1, (from + takes - 0.01) / total),
          opacity: 1,
          transform: `translate(${wide}px, ${y}px)`,
        },
      );
    }
    const end = frames.at(-1);
    if (end) frames.push({ ...end, offset: 1 });
    shot.caret.animate(frames, { duration: total, fill: "forwards" });
    await wait(total);
    shot.caret.classList.add("blink");
  };

  /** Go: the three checks start together, and the server opens into its programs. */
  const go = async (shot: Shot) => {
    const tasks = part(shot, "task");
    for (const task of tasks) {
      task.classList.add("runs");
      await wait(110);
    }
    shot.el.classList.add("open");
    await wait(1500);
    for (const task of tasks) task.classList.remove("runs");
  };

  /** Kotlin: the screen comes out of the code, and the line that describes it is lit. */
  const kotlin = async (shot: Shot) => {
    shot.el.classList.add("open");
    const screen = shot.el.querySelector<HTMLElement>("[data-terminal]");
    if (!screen) return;
    const terminal = new Terminal(screen);
    const LINE: Record<string, string> = { entry: "amount" };
    terminal.onState = (state) => {
      for (const row of shot.rows)
        row.classList.toggle("runs", row.dataset.part === (LINE[state] ?? state));
    };
    await wait(700);
    // It works while somebody is looking at it, and starts again when they come back.
    const looks = () => seen && shots[now] === shot;
    for (;;) {
      if (looks()) await terminal.loop(looks);
      await wait(400);
    }
  };

  /** TypeScript: "maybe" is not an answer. The light goes red until it is mended. */
  const typescript = async (shot: Shot) => {
    const answer = shot.el.querySelector<HTMLElement>("[data-answer]");
    const hint = shot.el.querySelector<HTMLElement>("[data-hint]");
    const row = answer?.closest<HTMLElement>("[data-row]");
    if (!answer || !hint || !row) return;
    await wait(350);
    const win = row.closest<HTMLElement>("[data-win]");
    // Beside the word, on its own line; how far above it on a phone is said in the styles.
    const middle = row.offsetTop + 54 + row.offsetHeight / 2;
    hint.style.translate = `0 ${middle - (win?.offsetHeight ?? 0) / 2 - hint.offsetHeight / 2}px`;
    mistaken = true;
    html.dataset.wrong = "";
    root.classList.add("wrong");
    shot.el.classList.add("wrong");
    await wait(2300);
    for (let n = answer.textContent?.length ?? 0; n > 0; n--) {
      answer.textContent = answer.textContent?.slice(0, n - 1) ?? "";
      await wait(42);
    }
    for (const sign of '"yes"') {
      answer.textContent += sign;
      await wait(85);
    }
    await wait(160);
    mistaken = false;
    delete html.dataset.wrong;
    root.classList.remove("wrong");
    shot.el.classList.remove("wrong");
    shot.el.classList.add("right");
  };

  const scenes: Record<string, (shot: Shot) => Promise<void>> = { go, kotlin, typescript };

  const play = async (shot: Shot) => {
    if (shot.on < Infinity) return;
    shot.on = performance.now() / 1000 + 0.12;
    shot.el.classList.add("on");
    if (shot.id === "typescript") {
      const answer = shot.el.querySelector<HTMLElement>("[data-answer]");
      if (answer) answer.textContent = '"maybe"';
    }
    await wait(420);
    const typed = type(shot);
    shot.el.classList.add("typed");
    await typed;
    shot.began = performance.now() / 1000;
    await scenes[shot.id]?.(shot);
  };

  /* ---------- the camera ---------- */

  const measure = () => {
    W = pin.clientWidth;
    H = pin.clientHeight;
    top = root.getBoundingClientRect().top + scrollY;
    run = Math.max(1, root.offsetHeight - H);
    // A wide screen is covered whole, but on a tablet the code still begins inside it, and in a low
    // window all of the editor stands between the black bars. The same is written in Shot.astro.
    const cover = Math.max(W / 1440, Math.min(H / 900, W / 1320));
    const wide = Math.min(cover, Math.max(0.62, (H - 2 * clamp(H * 0.072, 28, 64)) / 690));
    aside = Math.max(0, (W * 0.471) / wide - 678);
    const full = Math.max(W / 390, H / 917);
    const base = pin.getBoundingClientRect();
    for (const shot of shots) {
      const column = shot.column.style.transform;
      shot.column.style.transform = "";
      const lamp = shot.lamp.getBoundingClientRect();
      const [badge, words] = [shot.badge, shot.words].map((el) => el.getBoundingClientRect()) as [
        DOMRect,
        DOMRect,
      ];
      shot.column.style.transform = column;
      shot.y = shot.v * WIDE.at[1];
      let k = wide;
      if (slim.matches) {
        // Upright it stands between the emblem and the words, as large as its place. A small phone has
        // too little of it to read the code: there its less important end goes under the words.
        const [from, to] = shot.v > 0 ? [badge.bottom, words.top] : [words.bottom, badge.top];
        const high = shot.win.offsetHeight * SLIM.size * 0.94;
        k = clamp((to - from + 12) / high, Math.min(full, 0.86), full);
        const half = (high * k) / 2;
        const middle = (from + to) / 2;
        const y = shot.v > 0 ? Math.max(middle, from + half - 6) : Math.min(middle, to - half + 6);
        shot.y = (y - base.top - H / 2) / k;
      }
      shot.el.style.setProperty("--k", k.toFixed(4));
      shot.hangs = {
        x: (lamp.left + lamp.width / 2 - base.left) / W,
        y: (lamp.top + lamp.height / 2 - base.top) / H,
      };
    }
    wall?.resize();
  };

  let tilt = { x: 0, y: 0 };
  let aim = { x: 0, y: 0 };

  /** The angle at which the camera sees shot `i`; the first one is flown into. */
  const angle = (i: number): [number, number, number] => {
    const shot = shots[clamp(i, 0, count - 1)] as Shot;
    const { turn, from } = slim.matches ? SLIM : WIDE;
    const come = i ? 1 : enter;
    return [
      shot.v * lerp(from.turn[0], turn[0], come),
      shot.m * lerp(from.turn[1], turn[1], come),
      shot.m * shot.v * lerp(from.turn[2], turn[2], come),
    ];
  };

  const stand = (time: number) => {
    const { ring, at, other, size, from } = slim.matches ? SLIM : WIDE;
    const sway = [Math.sin(time * 0.37) * 1.1, Math.sin(time * 0.29 + 1) * 1.9] as const;
    shots.forEach((shot, i) => {
      const away = side * (i - place);
      const near = Math.abs(away) < 0.99;
      shot.el.classList.toggle("near", near);
      if (!near) return;
      const swing = (away * STEP * Math.PI) / 180;
      const [rx, ry, rz] = angle(i);
      const come = i ? 1 : enter;
      const home =
        shot.m * lerp(from.at[0], shot.m > 0 ? at[0] : other + (slim.matches ? 0 : aside), come);
      const x = home * (1 - Math.abs(away) * 0.9) + Math.sin(swing) * ring;
      const y = lerp(shot.v * from.at[1], shot.y, come);
      const z = lerp(from.at[2], at[2], come) + (1 - Math.cos(swing)) * ring * 0.8;
      shot.rig.style.transform =
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
        `rotateX(${(rx + sway[0] + tilt.x).toFixed(3)}deg) ` +
        `rotateY(${(ry - away * STEP + sway[1] + tilt.y).toFixed(3)}deg) ` +
        `rotateZ(${rz.toFixed(3)}deg)${size === 1 ? "" : ` scale3d(${size}, ${size}, ${size})`}`;
      const slide = `translate3d(${(away * W * 1.12).toFixed(1)}px, 0, 0)`;
      shot.column.style.transform = slide;
      shot.veil.style.transform = slide;
    });
  };

  const light = (time: number) => {
    if (!wall) return;
    const here = clamp(Math.floor(place), 0, count - 1);
    const [a, b] = [angle(here), angle(Math.min(here + 1, count - 1))];
    const part_ = smooth(place - here);
    const mid = (k: 0 | 1 | 2) => lerp(a[k], b[k], part_);
    const i = clamp(Math.round(place), 0, count - 1);
    const shot = shots[i] as Shot;
    const away = side * (i - place);
    const { began } = shots[count - 1] as Shot;
    /** What is switched on stays so while the camera leaves, and the next one is dark until it comes. */
    const lit = (one: number) => clamp(burn(time - (shots[one] as Shot).on));
    wall.draw({
      time,
      place,
      speed,
      turn: [mid(0) * 0.86 + tilt.x * 0.5, mid(1) * 0.86 + tilt.y * 0.5, mid(2) * 0.86],
      lamp: [
        shot.hangs.x + away * 1.12,
        shot.hangs.y,
        burn(time - shot.on) * smooth(clamp(1.35 - Math.abs(away) * 2.6)),
      ],
      power: lerp(lit(here), lit(Math.min(here + 1, count - 1)), part_),
      wrong,
      ready: Math.max(0, time - began),
    });
  };

  const choose = (i: number) => {
    if (i === now) return;
    now = i;
    const id = shots[i]?.id;
    if (id) root.dataset.now = id;
    line(id);
  };

  let frame = 0;
  let before = 0;
  let odd = false;
  const tick = (ms: number) => {
    frame = 0;
    const time = ms / 1000;
    const dt = clamp(time - before, 0.001, 0.05);
    before = time;
    const past = scrollY - top;
    const pinned = past > -H * 0.1 && past < run + H * 0.3;
    if (pinned) html.dataset.pinned = "";
    else delete html.dataset.pinned;

    // The camera has a weight: it follows the scroll a moment later, and never stops dead.
    const goal = slideAt(past / run, count);
    const comes = easeInOut(clamp((past / H + 0.42) / 0.96));
    const old = place;
    const k = place < 0 ? 1 : 1 - Math.exp(-dt / (touch ? 0.06 : 0.085));
    place = lerp(Math.max(0, place), goal, k);
    enter = lerp(enter, comes, k);
    if (Math.abs(goal - place) < 0.0004) place = goal;
    speed = lerp(speed, old < 0 ? 0 : (place - old) / dt, 0.3);
    wrong = clamp(wrong + (mistaken ? dt / 1.1 : -dt / 0.55));
    if (Math.abs(tilt.x - aim.x) + Math.abs(tilt.y - aim.y) > 0.01)
      tilt = { x: lerp(tilt.x, aim.x, 0.06), y: lerp(tilt.y, aim.y, 0.06) };

    const near = seen && past > -H * 0.5 && past < run + H * 0.6;
    choose(near ? Math.round(place) : -1);
    const shot = shots[now];
    if (shot && Math.abs(place - now) < 0.22 && (now || enter > 0.12)) void play(shot);

    const u = clamp(past / run);
    const shut = smooth(span(past / H, -0.02, 0.2)) * (1 - smooth(span(u, 0.965, 1)));
    stand(time);
    // While nothing moves a phone draws the wall at half the pace.
    odd = !odd;
    if (!touch || odd || Math.abs(speed) > 0.02 || time - (shot?.on ?? 0) < 1.2) light(time);
    bars.forEach((bar, i) => {
      bar.style.transform = `translateY(${((i ? 101 : -101) * (1 - shut)).toFixed(1)}%)`;
    });
    if (seen) schedule();
  };
  const schedule = () => (frame ||= requestAnimationFrame(tick));

  /* ---------- going to a shot ---------- */

  const travel = (i: number) =>
    scrollTo({ top: top + run * stopOf(clamp(i, 0, count - 1), count), behavior: "smooth" });

  let last = scrollY;
  let forward = true;
  let rest = 0;
  let held = false;
  const carryOn = () => {
    clearTimeout(rest);
    const past = scrollY - top;
    if (held || past <= 0 || past >= run || document.querySelector(".dragging")) return;
    const to = settle(slideAt(past / run, count), forward);
    if (to !== null) travel(to);
  };
  addEventListener(
    "scroll",
    () => {
      if (scrollY !== last) forward = scrollY > last;
      last = scrollY;
      clearTimeout(rest);
      rest = window.setTimeout(carryOn, 170);
    },
    { passive: true },
  );

  let from: { x: number; y: number } | null = null;
  pin.addEventListener(
    "touchstart",
    (event) => {
      held = true;
      const finger = event.touches.length === 1 ? event.touches[0] : undefined;
      from = finger ? { x: finger.clientX, y: finger.clientY } : null;
    },
    { passive: true },
  );
  const lift = (event: TouchEvent) => {
    held = false;
    const end = event.changedTouches[0];
    if (from && end) {
      const [dx, dy] = [end.clientX - from.x, end.clientY - from.y];
      const next = Math.round(place) + (dx * side < 0 ? 1 : -1);
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6 && next >= 0 && next < count)
        travel(next);
    }
    from = null;
    clearTimeout(rest);
    rest = window.setTimeout(carryOn, 170);
  };
  pin.addEventListener("touchend", lift, { passive: true });
  pin.addEventListener("touchcancel", lift, { passive: true });

  // A mouse moves the camera a little.
  if (!touch)
    pin.addEventListener("pointermove", (event) => {
      aim = {
        x: lerp(2.6, -2.6, event.clientY / H),
        y: lerp(-4, 4, event.clientX / W),
      };
    });

  new IntersectionObserver(
    ([entry]) => {
      seen = entry?.isIntersecting ?? false;
      if (!seen) {
        choose(-1);
        delete html.dataset.pinned;
      }
      before = performance.now() / 1000;
      schedule();
    },
    { rootMargin: "12% 0px" },
  ).observe(pin);
  slim.addEventListener("change", measure);
  new ResizeObserver(measure).observe(document.body);
  document.fonts?.ready.then(measure);
  measure();
}
