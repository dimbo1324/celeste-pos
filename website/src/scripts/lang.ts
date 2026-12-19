/**
 * The language switch leads to the same page in the other language and keeps the place: before
 * leaving, the page notes which section is at the top and how far into it; the new page scrolls
 * there (see `restore.js`) and its headings slide in from below.
 */
import { reducedMotion } from "./motion";

const KEY = "celeste-lang";

function anchor(): { id: string; ratio: number } | null {
  const sections = [...document.querySelectorAll<HTMLElement>("main [data-anchor]")];
  const probe = innerHeight * 0.25;
  let best: HTMLElement | null = null;
  for (const el of sections) if (el.getBoundingClientRect().top <= probe) best = el;
  if (!best) return null;
  const rect = best.getBoundingClientRect();
  return {
    id: best.id,
    ratio: Math.min(1, Math.max(0, (probe - rect.top) / Math.max(1, rect.height))),
  };
}

/** The drop of glass in the menu (LangMenu.astro): it runs to the language that is looked at. */
function initDrop(list: HTMLElement): void {
  const drop = list.querySelector<HTMLElement>("[data-lang-drop]");
  if (!drop) return;
  const go = (link: HTMLElement) => {
    const fresh = !drop.classList.contains("on");
    // It forms where it is needed; from there on it flows.
    if (fresh) drop.style.transition = "none";
    drop.style.width = `${link.offsetWidth}px`;
    drop.style.height = `${link.offsetHeight}px`;
    drop.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
    if (fresh) {
      void drop.offsetWidth;
      drop.style.transition = "";
      drop.classList.add("on");
    } else if (!reducedMotion()) {
      drop.animate([{ scale: "1 1" }, { scale: "0.94 1.16", offset: 0.35 }, { scale: "1 1" }], {
        duration: 460,
        easing: "ease-out",
      });
    }
  };
  const find = (e: Event) => (e.target as Element).closest<HTMLElement>("[data-lang-link]");
  let last: HTMLElement | null = null;
  const look = (link: HTMLElement | null) => {
    if (!link || link === last) return;
    last = link;
    go(link);
  };
  const leave = () => {
    if (drop.classList.contains("chosen")) return;
    last = null;
    drop.classList.remove("on");
  };
  list.addEventListener("pointerover", (e) => look(find(e)));
  list.addEventListener("pointerleave", leave);
  list.addEventListener("focusin", (e) => {
    const link = find(e);
    if (link?.matches(":focus-visible")) look(link);
  });
  list.addEventListener("focusout", leave);
}

export function initLangLinks(): void {
  document.querySelectorAll<HTMLElement>("[data-lang-drops]").forEach(initDrop);
  // Back from the history cache: nothing is chosen any more.
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document
      .querySelectorAll(".picked, .chosen")
      .forEach((el) => el.classList.remove("picked", "chosen", "on"));
  });
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-lang-link]")) {
    link.addEventListener("click", (e) => {
      if (link.getAttribute("aria-current")) {
        e.preventDefault();
        link.closest("details")?.removeAttribute("open");
        return;
      }
      link.classList.add("picked");
      link.closest("[data-lang-drops]")?.querySelector("[data-lang-drop]")?.classList.add("chosen");
      const place = anchor();
      try {
        sessionStorage.setItem(
          KEY,
          JSON.stringify({ path: link.pathname, scroll: scrollY, ...place }),
        );
      } catch {
        /* no storage: the new page opens at the top */
      }
    });
  }
}
