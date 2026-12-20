/**
 * The page of the terminal (`/pay/`) opens without a network too: once the camera's engine is here, the
 * page tells `public/sw.js` which files it is made of, and that keeps a copy of them. Only this page
 * has it: the rest of the site never goes through a worker.
 */
import { builtFiles } from "../lib/built";

let asked = false;

export async function keep(root: HTMLElement): Promise<void> {
  const worker = navigator.serviceWorker;
  if (asked || !worker || !import.meta.env.PROD) return;
  asked = true;
  try {
    // What comes only later: the receipt, and the letters of everything the terminal may say.
    const { fontFamily } = getComputedStyle(root);
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-mono");
    const words = root.outerHTML;
    await Promise.all([
      import("./receipt"),
      document.fonts.load(`500 1rem ${fontFamily}`, words),
      document.fonts.load(`500 1rem ${mono}`, words),
    ]);
    await worker.register("/sw.js", { scope: location.pathname });
    const loaded = performance.getEntriesByType("resource").map((entry) => entry.name);
    (await worker.ready).active?.postMessage(builtFiles(loaded, location.origin));
  } catch {
    asked = false; // no copy: with a network the page is the same
  }
}
