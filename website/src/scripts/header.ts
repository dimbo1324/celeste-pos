/** The menu: the floating bar once the page scrolls, the language list, the full-screen menu. On a
 * phone the bar leaves while the page is read downwards and comes back with the first move up. */

import { clamp } from "./motion";

/** px of a part that changes with the theme that must show before the theme toggle comes back. */
const SLIVER = 24;
/** Where the phone layout of the menu ends, as in Header.astro. */
const NARROW = "(max-width: 74.99rem)";
/** px of a move that count: a resting finger trembles. */
const MOVE = 10;
/** The menu is in use: by a keyboard, or with its list of languages open. */
const IN_USE = ":focus-visible, details[open]";

export function initHeader(): void {
  const header = document.querySelector<HTMLElement>("[data-header]");
  if (!header) return;

  // The bar is glass: what lies under it decides whether its text is white or ink.
  const html = document.documentElement;
  const sections = [...document.querySelectorAll<HTMLElement>("[data-anchor]")];
  let tops: number[] = [];
  let heights: number[] = [];
  const measure = () => {
    const boxes = sections.map((el) => el.getBoundingClientRect());
    tops = boxes.map((r) => r.top + scrollY);
    heights = boxes.map((r) => r.height);
  };
  const tone = (): "light" | "dark" => {
    if (html.dataset.theme === "dark") return "dark";
    let under: HTMLElement | undefined;
    sections.forEach((el, i) => {
      if ((tops[i] ?? Infinity) <= scrollY + 8) under = el;
    });
    if (!under) return "light";
    const night = under.id === "top" ? html.dataset.top === "night" : "night" in under.dataset;
    return night ? "dark" : "light";
  };

  // Some parts look the same in both themes (data-one-look; the first screen only while it is
  // night). While nothing else is on the screen the theme toggle would seem broken: it steps away,
  // and comes back as soon as a strip of a part that does change shows.
  const oneLook = (el: HTMLElement) =>
    el.dataset.oneLook === "night" ? html.dataset.top === "night" : "oneLook" in el.dataset;
  const themeShows = () =>
    sections.some((el, i) => {
      if (oneLook(el)) return false;
      const top = (tops[i] ?? 0) - scrollY;
      return top < innerHeight - SLIVER && top + (heights[i] ?? 0) > SLIVER;
    });

  // Reading on, nobody needs the menu: on a phone it would cover a tenth of the screen for nothing.
  const narrow = matchMedia(NARROW);
  let from = scrollY;
  const hide = () => {
    const y = clamp(scrollY, 0, html.scrollHeight - innerHeight);
    const top = y < innerHeight * 0.3;
    if (!narrow.matches || top || header.querySelector(IN_USE)) from = y;
    const away = header.hasAttribute("data-hidden");
    // The turning point: from there on a move of a few px decides.
    if (away ? y > from : y < from) from = y;
    if (!narrow.matches || top) header.removeAttribute("data-hidden");
    else if (Math.abs(y - from) > MOVE) {
      header.toggleAttribute("data-hidden", y > from);
      from = y;
    }
  };

  let frame = 0;
  const update = () => {
    frame = 0;
    hide();
    const bar = scrollY > 24;
    if (header.hasAttribute("data-bar") !== bar) header.toggleAttribute("data-bar", bar);
    const now = tone();
    if (header.dataset.tone !== now) header.dataset.tone = now;
    const same = !themeShows();
    if (header.hasAttribute("data-one-look") !== same)
      header.toggleAttribute("data-one-look", same);
    // From now on the toggle fades; the first look sets it at once.
    if (!header.hasAttribute("data-looked"))
      requestAnimationFrame(() => header.setAttribute("data-looked", ""));
  };
  const schedule = () => (frame ||= requestAnimationFrame(update));
  addEventListener("scroll", schedule, { passive: true });
  // Whoever goes through the page with a keyboard sees where it is.
  header.addEventListener("focusin", () => header.removeAttribute("data-hidden"));
  addEventListener("resize", schedule);
  new ResizeObserver(() => {
    measure();
    schedule();
  }).observe(document.body);
  measure();
  new MutationObserver(update).observe(html, {
    attributes: true,
    attributeFilter: ["data-theme", "data-top"],
  });
  update();

  // The language list closes on a click elsewhere and on Escape.
  const lang = header.querySelector<HTMLDetailsElement>("[data-lang-menu]");
  if (lang) {
    document.addEventListener("click", (e) => {
      if (lang.open && !lang.contains(e.target as Node)) lang.open = false;
    });
    lang.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lang.open) {
        lang.open = false;
        lang.querySelector("summary")?.focus();
      }
    });
  }

  // The full-screen menu (a popover): focus goes into it, and back to the button when it closes.
  const menu = header.querySelector<HTMLElement>("[data-menu]");
  const opener = header.querySelector<HTMLButtonElement>(".menu-button");
  menu?.addEventListener("toggle", (e) => {
    const state = (e as ToggleEvent).newState;
    if (state === "open") menu.querySelector<HTMLElement>(".menu-nav a")?.focus();
    else opener?.focus({ preventScroll: true });
  });
  // A wide screen has the full menu row: never leave the overlay open there.
  matchMedia("(min-width: 75rem)").addEventListener("change", (e) => {
    if (e.matches && menu?.matches(":popover-open")) menu.hidePopover();
  });
}
