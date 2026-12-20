/**
 * The Rust block: a camera move played by the scroll. The block is tall and its frame is sticky;
 * how far it has scrolled becomes a time `T` on the mockup's timeline (seconds). Nothing listens to
 * the wheel: the page scrolls as always. Between the scrolls only the forge lives and
 * throws a spark now and then. After the last frame the scroll heats the figures one by one, the
 * lowest first; how the metal runs is up to gravity (melt.ts). Phones, tablets and small screens
 * have the calm cut of RustBlock.astro: there the metal is never made.
 */
import {
  clamp,
  easeInOut,
  easeOut,
  lerp,
  reducedMotion,
  smooth,
  span,
  touchScreen,
} from "./motion";
import { type Melt, makeMelt, whenIdle } from "./melt";
import { makeSparks } from "./sparks";

const DURATION = 4.6; // seconds of the mockup's camera move played over the pinned scroll
const PLAY = 2.16; // screens of scroll that play it; the rest is for the figures and their end
const MELT = 2.36; // screens after which the lowest figure starts to melt
const MELT_STEP = 0.17; // and how much further each next one
/** A phone plays the same move in less of a scroll, and it begins while the block is still coming up. */
const PHONE = "(max-width: 47.99rem)";
const PHONE_PLAY = 1.22;
const PHONE_LEAD = 0.3;
/** The calm cut of RustBlock.astro: no liquid metal, no Ferris. Keep the two queries equal. */
const CALM = "(hover: none), (max-width: 63.99rem), (max-height: 37.5rem)";

