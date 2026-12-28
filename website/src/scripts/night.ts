/**
 * Which parts of the page are dark whatever the theme. What floats over them, the menu and the glass of
 * a farewell, takes its own colours from here.
 */
const html = document.documentElement;

/** The first screen is night until somebody has paid with a smile; the others say it themselves. */
export const isNight = (part: HTMLElement): boolean =>
  part.id === "top" ? html.dataset.top === "night" : "night" in part.dataset;

/** Whether it is dark at the height `y` of the screen. */
export function nightAt(y: number): boolean {
  if (html.dataset.theme === "dark") return true;
  // The form or the menu of a phone lies over the page then, and it is as light as the theme.
  if (document.querySelector("dialog[open], [popover]:popover-open")) return false;
  let under: HTMLElement | undefined;
  for (const part of document.querySelectorAll<HTMLElement>("[data-anchor]"))
    if (part.getBoundingClientRect().top <= y) under = part;
  return under ? isNight(under) : false;
}
