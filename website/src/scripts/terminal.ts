/**
 * The terminal (see components/terminal). One payment is always the same walk: amount → look at
 * the camera → a calm face → a smile → checking → paid, or no smile → not charged. What answers
 * for the smile depends on the host:
 * - "drawn": the visitor pulls the line on the screen down, or presses the button beside it;
 * - "auto": it plays itself, over and over, while it is on screen (the cover of the video);
 * - "camera": a real camera and a real smile, in the terminal mode (`terminalMode.ts`).
 * Nothing is paid and nothing is sent.
 */
import { parseJson } from "../lib/json";
import { type SmileLine, drawnLine } from "../lib/smile-line";
import { buzz } from "./buzz";
import { leadTo } from "./glide";
import { makeGuide } from "./guide";
import { animate, back, clamp, lerp, reducedMotion } from "./motion";
import type { Camera } from "./smile";

/** The payment starts once the page has rested on the terminal this long. */
const REST_BEFORE = 350; // ms

export type State = "entry" | "look" | "smile" | "check" | "paid" | "refused";
type Say = Record<string, string>;

const LIMIT = 10; // seconds to smile
const MOST = 9_999_99; // cents

export class Terminal {
  readonly root: HTMLElement;
  readonly mode: string;
  /** Set by the terminal mode: opens the camera, or says there is none. */
  camera: (() => Promise<Camera | null>) | null = null;
  onState: ((state: State) => void) | null = null;
  /** Set by the terminal mode: what goes on the receipt. */
  onPaid: ((paid: { sum: string; when: string; line: SmileLine }) => void) | null = null;

