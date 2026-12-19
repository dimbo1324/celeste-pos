/**
 * Light and dark. The first visit follows the system; a click remembers the choice. The page
 * simply switches; only the toggle itself plays its little sunset (ThemeToggle.astro).
 */

type Theme = "light" | "dark";
const KEY = "celeste-theme";

export function initTheme(): void {
  const html = document.documentElement;
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")];
  const current = (): Theme => (html.dataset.theme === "dark" ? "dark" : "light");

  const label = () => {
    const dark = current() === "dark";
    for (const b of buttons)
      b.setAttribute("aria-label", (dark ? b.dataset.labelLight : b.dataset.labelDark) ?? "");
  };

  // The wheel of the toggle never turns back: every change adds half a turn.
  let turn = current() === "dark" ? 180 : 0;

  const set = (theme: Theme, remember: boolean) => {
    if (theme !== current()) turn += 180;
    html.dataset.theme = theme;
    for (const b of buttons) b.style.setProperty("--turn", `${turn}deg`);
    if (remember) {
      try {
        localStorage.setItem(KEY, theme);
      } catch {
        /* the choice lasts for this page only */
      }
    }
    label();
  };

  // The pressed toggle plays its dusk once; the page changes at once, with no scene over it.
  const DUSK = 1050; // ms, as long as the turn of the wheel
  const toggle = (e: Event) => {
    const button = e.currentTarget as HTMLElement;
    // For one frame nothing on the page fades from one look to the other.
    html.classList.add("theme-switch");
    set(current() === "dark" ? "light" : "dark", true);
    requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove("theme-switch")));
    button.classList.remove("turning");
    void button.offsetWidth;
    button.classList.add("turning");
    clearTimeout(Number(button.dataset.dusk));
    button.dataset.dusk = String(setTimeout(() => button.classList.remove("turning"), DUSK));
  };

  for (const b of buttons) b.addEventListener("click", toggle);

  // Follow the system until the visitor chooses.
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    let chosen: string | null = null;
    try {
      chosen = localStorage.getItem(KEY);
    } catch {
      /* no storage: keep following */
    }
    if (!chosen) set(e.matches ? "dark" : "light", false);
  });

  label();
}
