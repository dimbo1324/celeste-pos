/** Every page: theme, menu, language links, lines drawn by the scroll. The home page wakes its scenes. */
import { initBar } from "./bar";
import { initCalm } from "./calm";
import { initDraw } from "./draw";
import { initForms } from "./form";
import { initGallery } from "./gallery";
import { initGlass } from "./glass";
import { initHeader } from "./header";
import { initHero } from "./hero";
import { initHow } from "./how";
import { initInside } from "./inside";
import { initJournal } from "./journal";
import { initLangLinks } from "./lang";
import { initLangs } from "./langs";
import { initLeave } from "./leave";
import { initLost } from "./lost";
import { initMe } from "./me";
import { initMorph } from "./morph";
import { initReveal } from "./reveal";
import { initScrollLine } from "./scrollline";
import { initSecurity } from "./security";
import { initStack } from "./stack";
import { initDemo } from "./terminal";
import { initTerminalMode } from "./terminalMode";
import { initTheme } from "./theme";
import { initVideo } from "./video";
import { initWalk } from "./walk";

/** Runs one part of the page; if it fails, the others still run and the console says which. */
function run(name: string, init: () => void): void {
  try {
    init();
  } catch (error) {
    console.error(`Celeste POS: ${name} did not start`, error);
  }
}

run("theme", initTheme);
run("header", initHeader);
run("language links", initLangLinks);
run("glass", initGlass);
run("lines", initDraw);
run("reveal", initReveal);
run("forms", initForms);
run("leave", initLeave);
run("calm", initCalm);
run("browser bar", initBar);

const scenes: [string, (el: HTMLElement) => void][] = [
  // Not just [data-hero]: <html> carries data-hero="day" once the visitor has smiled.
  ["section[data-hero]", initHero],
  ["[data-steps]", initWalk],
  ["[data-langs]", initLangs],
  ["#video", initVideo],
  ["[data-stack]", initStack],
  ["[data-me]", initMe],
  ["[data-gallery]", initGallery],
  ["[data-how]", initHow],
  ["[data-gates]", initSecurity],
  ["[data-morph]", initMorph],
  ["[data-braid]", initInside],
  ["[data-journal]", initJournal],
  ["[data-sline]", initScrollLine],
  ["[data-demo]", initDemo],
  ["[data-tmode]", initTerminalMode],
  ["[data-lost]", initLost],
];
for (const [selector, init] of scenes) {
  const el = document.querySelector<HTMLElement>(selector);
  if (el) run(selector, () => init(el));
}
