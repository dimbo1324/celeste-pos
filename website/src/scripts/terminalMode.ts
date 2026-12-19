/**
 * Opens and closes the terminal mode (see TerminalMode.astro). The model and the camera are asked
 * for only here: the model when the mode opens, the camera when the visitor presses "Pay with a
 * smile". Leaving the mode switches the camera off.
 */
import { glass } from "./leave";
import type { Camera } from "./smile";
import { Terminal } from "./terminal";

export function initTerminalMode(dialog: HTMLDialogElement): void {
  const screen = dialog.querySelector<HTMLElement>("[data-terminal]");
  const inner = dialog.querySelector<HTMLElement>("[data-tmode-in]");
  const video = dialog.querySelector<HTMLVideoElement>("[data-video]");
  const smile = dialog.querySelector<HTMLButtonElement>("[data-tmode-smile]");
  if (!screen || !inner || !video || !smile) return;
  const terminal = new Terminal(screen);
  let eyes: typeof import("./smile") | null = null;
  let camera: Camera | null = null;
  let opener: HTMLElement | null = null;

  terminal.camera = async () => {
    smile.hidden = true;
    try {
      eyes ??= await import("./smile");
      camera = new eyes.Camera(video);
      // Both at once: the question about the camera should not wait for the model.
      await Promise.all([camera.open(), eyes.prepare()]);
      return camera;
    } catch {
      // No camera, no permission or no model: the button answers for the smile.
      camera?.close();
      camera = null;
      smile.hidden = false;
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
    // The model starts on its way while the visitor types the amount.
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
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  addEventListener("pagehide", () => camera?.close());
}
