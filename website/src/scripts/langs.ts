/**
 * The film of the languages (see Languages.astro and langs/Shot.astro). The scroll is the camera: it
 * flies in over the first lines of Go and then goes from one editor to the next, every time in another
 * way (fly.ts draws what flies past). To Kotlin it swings sideways, and the lines of the code come loose
 * and fly past it; to TypeScript it dives through the screen of the terminal; to Python the window
 * itself breaks into blocks on its way and closes again as another one. The camera has a little weight of
 * its own; a scroll that stops half way is carried on to the next shot, and a sideways swipe goes there
 * as well. A shot plays once when the camera comes to it: the lamp in its corner is lit, the code
 * types itself, and then the scene does what the code says.
 */
import { slideAt, settle, stopOf } from "../lib/slides";
import { type Pose, type View, between, carried, spot } from "../lib/stage";
import { makeFly } from "./fly";
import {
  clamp,
  easeInOut,
  easeOut,
  lerp,
  reducedMotion,
  smooth,
  smoothSpan,
  span,
  touchScreen,
} from "./motion";
import { Terminal } from "./terminal";
import { makeWall } from "./wall";

/** Where the editor stands and how it is turned, in the frame of Shot.astro: keep them equal. */
const WIDE = {
  /** The frame, and the camera in it. */
  frame: [1440, 900],
  far: 1900,
  /** How far the ring is. */
  ring: 1480,
  at: [330, -34, 0],
  /** With the editor on the left. */
  other: 234,
  turn: [25, -24, 7],
  size: 1,
  from: { at: [-430, 120, 820], turn: [42, -40, 15] },
} as const;
const SLIM = {
  frame: [390, 844],
  far: 1100,
  ring: 560,
  at: [26, -66, 0],
  other: 26,
  turn: [22, -21, 6],
  size: 0.66,
  from: { at: [90, 40, 330], turn: [34, -36, 11] },
} as const;

/** The camera stands in the middle of a ring of editors: how many degrees one is from the next. */
const STEP = 64;

