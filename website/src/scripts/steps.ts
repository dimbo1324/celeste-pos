/**
 * The form on a phone asks one thing at a time (see ContactForm.astro): the topic, the name, where to
 * write back, the message. The same fields, checks and draft as on a computer; here is only what
 * leads from one question to the next: the coin in the dock, the "next" key of the keyboard, the way
 * back, the buttons that bring the optional fields, the line at the top that grows into a smile.
 *
 * It also tells the page how much of it the keyboard covers (`--kb`), so the dock with the smiley
 * stands on the edge of the keyboard. No browser does that for all phones: an iPhone knows only the
 * part of the page that is left (the visual viewport).
 */
import { PHONE, type Mate } from "./mate";
import { recall, remember } from "./memory";
import { animate, back as overshoot, clamp, lerp, reducedMotion } from "./motion";

const LAST = 4;
/** px at the bottom of the screen that are more than the bars of a browser: a keyboard. */
const KEYBOARD = 90;
/** px of the screen left by the keyboard under which the question steps back. */
const TIGHT = 430;

export interface Steps {
  /** Shows the question an element belongs to. */
  reveal: (el: Element) => void;
  /** One question back; false when there is none, or no questions at all (a computer). */
  back: () => boolean;
  /** Something was written or chosen. */
  refresh: () => void;
  /** Starts again with the first question. */
  reset: () => void;
}

interface Host {
  root: HTMLElement;
  form: HTMLFormElement;
  scroller: HTMLElement | null;
  fields: readonly HTMLElement[];
  check: (field: HTMLElement) => boolean;
  /** Checks a field and shows what is wrong with it. */
  mark: (field: HTMLElement) => boolean;
  mate: Mate | null;
}

