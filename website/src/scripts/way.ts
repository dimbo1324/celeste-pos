/**
 * The way into the terminal for others and for later: a QR code of its page for another phone, and a place
 * among the applications of this one, where the browser offers that.
 */

/** Chrome's offer to install the page; the standard types do not have it. */
interface InstallOffer extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Draws the code of `address` wherever the terminal shows it. */
export async function drawWay(root: HTMLElement, address: URL, spoken: string): Promise<void> {
  const codes = root.querySelectorAll("[data-way-code]");
  const { qr, qrPath } = await import("../lib/qr");
  const code = qr(address.href);
  const size = code.length + 8; // four modules of white on every side
  const path = qrPath(code);
  for (const svg of codes) {
    svg.setAttribute("viewBox", `-4 -4 ${size} ${size}`);
    svg.querySelector("path")?.setAttribute("d", path);
  }
  const line = root.querySelector("[data-way-address]");
  if (line) line.textContent = spoken;
}

/** The button comes only with the browser's offer, and goes once it is taken. */
export function initInstall(button: HTMLButtonElement | null): void {
  if (!button) return;
  let offer: InstallOffer | null = null;
  const show = (next: InstallOffer | null) => {
    offer = next;
    button.hidden = !next;
  };
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // no bar of the browser's own over the page
    show(e as InstallOffer);
  });
  addEventListener("appinstalled", () => show(null));
  // An offer can be used once; after a "no" the browser makes another when it sees fit.
  button.addEventListener("click", () => {
    const now = offer;
    show(null);
    void now?.prompt().catch(() => {});
  });
}