/** The ways from one shot to the next, in their order. */
const WAYS = ["swing", "dive", "blocks"] as const;
type Way = (typeof WAYS)[number];

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** The bar over the code, px of the frame, as in Shot.astro. */
const BAR = 54;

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
  // Without motion there is no black bar under the line. A computer blurs the words there; on a phone
  // an emblem would lie right on them, so the line keeps its small smile.
  if (reducedMotion() && touchScreen()) return;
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
  const front = root.querySelector<HTMLCanvasElement>("[data-fly]");
  if (!pin || !canvas || !front) return;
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
      /** Those of them that this screen shows; asked once, never while the camera moves. */
      lines: [] as HTMLElement[],
      gleam: touch ? null : el.querySelector<HTMLElement>("[data-gleam]"),
      till: el.querySelector<HTMLElement>("[data-till]"),
      /** The middle of the screen of the terminal, from the middle of the editor; it is known once it is drawn. */
      screen: null as [number, number, number] | null,
      /** How large the scene is, and the size of its window. */
      k: 1,
      wide: 1,
      high: 1,
      /** Where its lamp hangs on the screen, 0..1, and how far it is from there now. */
      hangs: { x: 0, y: 0 },
      aside: 0,
      pose: { at: [0, 0, 0], turn: [0, 0, 0], size: 1 } as Pose,
      /** Its lines are in the air. */
      loose: false,
      /** When it was switched on, in seconds of the page. */
      on: Infinity,
      /** When its scene has done what it is about. */
      done: Infinity,
    };
  });
  type Shot = (typeof shots)[number];
  const count = shots.length;
  const wall = makeWall(canvas, touch ? 0.8 : Math.min(devicePixelRatio, 1.25), side);
  if (wall) root.classList.add("walled");
  const fly = makeFly(front, touch, side);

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

  const shown = (row: HTMLElement) => row.offsetParent !== null;
  const part = (shot: Shot, name: string) =>
    shot.rows.filter((row) => row.dataset.part === name && shown(row));

  /** The code types itself, line after line, the caret in front. */
  const type = async (shot: Shot) => {
    // What the program prints comes when it runs, not while it is written.
    const rows = shot.rows.filter((row) => shown(row) && !row.classList.contains("waits"));
    const first = rows[0];
    if (!first) return;
    const frames: Keyframe[] = [];
    let total = 0;
    const plan = rows.map((row) => {
      const text = row.querySelector<HTMLElement>(".ct") as HTMLElement;
      const long = (text.textContent ?? "").trim().length;
      const from = total;
      const takes = long ? 28 + long * 3.7 : 30;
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

  /** Go: the three checks start together, each ends in its own time, and then the bank is asked. */
  const go = async (shot: Shot) => {
    shot.el.classList.add("open");
    const checks = part(shot, "task");
    for (const check of checks) check.classList.add("runs");
    const takes = [900, 1500, 1150];
    await Promise.all(
      checks.map(async (check, i) => {
        await wait(takes[i] ?? 900);
        check.classList.replace("runs", "passed");
      }),
    );
    const [charge] = part(shot, "charge");
    charge?.classList.add("runs");
    await wait(1100);
    charge?.classList.replace("runs", "passed");
  };

  /** A beam goes from the end of a line to the terminal, whose screen this line describes. */
  const shine = (shot: Shot, row: HTMLElement | undefined) => {
    const beam = shot.el.querySelector<HTMLElement>("[data-beam]");
    const text = row?.querySelector<HTMLElement>(".ct");
    if (!beam || !row || !text || !shot.till) return;
    const { win, till } = shot;
    const left = win.offsetLeft + text.offsetLeft + text.offsetWidth - 10;
    const top = win.offsetTop - win.offsetHeight / 2 + BAR + row.offsetTop + row.offsetHeight / 2;
    // Above the terminal it bends down to it, beside it it goes straight in.
    const flat = top > till.offsetTop + 6;
    const right = flat ? till.offsetLeft + 4 : till.offsetLeft + till.offsetWidth / 2;
    beam.classList.remove("shines");
    beam.classList.toggle("flat", flat);
    Object.assign(beam.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${Math.max(0, right - left)}px`,
      height: flat ? "0" : `${till.offsetTop - top + 14}px`,
    });
    void beam.offsetWidth; // so that it starts anew
    beam.classList.toggle("shines", right - left > 8);
  };

  /** Kotlin: the screen comes out of the code, and the line that describes it is lit. */
  const kotlin = async (shot: Shot) => {
    shot.el.classList.add("open");
    const screen = shot.el.querySelector<HTMLElement>("[data-terminal]");
    if (!screen) return;
    const terminal = new Terminal(screen);
    const LINE: Record<string, string> = { entry: "amount" };
    terminal.onState = (state) => {
      const name = LINE[state] ?? state;
      for (const row of shot.rows) row.classList.toggle("runs", row.dataset.part === name);
      shine(shot, part(shot, name)[0]);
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
    const [row] = part(shot, "answer");
    const answer = row?.querySelector<HTMLElement>("[data-answer]");
    const hint = shot.el.querySelector<HTMLElement>("[data-hint]");
    if (!answer || !hint || !row) return;
    shot.el.classList.add("open");
    await wait(650);
    // Over its own line, as in an editor.
    const over = BAR + row.offsetTop - shot.win.offsetHeight / 2 - hint.offsetHeight - 8;
    hint.style.translate = `0 ${over}px`;
    mistaken = true;
    html.dataset.wrong = "";
    root.classList.add("wrong");
    shot.el.classList.add("wrong");
    await wait(2500);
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
  };

  /** Python: file after file, the sum is worked out, compared, and the model is ready. */
  const python = async (shot: Shot) => {
    shot.el.classList.add("open");
    const files = [...shot.el.querySelectorAll<HTMLElement>("[data-file]")];
    const prints = shot.rows.filter((row) => row.classList.contains("waits"));
    const steps = ["fetch", "check", "convert"].flatMap((name) => part(shot, name));
    await wait(500);
    for (const [i, file] of files.entries()) {
      const sum = file.querySelector<HTMLElement>("[data-sum]");
      const whole = sum?.textContent ?? "";
      const works = performance.now();
      file.classList.add("now");
      for (let k = 0; k < 1; k = (performance.now() - works) / 620) {
        steps.forEach((row, n) => row.classList.toggle("runs", n === Math.floor(k * steps.length)));
        // The part that is known stands, the rest still turns.
        const known = Math.floor(k * whole.length);
        const turns = [...whole.slice(known)].map((sign) =>
          sign === "…" ? sign : ((Math.random() * 16) | 0).toString(16),
        );
        if (sum) sum.textContent = whole.slice(0, known) + turns.join("");
        await wait(45);
      }
      if (sum) sum.textContent = whole;
      file.classList.add("sure");
      prints[i]?.classList.remove("waits");
    }
    for (const row of steps) row.classList.remove("runs");
  };

  const scenes: Record<string, (shot: Shot) => Promise<void>> = {
    go,
    kotlin,
    typescript,
    python,
  };

  const play = async (shot: Shot) => {
    if (shot.on < Infinity) return;
    shot.on = performance.now() / 1000 + 0.12;
    shot.el.classList.add("on");
    const answer = part(shot, "answer")[0]?.querySelector("[data-answer]");
    if (answer) answer.textContent = '"maybe"';
    for (const row of shot.rows)
      if ("print" in row.dataset && row !== shot.el.querySelector(".term .row"))
        row.classList.add("waits");
    await wait(420);
    const typed = type(shot);
    shot.el.classList.add("typed");
    await typed;
    await scenes[shot.id]?.(shot);
    shot.done = performance.now() / 1000;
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
      shot.wide = shot.win.offsetWidth;
      shot.high = shot.win.offsetHeight;
      shot.screen = null;
      shot.lines = shot.rows.filter(shown);
      let k = wide;
      if (slim.matches) {
        // Upright it stands between the emblem and the words, as large as its place. A small phone has
        // too little of it to read the code: there its less important end goes under the words.
        const [from, to] = shot.v > 0 ? [badge.bottom, words.top] : [words.bottom, badge.top];
        // The files hang over its lower edge.
        const hangs = shot.el.querySelector("[data-file]") ? 44 : 0;
        const high = (shot.win.offsetHeight + hangs) * SLIM.size * 0.94;
        k = clamp((to - from + 12) / high, Math.min(full, 0.86), full);
        const half = (high * k) / 2;
        const middle = (from + to) / 2;
        const y = shot.v > 0 ? Math.max(middle, from + half - 6) : Math.min(middle, to - half + 6);
        shot.y = (y - base.top - H / 2) / k - (hangs / 2) * SLIM.size;
      }
      shot.k = k;
      shot.el.style.setProperty("--k", k.toFixed(4));
      shot.hangs = {
        x: (lamp.left + lamp.width / 2 - base.left) / W,
        y: (lamp.top + lamp.height / 2 - base.top) / H,
      };
    }
    wall?.resize();
    fly.size(W, H);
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

  /** Where the camera is: which way it goes and how far on it is. */
  const going = () => {
    const i = clamp(Math.floor(place), 0, count - 2);
    return { i, p: clamp(place - i), way: WAYS[i] as Way };
  };

  /** What the camera looks through, for shot `i`: the perspective of its frame. */
  const view = (shot: Shot): View => {
    const { frame, far } = slim.matches ? SLIM : WIDE;
    return {
      far,
      eye: [shot.m * 0.1 * frame[0], shot.v * -0.16 * frame[1]],
      k: shot.k,
      middle: [W / 2, H / 2],
    };
  };

  /** The editor in its place, `away` languages from the camera on the ring. */
  const onRing = (i: number, away: number): Pose => {
    const shot = shots[i] as Shot;
    const { ring, at, other, size, from } = slim.matches ? SLIM : WIDE;
    const swing = (away * STEP * Math.PI) / 180;
    const [rx, ry, rz] = angle(i);
    const come = i ? 1 : enter;
    const right = shot.m > 0 ? at[0] : other + (slim.matches ? 0 : aside);
    // Upright the terminal always stands to the right of the lines: that takes the same room everywhere.
    const m = slim.matches && shot.till ? -1 : shot.m;
    const home = m * lerp(from.at[0], right, come);
    return {
      at: [
        home * (1 - Math.abs(away) * 0.9) + Math.sin(swing) * ring,
        lerp(shot.v * from.at[1], shot.y, come),
        lerp(from.at[2], at[2], come) + (1 - Math.cos(swing)) * ring * 0.8,
      ],
      turn: [rx, ry - away * STEP, rz],
      size,
    };
  };

  /** Where the camera dives into: far from the camera the terminal is not drawn and has no place. */
  const screenOf = (shot: Shot): [number, number, number] => {
    const { till } = shot;
    if (shot.screen) return shot.screen;
    if (!till?.offsetWidth) return [0, 0, 0];
    const [fw, fh] = (slim.matches ? SLIM : WIDE).frame;
    shot.screen = [
      till.offsetLeft + till.offsetWidth / 2 - fw / 2,
      till.offsetTop + till.offsetHeight * 0.46 - fh / 2,
      120,
    ];
    return shot.screen;
  };

  /** Into the screen of the terminal, and out of it on the other side. */
  const dive = (i: number, p: number): Pose => {
    const shot = shots[i] as Shot;
    const { far, size } = slim.matches ? SLIM : WIDE;
    const { eye } = view(shot);
    const own = onRing(i, 0);
    const [rx, ry, rz] = own.turn;
    if (WAYS[i] !== "dive") {
      // Out of the light it comes from far away, still turning.
      const out = easeOut(clamp((p - 0.47) / 0.53));
      const from: Pose = { at: [eye[0], eye[1], -far * 1.9], turn: [0, 0, side * 24], size };
      return between(from, own, out);
    }
    const into = clamp(p / 0.52) ** 2.3;
    const still = 1 - smooth(clamp(p / 0.44));
    const turn = [rx * still, ry * still, rz * still] as const;
    const screen = screenOf(shot);
    const start = carried(screen, [0, 0, 0], own.turn, size).at;
    const here = [own.at[0] - start[0], own.at[1] - start[1], own.at[2] - start[2]] as const;
    const to = [
      lerp(here[0], eye[0], smooth(clamp(p / 0.4))),
      lerp(here[1], eye[1], smooth(clamp(p / 0.4))),
      lerp(here[2], far * 0.93, into),
    ] as const;
    return carried(screen, to, turn, size);
  };

  /** The lines of the code come loose and fly past the camera, or come back to their places. */
  const loosen = (shot: Shot, much: number, way: number) => {
    if (much < 0.002) {
      if (!shot.loose) return;
      shot.loose = false;
      shot.win.classList.remove("flies");
      for (const row of shot.lines) row.style.transform = row.style.opacity = "";
      return;
    }
    if (!shot.loose) shot.win.classList.add("flies");
    shot.loose = true;
    shot.lines.forEach((row, n) => {
      const [a, b] = [(n * 0.618) % 1, (n * 0.383 + 0.2) % 1];
      const fan = n / Math.max(1, shot.lines.length - 1) - 0.5; // apart, not through one another
      const gone = clamp(much * 1.45 - a * 0.45) ** 1.6;
      row.style.transform =
        `translate3d(${(-way * gone * lerp(260, 900, b)).toFixed(1)}px, ` +
        `${(fan * 560 * gone).toFixed(1)}px, ${(gone * lerp(320, 1250, b)).toFixed(1)}px)`;
      row.style.opacity = (1 - clamp(gone * 1.25 - 0.25)).toFixed(3);
    });
  };

  const stand = (time: number) => {
    const sway = [Math.sin(time * 0.37) * 1.1, Math.sin(time * 0.29 + 1) * 1.9] as const;
    const { i: at, p, way } = going();
    shots.forEach((shot, i) => {
      const away = side * (i - place);
      const near = Math.abs(away) < 0.99 && (i === at || i === at + 1);
      shot.el.classList.toggle("near", near);
      if (!near) return;
      const leaves = i === at;
      shot.el.classList.toggle("moves", p > 0.002 && p < 0.998);
      // How much of the editor and of its words is to be seen, and how far the words are from their
      // place, in screens.
      let [shows, words, clear] = [1, away * 1.12, 1];
      let grown = 1;
      if (way === "swing") {
        shot.pose = onRing(i, away);
        loosen(shot, leaves ? smoothSpan(0.04, 0.62, p) : 1 - smoothSpan(0.42, 0.97, p), side);
      } else if (way === "dive") {
        loosen(shot, 0, side);
        shot.pose = dive(i, p);
        shows = leaves ? 1 - smoothSpan(0.47, 0.51, p) : smoothSpan(0.46, 0.6, p);
        clear = leaves ? 1 - smoothSpan(0.05, 0.3, p) : smoothSpan(0.68, 0.95, p);
        grown = leaves ? 1 + 0.5 * p : lerp(0.86, 1, smoothSpan(0.6, 1, p));
        words = 0;
      } else {
        loosen(shot, 0, side);
        // One window on its way, and two languages in it.
        shot.pose = between(onRing(at, 0), onRing(at + 1, 0), smooth(p));
        shows = leaves ? 1 - smoothSpan(0.1, 0.34, p) : smoothSpan(0.7, 0.92, p);
        const gone = leaves ? smoothSpan(0, 0.5, p) : 1 - smoothSpan(0.5, 1, p);
        words = -shot.m * 0.62 * gone;
        clear = 1 - gone;
      }
      const { at: where, turn, size } = shot.pose;
      shot.rig.style.transform =
        `translate3d(${where[0].toFixed(1)}px, ${where[1].toFixed(1)}px, ${where[2].toFixed(1)}px) ` +
        `rotateX(${(turn[0] + sway[0] + tilt.x).toFixed(3)}deg) ` +
        `rotateY(${(turn[1] + sway[1] + tilt.y).toFixed(3)}deg) ` +
        `rotateZ(${turn[2].toFixed(3)}deg)${size === 1 ? "" : ` scale3d(${size}, ${size}, ${size})`}`;
      shot.rig.style.opacity = shows < 1 ? shows.toFixed(3) : "";
      if (shot.gleam) {
        const slides = (turn[1] + sway[1] * 3 + tilt.y * 2.4) * -0.55;
        shot.gleam.style.transform = `translateX(${slides.toFixed(2)}%)`;
      }
      const slide = `translate3d(${(words * W).toFixed(1)}px, 0, 0)`;
      shot.aside = words;
      shot.column.style.transform = grown === 1 ? slide : `${slide} scale(${grown.toFixed(4)})`;
      shot.column.style.opacity = clear < 1 ? clear.toFixed(3) : "";
      shot.veil.style.transform = slide;
      shot.veil.style.opacity = clear < 1 ? clear.toFixed(3) : "";
    });
    const [here, next] = [shots[at] as Shot, shots[at + 1] as Shot];
    const pane = {
      pose: here.pose,
      view: view(p < 0.5 ? here : next),
      wide: lerp(here.wide, next.wide, p),
      high: lerp(here.high, next.high, p),
    };
    const [x, y] = spot(here.pose, view(here), screenOf(here));
    fly.draw(at, p, pane, p < 0.5 && way === "dive" ? [x, y] : [W / 2, H / 2]);
  };

  const light = (time: number) => {
    if (!wall) return;
    const { i: here, p, way } = going();
    const [a, b] = [shots[here] as Shot, shots[here + 1] as Shot];
    const nearer = p < 0.5 ? a : b;
    // On the ring the wall turns from one angle to the other, else it goes with the editor.
    const [from, to] = [angle(here), angle(here + 1)];
    const mid = (k: 0 | 1 | 2) =>
      way === "swing" ? lerp(from[k], to[k], smooth(p)) : nearer.pose.turn[k];
    const jumps = way === "dive";
    /** What is switched on stays so while the camera leaves, and the next one is dark until it comes. */
    const lit = (one: Shot) => clamp(burn(time - one.on));
    const rush = Math.sin(Math.PI * p) * (jumps ? 0.4 : 1.3);
    wall.draw({
      time,
      // Under the light of the screen the wall behind it is changed.
      place: jumps ? here + (p < 0.5 ? 0 : 1) : place,
      speed: Math.abs(speed) + rush,
      turn: [mid(0) * 0.86 + tilt.x * 0.5, mid(1) * 0.86 + tilt.y * 0.5, mid(2) * 0.86],
      lamp: [
        nearer.hangs.x + nearer.aside,
        nearer.hangs.y,
        burn(time - nearer.on) * smooth(clamp(1.35 - (p < 0.5 ? p : 1 - p) * 2.6)),
      ],
      power: lerp(lit(a), lit(b), smooth(p)),
      wrong,
      ready: Math.max(0, time - (shots[count - 1] as Shot).done),
      zoom: jumps ? (p < 0.5 ? 1 + 5 * (p * 2) ** 3 : lerp(0.34, 1, easeOut(p * 2 - 1))) : 1,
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