export function makeSteps({ root, form, scroller, fields, check, mark, mate }: Host): Steps {
  const phone = matchMedia(PHONE);
  const coin = root.querySelector<HTMLButtonElement>("[data-cf-next]");
  const prev = root.querySelector<HTMLButtonElement>("[data-cf-prev]");
  const way = root.querySelector<SVGPathElement>("[data-cf-way]");
  const where = root.querySelector<HTMLElement>("[data-cf-at]");
  const dock = root.querySelector<HTMLElement>("[data-cf-dock]");
  const reduce = reducedMotion();
  const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
  const rtl = document.documentElement.dir === "rtl";
  let at = 1;

  const partOf = (el: Element) =>
    Number(el.closest<HTMLElement>("[data-part]")?.dataset.part ?? at);
  const seen = (el: Element) => (el as HTMLElement).offsetParent !== null;
  /** The text fields of the question, from top to bottom as they are seen. */
  const inputs = () =>
    [
      ...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        ".field input:not([type=checkbox]), textarea",
      ),
    ]
      .filter((i) => partOf(i) === at && seen(i))
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

  // ---- the line at the top: flat at first, a smile as wide as the way at the end ----
  let drawn = 0;
  let halt: (() => void) | null = null;
  const draw = (k: number) => {
    const end = 4 + 192 * k;
    way?.setAttribute("d", `M4 7 Q${(4 + end) / 2} ${(7 + 26 * k).toFixed(1)} ${end.toFixed(1)} 7`);
  };
  const progress = () => {
    const to = at / LAST;
    const from = drawn;
    halt?.();
    drawn = to;
    if (reduce || from === to) return draw(to);
    halt = animate((t) => {
      draw(lerp(from, to, overshoot(clamp(t / 0.55))));
      return t < 0.55;
    });
  };

  // ---- the question is answered: the coin lights up ----
  const refresh = () => {
    for (const field of fields) {
      if (!("extra" in field.dataset)) continue;
      const filled = Boolean(field.querySelector("input")?.value.trim());
      if (filled) bring(field);
    }
    const ok = fields.filter((f) => partOf(f) === at).every(check);
    root.toggleAttribute("data-answered", ok);
  };

  /** An optional field comes out, and its button goes. */
  function bring(field: HTMLElement): void {
    field.classList.add("shown");
    const button = root.querySelector<HTMLElement>(`[data-cf-extra="${field.dataset.field}"]`);
    if (button) button.hidden = true;
  }

  // ---- from one question to another ----
  /** The top of the form comes back into sight: each question starts there. */
  const rewind = () => {
    if (scroller) {
      scroller.scrollTop = 0;
      return;
    }
    const top = root.getBoundingClientRect().top;
    // Going up, the menu of the page comes down over the form: leave room for it.
    const room = top < 0 ? 92 : 16;
    if (top < 0 || top > innerHeight * 0.4)
      scrollTo({ top: scrollY + top - room, behavior: reduce ? "instant" : "smooth" });
  };

  const show = (n: number, focus = true) => {
    const to = clamp(n, 1, LAST);
    const dir = (to > at ? 1 : -1) * (rtl ? -1 : 1);
    const moved = to !== at;
    at = to;
    root.dataset.step = String(at);
    remember("step", at > 1 ? at : null);
    if (where)
      where.textContent = (where.dataset.text ?? "")
        .replace("{n}", String(at))
        .replace("{all}", String(LAST));
    progress();
    refresh();
    if (!phone.matches || !moved) return;
    rewind();
    if (!reduce)
      for (const part of root.querySelectorAll<HTMLElement>(`[data-part="${at}"]`))
        part.animate(
          [
            { opacity: 0, transform: `translateX(${dir * 3.5}rem)` },
            { opacity: 1, transform: "none" },
          ],
          { duration: 420, easing },
        );
    if (!focus) return;
    const open = inputs();
    (open.find((i) => !i.value.trim()) ?? open[0])?.focus({ preventScroll: true });
  };

  const forward = () => {
    const bad = fields.filter((f) => partOf(f) === at && seen(f)).filter((f) => !mark(f));
    if (!bad.length) return show(at + 1);
    bad[0]?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
    mate?.missed();
    if (!reduce)
      coin?.animate(
        [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 380, easing: "ease-out" },
      );
  };

  const back = () => {
    if (!phone.matches || at === 1 || form.hidden) return false;
    show(at - 1, false);
    return true;
  };

  // The finger goes to the coin and the keyboard stays: the field in use keeps the focus until the
  // next one takes it.
  for (const button of [coin, prev]) {
    button?.addEventListener("mousedown", (e) => e.preventDefault());
  }
  coin?.addEventListener("click", forward);
  prev?.addEventListener("click", back);

  // A topic is chosen with one touch, and the next question is there, in the same breath: an iPhone
  // brings up its keyboard only then. The arrows of a keyboard just look through the topics.
  let touched = 0;
  for (const chip of form.querySelectorAll<HTMLElement>(".chip")) {
    chip.addEventListener("pointerup", (e) => (touched = e.timeStamp));
    chip.querySelector("input")?.addEventListener("click", (e) => {
      if (phone.matches && at === 1 && touched && e.timeStamp - touched < 900) forward();
    });
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-cf-extra]")) {
    button.addEventListener("mousedown", (e) => e.preventDefault());
    button.addEventListener("click", () => {
      const field = fields.find((f) => f.dataset.field === button.dataset.cfExtra);
      if (!field) return;
      bring(field);
      field.querySelector("input")?.focus({ preventScroll: true });
      field.animate(reduce ? [] : [{ opacity: 0, transform: "translateY(0.75rem)" }, {}], {
        duration: 320,
        easing,
      });
      uncover();
    });
  }

  form.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing || !phone.matches) return;
    if (!(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    const open = inputs();
    const next = open[open.indexOf(e.target) + 1];
    if (next) next.focus();
    else if (at < LAST) forward();
  });

  // ---- the keyboard ----
  const eye = window.visualViewport;
  /** The field in use stands between the top and the dock, not behind either. */
  function uncover(): void {
    const active = document.activeElement;
    if (!phone.matches || !dock || !active?.matches("input, textarea") || !root.contains(active))
      return;
    const box = (active.closest(".field") ?? active).getBoundingClientRect();
    const floor = dock.getBoundingClientRect().top + 2;
    const roof = (eye?.offsetTop ?? 0) + (scroller ? 52 : 12);
    const by = box.bottom > floor ? Math.min(box.bottom - floor, box.top - roof) : 0;
    const shift = by || (box.top < roof ? box.top - roof : 0);
    if (Math.abs(shift) > 2) (scroller ?? window).scrollBy({ top: shift, behavior: "instant" });
  }

  const sheet = scroller?.closest("dialog");
  /** Where the form ends on the screen: its place in the layout. A sheet that is just coming up, or is
   * held by a finger, is seen lower than that, and that is no keyboard. */
  const floor = () =>
    sheet
      ? sheet.offsetTop + sheet.offsetHeight
      : Math.max(innerHeight, document.documentElement.clientHeight);
  let covered = 0;
  const cover = () => {
    if (!eye || !dock) return;
    // A page zoomed in with two fingers is no keyboard.
    if (eye.scale > 1.05) return;
    const under = phone.matches ? floor() - eye.offsetTop - eye.height : 0;
    const kb = under > KEYBOARD ? Math.round(under) : 0;
    root.toggleAttribute("data-tight", kb > 0 && eye.height < TIGHT);
    if (Math.abs(kb - covered) < 2) return;
    covered = kb;
    const before = dock.getBoundingClientRect().top;
    root.style.setProperty("--kb", `${kb}px`);
    const from = before - dock.getBoundingClientRect().top;
    // The smiley hops onto the edge of the keyboard, and down again when it goes.
    if (!reduce && Math.abs(from) > 8)
      dock.animate([{ transform: `translateY(${from}px)` }, { transform: "none" }], {
        duration: 420,
        easing: "cubic-bezier(0.34, 1.35, 0.5, 1)",
      });
    uncover();
  };
  eye?.addEventListener("resize", cover);
  eye?.addEventListener("scroll", cover);
  form.addEventListener("focusin", () => setTimeout(uncover, 60));
  phone.addEventListener("change", () => {
    cover();
    refresh();
  });

  // ---- start: where the visitor was, when there is a draft to go on with ----
  for (const field of fields) if (field.querySelector("input")?.value) refresh();
  const saved = recall<number>("step");
  drawn = 0;
  if (saved && phone.matches) at = clamp(saved, 1, LAST);
  show(at, false);

  return {
    reveal: (el) => {
      if (phone.matches) show(partOf(el), false);
    },
    back,
    refresh,
    reset: () => show(1, false),
  };
}