  private readonly say: Say;
  private readonly money: Intl.NumberFormat;
  private readonly line: SVGPathElement | null;
  private readonly ring: SVGEllipseElement | null;
  private cents = 500;
  private fresh = true;
  private run = 0;
  private bent = 0;
  /** The lines of the mouth while the smile held. */
  private smiles: SmileLine[] = [];
  private answer: ((smiled: boolean) => void) | null = null;
  private halt: (() => void) | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.mode = root.dataset.terminal ?? "drawn";
    this.say = parseJson<Say>(root.dataset.say, {});
    this.money = new Intl.NumberFormat(root.dataset.locale, {
      style: "currency",
      currency: "USD",
      currencyDisplay: "narrowSymbol",
    });
    this.line = root.querySelector("[data-sign-line]");
    this.ring = root.querySelector("[data-ring]");
    for (const key of this.all("[data-key]"))
      key.addEventListener("click", () => this.press(key.dataset.key ?? ""));
    this.one("[data-charge]")?.addEventListener("click", () => void this.pay());
    for (const b of this.all("[data-again]")) b.addEventListener("click", () => this.reset());
    this.one("[data-retry]")?.addEventListener("click", () => void this.pay());
    if (this.mode === "drawn") this.pull();
    if (this.mode !== "auto") this.show();
  }

  private one(sel: string) {
    return this.root.querySelector<HTMLElement>(sel);
  }

  private all(sel: string) {
    return [...this.root.querySelectorAll<HTMLElement>(sel)];
  }

  get state(): State {
    return this.root.dataset.state as State;
  }

  private to(state: State, words?: string, hint?: string) {
    this.root.dataset.state = state;
    const line = this.one("[data-say-line]");
    if (line && words) line.textContent = this.say[words] ?? "";
    const small = this.one("[data-hint-line]");
    if (small && words) small.textContent = this.say[hint ?? `${words}Hint`] ?? "";
    if (this.mode !== "auto" && state === "paid") buzz("yes");
    if (this.mode !== "auto" && state === "refused") buzz("no");
    this.onState?.(state);
  }

  private show() {
    const text = this.money.format(this.cents / 100);
    for (const el of this.all("[data-amount], [data-total]")) el.textContent = text;
    const slip = this.root.closest("[data-device]")?.querySelector("[data-slip-sum]");
    if (slip) slip.textContent = text;
    const go = this.one("[data-charge]") as HTMLButtonElement | null;
    if (go) go.disabled = this.cents === 0;
  }

  /** The keys work like on a real terminal: digits come in from the right, cents first. */
  press(key: string) {
    if (this.state !== "entry") return;
    if (key === "erase") this.cents = this.fresh ? 0 : Math.floor(this.cents / 10);
    else {
      const was = this.fresh ? 0 : this.cents;
      const next = Number(`${was}${key}`);
      if (next <= MOST) this.cents = next;
    }
    this.fresh = false;
    if (this.mode !== "auto") buzz("tick");
    this.show();
  }

  set(cents: number) {
    this.cents = cents;
    this.fresh = true;
    this.show();
  }

  /** The camera is still on its way: the oval fills with the sun as it comes. `share` is 0..1. */
  loading(share: number) {
    const on = this.state === "look" && share < 1;
    this.root.classList.toggle("loading", on);
    if (this.state !== "look") return;
    this.ring?.style.setProperty("stroke-dashoffset", (on ? 1 - share : 0).toFixed(3));
    const hint = this.one("[data-hint-line]");
    const part = new Intl.NumberFormat(this.root.dataset.locale, { style: "percent" });
    if (hint && on) hint.textContent = `${this.say.loading ?? ""} · ${part.format(share)}`;
  }

  private check(i: number, ok: boolean) {
    this.one(`[data-check="${i}"]`)?.classList.toggle("ok", ok);
  }

  /** 0: a straight line, 1: a smile. */
  bend(k: number) {
    this.bent = k;
    const y = 18 - 9 * k;
    this.line?.setAttribute(
      "d",
      `M-34 ${y.toFixed(1)} Q0 ${(18 + 36 * k).toFixed(1)} 34 ${y.toFixed(1)}`,
    );
  }

  private spring(to: number) {
    const from = this.bent;
    this.halt?.();
    if (reducedMotion()) return this.bend(to);
    this.halt = animate((t) => {
      this.bend(lerp(from, to, back(clamp(t / 0.45))));
      return t < 0.45;
    });
  }

  /** The smile came (or did not): used by the buttons, the pull and the camera. */
  reply(smiled: boolean) {
    if (this.state !== "smile") return;
    const { answer } = this;
    this.answer = null;
    answer?.(smiled);
  }

  reset() {
    this.run++;
    this.answer = null;
    this.halt?.();
    this.root.classList.remove("good", "seen", "loading");
    this.set(500);
    this.to("entry");
  }

  private waitForSmile(run: number): Promise<boolean> {
    return new Promise((resolve) => {
      this.answer = resolve;
      animate((t) => {
        if (run !== this.run || !this.answer) return false;
        this.ring?.setAttribute("stroke-dashoffset", (t / LIMIT).toFixed(4));
        this.ring?.style.setProperty("stroke-dashoffset", (t / LIMIT).toFixed(4));
        if (t < LIMIT) return true;
        this.reply(false);
        return false;
      });
    });
  }

  async pay(): Promise<void> {
    if (this.cents === 0) return;
    const run = ++this.run;
    const here = () => run === this.run;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    this.root.classList.remove("good", "seen", "loading");
    this.smiles = [];
    for (let i = 0; i < 4; i++) this.check(i, false);
    this.bend(0);
    this.ring?.style.setProperty("stroke-dashoffset", "0");
    this.to("look", "look", this.camera ? "loading" : undefined);

    const camera = this.camera ? await this.camera() : null;
    if (!here()) return camera?.close();
    if (camera) {
      const calm = await this.meet(camera, here);
      if (!here() || !calm) return camera.close();
    } else {
      for (const [i, ms] of [650, 450, 600].entries()) {
        await wait(ms);
        if (!here()) return;
        this.check(i, true);
      }
      await wait(350);
      if (!here()) return;
    }

    this.to(
      "smile",
      "smile",
      camera ? "smileHintCamera" : this.mode === "camera" ? "smileHintNone" : undefined,
    );
    const asked = this.waitForSmile(run);
    if (this.mode === "auto") {
      void wait(650).then(() => here() && this.spring(1));
      void wait(1200).then(() => here() && this.reply(true));
    }
    if (camera) void this.watch(camera, here);
    const smiled = await asked;
    if (!here()) return camera?.close();
    if (!smiled) {
      camera?.close();
      return this.to("refused");
    }
    if (!camera) this.spring(1);
    this.ring?.style.setProperty("stroke-dashoffset", "0");
    this.root.classList.add("good");
    this.check(3, true);
    await wait(450);
    if (!here()) return camera?.close();
    this.to("check", "check");
    await wait(1250);
    camera?.close();
    if (!here()) return;
    const when = new Intl.DateTimeFormat(this.root.dataset.locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date());
    const small = this.one("[data-when]");
    if (small) small.textContent = when;
    const slip = this.root.closest("[data-device]")?.querySelector("[data-slip-when]");
    if (slip) slip.textContent = when;
    const sum = this.money.format(this.cents / 100);
    this.onPaid?.({ sum, when, line: drawnLine(this.smiles) });
    this.to("paid");
  }

  // ---- a real face ----

  private base = 0;

  /** Waits for a face, close enough, in enough light, and calm. */
  private async meet(camera: Camera, here: () => boolean): Promise<boolean> {
    let calm = 0;
    let low = 1;
    const hint = this.one("[data-hint-line]");
    const tell = (key: string) => {
      const words = this.say[key] ?? "";
      if (hint && hint.textContent !== words) hint.textContent = words;
    };
    while (here()) {
      const seen = await camera.look();
      if (!here()) return false;
      if (seen) {
        this.root.classList.add("seen");
        const near = seen.size > 0.2;
        const lit = seen.light > 0.16;
        this.check(0, near);
        this.check(1, lit);
        if (!seen.size) tell("noFace");
        else if (!near) tell("closer");
        else if (!lit) tell("dark");
        else if (seen.smile > 0.42) tell("calm");
        else tell("lookHint");
        if (near && lit && seen.smile <= 0.42) {
          calm++;
          low = Math.min(low, seen.smile);
        } else calm = 0;
        if (calm >= 8) {
          this.base = low;
          this.check(2, true);
          return true;
        }
      }
      await new Promise((r) => setTimeout(r, 60));
    }
    return false;
  }

  /** Compares the face with its own calm one; a smile has to hold for a moment. */
  private async watch(camera: Camera, here: () => boolean): Promise<void> {
    let held = 0;
    let shown = 0;
    while (here() && this.state === "smile") {
      const seen = await camera.look();
      if (!here() || this.state !== "smile") return;
      const rise = seen?.size ? clamp((seen.smile - this.base) / 0.4) : 0;
      shown = lerp(shown, rise, 0.5);
      this.bend(shown);
      held = rise > 0.85 ? held + 1 : 0;
      if (held && seen?.mouth) this.smiles.push(seen.mouth);
      if (held >= 4) return this.reply(true);
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  // ---- a drawn face: pull the line ----

  private pull() {
    const stage = this.one("[data-stage]");
    if (!stage) return;
    let from: { y: number; k: number; id: number } | null = null;
    stage.addEventListener("pointerdown", (e) => {
      if (this.state !== "smile") return;
      e.preventDefault();
      this.halt?.();
      stage.setPointerCapture(e.pointerId);
      from = { y: e.clientY, k: this.bent, id: e.pointerId };
    });
    stage.addEventListener("pointermove", (e) => {
      if (!from || e.pointerId !== from.id) return;
      const reach = stage.clientHeight * 0.24;
      this.bend(clamp(from.k + (e.clientY - from.y) / reach, 0, 1.25));
    });
    const drop = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      if (this.bent > 0.6) this.reply(true);
      else this.spring(0);
    };
    stage.addEventListener("pointerup", drop);
    stage.addEventListener("pointercancel", drop);
  }

  // ---- plays itself ----

  /** Runs payment after payment while `on()` says so. */
  async loop(on: () => boolean): Promise<void> {
    const sums = ["500", "1250", "390", "2400"];
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; on(); i++) {
      this.reset();
      await wait(700);
      for (const digit of sums[i % sums.length] ?? "") {
        if (!on()) return;
        const key = this.one(`[data-key="${digit}"]`);
        key?.classList.add("down");
        this.press(digit);
        await wait(230);
        key?.classList.remove("down");
      }
      await wait(500);
      if (!on()) return;
      await this.pay();
      await wait(3600);
    }
  }
}

