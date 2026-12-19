/** The menu: the floating bar once the page scrolls, the language list, the full-screen menu. */

export function initHeader(): void {
  const header = document.querySelector<HTMLElement>("[data-header]");
  if (!header) return;

  // The bar is glass: what lies under it decides whether its text is white or ink.
  const html = document.documentElement;
  const sections = [...document.querySelectorAll<HTMLElement>("[data-anchor]")];
  let tops: number[] = [];
  const measure = () => {
    tops = sections.map((el) => el.getBoundingClientRect().top + scrollY);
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

  let frame = 0;
  const update = () => {
    frame = 0;
    const bar = scrollY > 24;
    if (header.hasAttribute("data-bar") !== bar) header.toggleAttribute("data-bar", bar);
    const now = tone();
    if (header.dataset.tone !== now) header.dataset.tone = now;
  };
  const schedule = () => (frame ||= requestAnimationFrame(update));
  addEventListener("scroll", schedule, { passive: true });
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
