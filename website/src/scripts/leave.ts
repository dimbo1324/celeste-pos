/**
 * The glass over the page (see LeaveGlass.astro), for three ways out:
 * - to another site: it opens in a new tab, and the glass runs off when the visitor is back. The
 *   scene takes under a second, well within the time a browser lets a click open a new tab; if it
 *   still refuses, the site opens here;
 * - into the terminal mode, which opens under it;
 * - to another language: the new page starts under the same glass (`restore.js`), so the text
 *   changes out of sight and nothing jumps. On the way to Russian a short film plays in the place
 *   of the sign, once it is loaded.
 */
import { parsePoint } from "../lib/json";
import { remember } from "./memory";
import { animate, back, clamp, easeOut, reducedMotion, span } from "./motion";

/** A tab that opened in the background: the glass leaves after this long. */
const BACKGROUND_TAB = 1100; // ms
/** How long the glass covers whatever opened on top before it leaves again. */
const GLASS_AGAIN = 260; // ms

const NAMES: Record<string, string> = {
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "t.me": "Telegram",
  "linkedin.com": "LinkedIn",
  "github.com": "GitHub",
};
const OPEN_AFTER = 950; // ms from the click to the new tab
/** The way to Russian, in ms from the click: the film starts, the name shows, the page goes. */
const FILM = { from: 200, name: 600, until: 3600 };
const EASE = "cubic-bezier(0.3, 0.75, 0.25, 1)";

const nameOf = (url: URL) => {
  const host = url.hostname.replace(/^www\./, "");
  return NAMES[host] ?? host;
};

interface Glass {
  /** Covers the page, runs `change` out of sight, then lets the glass run off. */
  through: (words: string, x: number, y: number, change: () => void) => void;
}
let pane: Glass | null = null;

/** The glass, or null where motion is not wanted. */
export const glass = (): Glass | null => pane;

