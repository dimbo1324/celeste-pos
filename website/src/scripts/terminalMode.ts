/**
 * Opens and closes the terminal mode (see TerminalMode.astro). The model and the camera are asked
 * for only here: the model when the mode opens, the camera when the visitor presses "Pay with a
 * smile". Leaving the mode switches the camera off. Who has paid gets a receipt with the line of the
 * smile (receipt.ts), to share, or a way to write to the author.
 */
import { parseJson } from "../lib/json";
import { glass } from "./leave";
import type { Camera } from "./smile";
import { Terminal } from "./terminal";

export function initTerminalMode(dialog: HTMLDialogElement): void {
  const screen = dialog.querySelector<HTMLElement>("[data-terminal]");
  const inner = dialog.querySelector<HTMLElement>("[data-tmode-in]");
  const video = dialog.querySelector<HTMLVideoElement>("[data-video]");
  const smile = dialog.querySelector<HTMLButtonElement>("[data-tmode-smile]");
  const card = dialog.querySelector<HTMLCanvasElement>("[data-card]");
  const share = dialog.querySelector<HTMLButtonElement>("[data-card-share]");
  if (!screen || !inner || !video || !smile || !card || !share) return;
  const terminal = new Terminal(screen);
  let eyes: typeof import("./smile") | null = null;
  let camera: Camera | null = null;
  let opener: HTMLElement | null = null;
  /** Bytes of the engine and the model, counted when the site was built. */
  const total = Number(dialog.dataset.bytes) || 1;

  // ---- the receipt ----
  const words = parseJson<Record<string, string>>(card.dataset.words, {});
  const address = new URL(card.dataset.address ?? "/", location.href);
  let receipt: File | null = null;
  const canShare = () => Boolean(receipt && navigator.canShare?.({ files: [receipt] }));
  terminal.onPaid = async (paid) => {
    receipt = null;
    const { drawReceipt } = await import("./receipt");
    const root = getComputedStyle(document.documentElement);
    await drawReceipt(card, {
      ...paid,
      words: words as Parameters<typeof drawReceipt>[1]["words"],
      address: `${address.host}${address.pathname}`.replace(/\/$/, ""),
      fonts: {
        text: getComputedStyle(screen).fontFamily,
        mono: root.getPropertyValue("--font-mono"),
      },
      rtl: document.documentElement.dir === "rtl",
    });
    // Made ready now: a browser shares only what it has at the moment of the press.
    const blob = await new Promise<Blob | null>((done) => card.toBlob(done, "image/png"));
    if (!blob) return;
    receipt = new File([blob], "celeste-pos-smile.png", { type: "image/png" });
    share.textContent = (canShare() ? words.share : words.save) ?? "";
  };
  share.addEventListener("click", () => {
    if (!receipt) return;
    if (canShare()) {
      const told = { files: [receipt], text: words.text ?? "", url: address.href };
      return void navigator.share(told).catch(() => {});
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(receipt);
    link.download = receipt.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  });

  // ---- the screen does not go dark while somebody looks into the camera ----
  let awake: WakeLockSentinel | null = null;
  const stayAwake = async () => {
    if (!dialog.open || document.visibilityState !== "visible") return;
    awake = (await navigator.wakeLock?.request("screen").catch(() => null)) ?? null;
  };
  document.addEventListener("visibilitychange", () => void stayAwake());

  // The button answers for the smile where there is no camera, and only when the smile is due.
  let blind = false;
  terminal.onState = (state) => (smile.hidden = !blind || state !== "smile");

  terminal.camera = async () => {
    blind = false;
    try {
      eyes ??= await import("./smile");
      camera = new eyes.Camera(video);
      eyes.onLoaded((bytes) => terminal.loading(Math.min(1, bytes / total)));
      // Both at once: the question about the camera should not wait for the model.
      await Promise.all([camera.open(), eyes.prepare()]);
      eyes.onLoaded(null);
      terminal.loading(1);
      return camera;
    } catch {
      eyes?.onLoaded(null);
      terminal.loading(1);
      // No camera, no permission or no model: the button answers for the smile.
      camera?.close();
      camera = null;
      blind = true;
      return null;
    }
  };
  smile.addEventListener("click", () => terminal.reply(true));

  const open = () => {
    terminal.reset();
    smile.hidden = true;
    dialog.showModal();
    if (matchMedia("(pointer: coarse)").matches)
      inner.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
    void stayAwake();
    // The model starts on its way while the visitor types the amount, unless every megabyte counts.
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    void import("./smile")
      .then((m) => {
        eyes = m;
        return m.prepare();
      })
      .catch(() => {});
  };

  const close = () => {
    terminal.reset();
    camera?.close();
    camera = null;
    void awake?.release();
    awake = null;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    dialog.close();
    opener?.focus({ preventScroll: true });
  };

  document.addEventListener("click", (e) => {
    const button = (e.target as Element | null)?.closest<HTMLElement>("[data-open-terminal]");
    if (!button) return;
    e.preventDefault();
    opener = button;
    const cover = glass();
    if (!cover) return open();
    const box = button.getBoundingClientRect();
    cover.through(
      dialog.dataset.name ?? "",
      e.clientX || box.x + box.width / 2,
      e.clientY || box.y + box.height / 2,
      open,
    );
  });
  dialog.querySelector("[data-tmode-close]")?.addEventListener("click", close);
  // The same press then opens the form (form.ts).
  dialog.querySelector("[data-open-form]")?.addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  addEventListener("pagehide", () => camera?.close());
}