/**
 * On a phone the terminal fills the window, so the page leads the visitor: down to the buttons under
 * the terminal when it is time to smile, up to the receipt when it comes out. Only as far as needed,
 * and only for somebody who is looking at the terminal.
 */
function lead(root: HTMLElement, state: State): void {
  const at = (sel: string) => root.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
  const device = at("[data-device]");
  const dock = at("[data-demo-dock]");
  const face = at("[data-stage]");
  const printer = at("[data-paper]");
  const verdict = at("[data-verdict]");
  // No height: a wide screen, where the buttons stand beside the terminal.
  if (!device || !dock?.height || !face || !printer || !verdict) return;
  if (device.bottom < 88 || device.top > innerHeight - 48) return;
  if (state === "smile") leadTo({ top: face.top, bottom: dock.bottom }, "bottom");
  if (state !== "paid") return;
  // The paper is still inside the printer: this is where its top will be.
  const slip = root.querySelector<HTMLElement>("[data-slip]")?.offsetHeight ?? 0;
  leadTo({ top: printer.bottom - slip, bottom: verdict.bottom }, "top");
}

/** The drawn terminal of "Try it yourself". */
export function initDemo(root: HTMLElement): void {
  const screen = root.querySelector<HTMLElement>("[data-terminal]");
  if (!screen) return;
  const terminal = new Terminal(screen);
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-demo-smile]")];
  const guide = makeGuide(root, () => terminal.reset());
  terminal.onState = (state) => {
    root.dataset.state = state;
    for (const b of buttons) b.disabled = state !== "smile";
    guide?.to(state);
    lead(root, state);
  };
  root.dataset.state = terminal.state;
  for (const b of buttons) {
    b.disabled = true;
    b.addEventListener("click", () => terminal.reply(b.dataset.demoSmile === "yes"));
  }
}

/** The cover of the video: the same terminal, paying by itself while anybody can see it. */
export function initLiveCover(root: HTMLElement): { stop: () => void } {
  const screen = root.querySelector<HTMLElement>("[data-terminal]");
  if (!screen || reducedMotion()) return { stop: () => {} };
  const terminal = new Terminal(screen);
  let seen = false;
  let over = false;
  let playing = false;
  const on = () => seen && !over;
  terminal.onState = (state) => (root.dataset.state = state);
  // It starts once the page rests on it: a page flying past should not carry a payment.
  let rest = 0;
  const settle = () => {
    clearTimeout(rest);
    if (seen && !playing && !over) rest = window.setTimeout(begin, REST_BEFORE);
  };
  const begin = () => {
    if (!on() || playing) return;
    playing = true;
    void terminal.loop(on).finally(() => (playing = false));
  };
  new IntersectionObserver(
    ([entry]) => {
      seen = Boolean(entry?.isIntersecting);
      settle();
    },
    { threshold: 0.5 },
  ).observe(root);
  addEventListener("scroll", settle, { passive: true });
  return {
    stop: () => {
      over = true;
      terminal.reset();
    },
  };
}