export function initLeave(): void {
  const root = document.querySelector<HTMLElement>("[data-leave]");
  const drop = root?.querySelector<HTMLElement>("[data-leave-drop]");
  const ring = root?.querySelector<HTMLElement>("[data-leave-ring]");
  const body = root?.querySelector<HTMLElement>("[data-leave-body]");
  const line = root?.querySelector<SVGPathElement>("[data-leave-line]");
  const dots = [...(root?.querySelectorAll<SVGCircleElement>("[data-leave-dot]") ?? [])];
  const text = root?.querySelector<HTMLElement>("[data-leave-text]");
  const film = root?.querySelector<HTMLVideoElement>("[data-leave-film]");
  const last = root?.querySelector<HTMLImageElement>("[data-leave-end]");
  const arc = root?.querySelector<SVGEllipseElement>("[data-leave-arc]");
  if (!root || !drop || !ring || !body || !line || !text) return;
  if (!("showPopover" in root) || reducedMotion()) return;

  let timer = 0;
  let away = false; // the other site is open, the drop waits for the visitor to come back
  let busy = false;
  let at = { x: 0, y: 0, r: 1 };

  /** The sign at `t` seconds: a line from the middle out, its bend, then the dots one by one. */
  const sign = (t: number) => {
    const half = 40 * easeOut(span(t, 0.1, 0.38));
    const bend = t < 0.4 ? 0 : back(span(t, 0.4, 0.72));
    const y = 4 - 4 * bend;
    const f = (n: number) => n.toFixed(2);
    line.style.opacity = half ? "1" : "0";
    line.setAttribute("d", `M${f(-half)} ${f(y)} Q0 ${f(y + 44 * bend)} ${f(half)} ${f(y)}`);
    dots.forEach((dot, i) => {
      const from = 0.66 + i * 0.09;
      const k = t < from ? 0 : back(span(t, from, from + 0.16));
      dot.style.transform = `scale(${clamp(k, 0, 1.3).toFixed(3)})`;
    });
  };

  const spread = (open: boolean) => {
    const small = `circle(0px at ${at.x}px ${at.y}px)`;
    const full = `circle(${at.r}px at ${at.x}px ${at.y}px)`;
    const options = { duration: open ? 620 : 480, easing: EASE, fill: "both" as const };
    ring.animate(
      open
        ? [{ transform: "scale(0)" }, { transform: "scale(1)" }]
        : [{ transform: "scale(1)" }, { transform: "scale(0)" }],
      options,
    );
    return drop.animate(
      open ? [{ clipPath: small }, { clipPath: full }] : [{ clipPath: full }, { clipPath: small }],
      options,
    );
  };

  const close = () => {
    if (!busy) return;
    busy = false;
    away = false;
    clearTimeout(timer);
    body.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(0.9)" }], {
      duration: 220,
      easing: "ease-in",
      fill: "both",
    });
    const done = () => {
      if (busy) return;
      if (root.matches(":popover-open")) root.hidePopover();
      film?.pause();
      root.classList.remove("with-film", "lit", "arrived");
    };
    spread(false).finished.then(done, done);
  };

  const place = (x: number, y: number) => {
    at = { x, y, r: Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 12 };
    ring.style.cssText = `left:${x - at.r}px;top:${y - at.r}px;width:${2 * at.r}px;height:${2 * at.r}px`;
  };

  /** The drop spreads, the line draws itself and plays; then `go` runs. */
  const cover = (words: string, x: number, y: number, go: () => void, plays = false) => {
    busy = true;
    root.classList.toggle("with-film", plays);
    root.classList.remove("lit", "arrived");
    place(x, y);
    text.textContent = "";
    sign(0);
    root.showPopover();
    text.textContent = words;
    spread(true);
    body.getAnimations().forEach((a) => a.cancel());
    text.animate(
      [
        { opacity: 0, transform: "translateY(0.5rem)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 320, delay: plays ? FILM.name : 220, easing: EASE, fill: "both" },
    );
    if (plays && film) {
      film.currentTime = 0;
      body.firstElementChild?.animate(
        [
          { opacity: 0, transform: "scale(0.6)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 480, delay: 120, easing: "cubic-bezier(0.34, 1.5, 0.6, 1)", fill: "both" },
      );
      arc?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: FILM.until - FILM.from - 500,
        delay: FILM.from,
        easing: "cubic-bezier(0.5, 0.1, 0.3, 1)",
        fill: "both",
      });
      setTimeout(() => busy && void film.play().catch(() => {}), FILM.from);
      setTimeout(() => busy && root.classList.add("lit"), FILM.name);
      timer = window.setTimeout(go, FILM.until);
      return;
    }
    animate((t) => {
      sign(t);
      return busy && t < 1;
    });
    timer = window.setTimeout(go, OPEN_AFTER);
  };

  const leave = (url: URL, x: number, y: number) =>
    cover((root.dataset.text ?? "{name}").replace("{name}", nameOf(url)), x, y, () => {
      const tab = window.open(url.href, "_blank");
      if (!tab) {
        location.href = url.href;
        return;
      }
      tab.opener = null;
      away = true;
      // The tab opened in the background: no need to wait for a return.
      timer = window.setTimeout(
        () => document.visibilityState === "visible" && close(),
        BACKGROUND_TAB,
      );
    });

  const speak = (link: HTMLAnchorElement, x: number, y: number) => {
    const words = link.textContent?.trim() ?? "";
    const plays = link.dataset.langLink === "ru" && (film?.readyState ?? 0) > 2;
    cover(
      words,
      x,
      y,
      () => {
        remember("glass", { x, y, text: words, plays });
        location.href = link.href;
      },
      plays,
    );
  };

  // The film loads when somebody looks at the list of languages, not with the page.
  if (film) {
    const eye = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      eye.disconnect();
      film.preload = "auto";
      film.load();
      if (last) last.src = last.dataset.src ?? "";
    });
    document.querySelectorAll('[data-lang-link="ru"]').forEach((link) => eye.observe(link));
  }

  pane = {
    through: (words, x, y, change) => {
      if (busy) return;
      cover(words, x, y, () => {
        change();
        // Whatever has just opened on top: the glass goes over it again, then leaves.
        root.hidePopover();
        root.showPopover();
        timer = window.setTimeout(close, GLASS_AGAIN);
      });
    },
  };

  // Arrived in another language under the glass: once the letters are here, let it run off.
  // A note it cannot read stays, and restore.js takes the glass away by itself.
  const note = parsePoint(root.dataset.arrive);
  if (note) {
    delete root.dataset.arrive;
    busy = true;
    place(Math.min(note.x, innerWidth), Math.min(note.y, innerHeight));
    const start = performance.now();
    void document.fonts.ready.then(() =>
      setTimeout(close, Math.max(0, 420 - (performance.now() - start))),
    );
  }

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
    if (!link || link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    const language = link.matches("[data-lang-link]");
    if (!/^https?:$/.test(url.protocol) || (url.origin === location.origin && !language)) return;
    e.preventDefault();
    if (busy) return;
    // From the keyboard a click has no place: start from the middle of the link.
    const box = link.getBoundingClientRect();
    const keyboard = e.clientX === 0 && e.clientY === 0;
    const x = keyboard ? box.x + box.width / 2 : e.clientX;
    const y = keyboard ? box.y + box.height / 2 : e.clientY;
    if (language) speak(link, x, y);
    else leave(url, x, y);
  });

  // Back from the other site: the glass runs off.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && away) close();
  });
  addEventListener("pageshow", (e) => e.persisted && close());
  addEventListener("keydown", (e) => e.key === "Escape" && busy && !away && close());
}