export function initRust(root: HTMLElement): void {
  if (reducedMotion()) return;
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel) as T;
  const pin = q<HTMLElement>(".rust-pin");
  const worlds = [...root.querySelectorAll<HTMLElement>(".world")];
  const far = q<HTMLElement>("[data-far]");
  const win = q<HTMLElement>("[data-win]");
  const shade = q<HTMLElement>("[data-shade]");
  const logo = q<HTMLElement>("[data-hud-gear]");
  const facts = [...root.querySelectorAll<HTMLElement>("[data-fact]")];
  const metals = [...root.querySelectorAll<HTMLElement>("[data-metal]")];
  const title = q<HTMLElement>(".rust-title");
  const caret = q<HTMLElement>("[data-caret]");
  const [barTop, barBottom] = [...root.querySelectorAll<HTMLElement>("[data-bars] i")];
  const rows = [...root.querySelectorAll<HTMLElement>(".cl")];
  const texts = rows.map((row) => row.querySelector<HTMLElement>(".ct") as HTMLElement);
  const numbers = rows.map((row) => row.querySelector<HTMLElement>("em") as HTMLElement);
  const term = [...root.querySelectorAll<HTMLElement>("[data-term] > div")];
  const html = document.documentElement;
  const phoneQuery = matchMedia("(max-aspect-ratio: 4/5)");
  const calm = matchMedia(CALM);
  const phone = matchMedia(PHONE);

  // Typing schedule: every line takes a little time, longer lines a little longer.
  const lengths = rows.map((row) => Number(row.dataset.len) || 0);
  let total = 0;
  const starts = lengths.map((n) => {
    const s = total;
    total += n ? 0.05 + n * 0.0034 : 0.035;
    return s;
  });
  const ends = lengths.map((n, i) => (starts[i] as number) + (n ? 0.05 + n * 0.0034 : 0.035));
  let widths = texts.map((el) => el.offsetWidth);
  const lastK = texts.map(() => -1);

  let top = 0;
  let height = 1;
  let mark = 1;
  const stand = () => {
    const r = root.getBoundingClientRect();
    top = r.top + scrollY;
    height = r.height;
    mark = logo.offsetWidth;
  };

  const fit = () => {
    stand();
    const w = pin.clientWidth;
    const h = pin.clientHeight;
    // Phones fill the screen; tall tablets fit the height a little more, so the window's top shows.
    const k = phoneQuery.matches
      ? Math.min(Math.max(w / 390, h / 844), (h / 844) * 1.15)
      : Math.max(w / 1440, h / 900);
    for (const w of worlds) w.style.setProperty("--k", k.toFixed(4));
  };

  const lastFact = facts.map(() => -1);
  let hot = facts.map(() => false);
  let titled = false;
  let pinned = false;
  let near = false;
  let blow = false; // the title has just landed: sparks are due

  const update = () => {
    const rect = { top: top - scrollY, height, bottom: top - scrollY + height };
    const range = Math.max(1, height - innerHeight);
    const p = clamp(-rect.top / range);
    const screens = -rect.top / pin.clientHeight + (phone.matches ? PHONE_LEAD : 0);
    const T = clamp(screens / (phone.matches ? PHONE_PLAY : PLAY)) * DURATION;

    const nowPinned = rect.top <= 1 && rect.bottom >= innerHeight - 1;
    if (nowPinned !== pinned) {
      pinned = nowPinned;
      if (pinned) html.dataset.rust = "pinned";
      else delete html.dataset.rust;
    }

    // Camera: from right over the first lines back to the whole window and the site.
    const c = easeInOut(span(T, 0.35, 4.1));
    const drift = Math.max(0, T - 3);
    const sway = Math.sin(drift * 0.42);
    if (phoneQuery.matches) {
      win.style.transform =
        `translate3d(${lerp(120, 0, c)}px, ${lerp(90, 0, c)}px, ${lerp(380, 0, c) + drift * 4}px) ` +
        `rotateX(${lerp(34, 24, c) - sway * 1.2}deg) rotateY(${lerp(-36, -26, c) + sway * 2.4}deg) ` +
        `rotateZ(${lerp(11, 7, c)}deg) scale(0.78)`;
    } else {
      const turn =
        `rotateX(${lerp(42, 26, c) - sway * 1.2}deg) rotateY(${lerp(-40, -24, c) + sway * 2.4}deg) ` +
        `rotateZ(${lerp(15, 7, c)}deg)`;
      win.style.transform = `translate3d(${lerp(-430, 0, c)}px, ${lerp(90, 0, c)}px, ${lerp(820, 0, c) + drift * 5}px) ${turn}`;
      far.style.transform = `translate3d(${lerp(-520, 0, c)}px, ${lerp(260, 0, c)}px, 0) ${turn} translateZ(${lerp(-900, -560, c) + drift * 2.4}px)`;
      far.style.opacity = String(smooth(span(c, 0.18, 0.7)));
    }
    shade.style.opacity = String(lerp(0.25, 1, smooth(span(c, 0.35, 0.95))));

    // The code types itself.
    let current = 0;
    texts.forEach((el, i) => {
      const k = Math.round(span(T, starts[i] as number, ends[i] as number) * 100) / 100;
      if (k !== lastK[i]) {
        lastK[i] = k;
        el.style.clipPath = k >= 1 ? "" : `inset(-4px ${((1 - k) * 100).toFixed(1)}% -4px -2px)`;
        (numbers[i] as HTMLElement).style.opacity = T > (starts[i] as number) ? "1" : "0";
      }
      if (T > (starts[i] as number) && lengths[i]) current = i;
    });
    const typing = T <= total + 0.2;
    const ck = span(T, starts[current] as number, ends[current] as number);
    caret.style.transform = `translate(${76 + (widths[current] ?? 0) * ck}px, ${24 + current * 31}px)`;
    caret.style.opacity = T > 0.01 ? "1" : "0";
    caret.classList.toggle("blink", !typing);
    term.forEach((el, i) => (el.style.opacity = T > total + 0.15 + i * 0.3 ? "1" : "0"));

    // The logo rolls in from the left like a wheel and stops over the figures; Ferris, beside the
    // title, starts waving once it has come. The figures follow one by one. All of it goes back
    // the same way when the page is scrolled up.
    const arrive = easeOut(span(T, 1.9, 2.95));
    const dx = (arrive - 1) * (mark * 3 + 180);
    logo.style.transform = `translateX(${dx.toFixed(1)}px) rotate(${(dx / (mark / 2 || 1)).toFixed(3)}rad)`;
    root.classList.toggle("arrived", arrive > 0.995 && near);
    // Each is drawn like a blade, the glint at its tip, while a small crab runs in before it.
    facts.forEach((el, i) => {
      const k = smooth(span(T, 2.8 + i * 0.36, 3.4 + i * 0.36));
      if (k === lastFact[i]) return;
      lastFact[i] = k;
      const metal = metals[i] as HTMLElement;
      el.style.opacity = k ? "1" : "0";
      el.style.setProperty("--crab", `${((k - 1) * 90).toFixed(1)}px`);
      metal.style.clipPath = k < 1 ? `inset(-20% ${((1 - k) * 100).toFixed(1)}% -20% 0)` : "";
      metal.style.setProperty("--glint", `${(75 - 63 * k).toFixed(1)}%`);
      el.classList.toggle("drawn", k === 1);
    });
    hot = facts.map((_, i) => screens > MELT + (facts.length - 1 - i) * MELT_STEP);

    // The title arrives with the camera, quickly, and throws sparks as it lands.
    const was = titled;
    if (!titled && T > 2.7) titled = true;
    else if (titled && T < 2.3) titled = false;
    root.classList.toggle("titled", titled);
    if (titled && !was && near) blow = true;

    // Cinema bars while the frame is pinned.
    const bars = smooth(span(p, 0, 0.05)) * (1 - smooth(span(p, 0.94, 1)));
    barTop?.style.setProperty("transform", `translateY(${(-100 * (1 - bars)).toFixed(1)}%)`);
    barBottom?.style.setProperty("transform", `translateY(${(100 * (1 - bars)).toFixed(1)}%)`);
  };

  let frame = 0;
  const schedule = () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
  };

  // ---- the forge ----
  const canvas = q<HTMLCanvasElement>("[data-sparks]");
  const front = q<HTMLCanvasElement>("[data-sparks-front]");
  const small = phoneQuery.matches || innerWidth < 900;
  const density = Math.min(devicePixelRatio, small ? 1 : 1.5);
  const sparks = makeSparks(canvas, small ? 50 : 150, density);
  const touch = touchScreen();
  const struck = touch ? null : makeSparks(front, 90, density);
  let lastY = scrollY;
  let lastT = 0;
  let owed = 0;
  let onScreen = false;
  let beat = 0;

  // The liquid metal is made ready while the figures arrive; without WebGL 2 they simply stay.
  let melt: Melt | null | undefined;
  let meltSoon = false;
  const readyMelt = () => {
    melt = makeMelt(
      q<HTMLCanvasElement>("[data-melt]"),
      pin,
      metals,
      // Finer than the screen on a computer, so the edges of the metal stay crisp.
      small ? Math.min(devicePixelRatio, 1.5) : clamp(devicePixelRatio * 1.25, 1.5, 2.5),
      () => barBottom?.offsetHeight ?? 0,
      (i, molten) => facts[i]?.classList.toggle("molten", molten),
      (x, y) => {
        const top = struck ? front : canvas;
        (struck ?? sparks)?.strike(x, y - top.offsetTop - 6, 5, -1.57, 1.1, 330);
      },
    );
  };

  const forgeFrame = (now: number) => {
    beat = 0;
    if (!onScreen) return;
    const dt = Math.min(0.05, lastT ? (now - lastT) / 1000 : 0.016);
    lastT = now;
    const moved = scrollY - lastY;
    lastY = scrollY;
    const push = Math.min(1, Math.abs(moved) / 40);
    if (sparks) {
      owed += dt * (14 + push * (small ? 70 : 190));
      const n = Math.floor(owed);
      owed -= n;
      // Out of the hot seam in the floor, a handful at a time from one place, like blows.
      for (let left = n; left > 0; left -= 6)
        sparks.strike(
          sparks.width * (0.3 + Math.random() * 0.66),
          sparks.height - 4,
          Math.min(6, left),
          -1.57 + (Math.random() - 0.5) * 0.5,
          0.5,
          620 + push * 380,
        );
      sparks.step(dt);
    }
    if (struck) {
      if (blow) {
        const from = front.getBoundingClientRect();
        const b = title.getBoundingClientRect();
        for (const x of [0.12, 0.45, 0.8])
          struck.strike(
            b.left - from.left + b.width * x,
            b.bottom - from.top - 8,
            30,
            -1.57,
            1.25,
            620,
          );
      }
      struck.step(dt);
    }
    blow = false;
    // The liquid metal is made ready when the browser has a moment, not in a frame of the scroll;
    // the calm cut never makes it.
    if (!calm.matches) {
      if (melt === undefined && !meltSoon) {
        meltSoon = true;
        whenIdle(readyMelt);
      }
      melt?.aim(hot);
      melt?.step(dt);
    }
    beat = requestAnimationFrame(forgeFrame);
  };
  new IntersectionObserver(([entry]) => {
    onScreen = Boolean(entry?.isIntersecting);
    lastT = 0;
    lastY = scrollY;
    if (onScreen && !beat) beat = requestAnimationFrame(forgeFrame);
  }).observe(pin);

  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      root.classList.toggle("playing", near);
      if (near) schedule();
      else if (pinned) {
        pinned = false;
        delete html.dataset.rust;
      }
    },
    { rootMargin: "50% 0px" },
  ).observe(root);

  addEventListener("scroll", () => near && schedule(), { passive: true });
  addEventListener("resize", () => {
    fit();
    sparks?.resize();
    struck?.resize();
    melt?.fit();
    schedule();
  });
  phoneQuery.addEventListener("change", () => {
    win.style.transform = "";
    far.style.transform = "";
    fit();
    schedule();
  });
  document.fonts?.ready.then(() => {
    melt?.fit();
    widths = texts.map((el) => el.offsetWidth);
    schedule();
  });

  new ResizeObserver(() => {
    stand();
    schedule();
  }).observe(document.body);
  fit();
  update();
}
