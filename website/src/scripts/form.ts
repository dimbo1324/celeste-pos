/**
 * The form: the sheet that slides in from the right (on a phone from below), the checks, and the
 * honest outcome. A phone gets one question at a time (steps.ts) and can pull the sheet away
 * (pull.ts). In "stub" mode nothing is sent and the visitor gets their own email app with the message
 * written; "Sent" appears only after a real answer of the service. A failed send keeps the text.
 */
import { FORM } from "../config/form";
import { parseJson } from "../lib/json";
import { throughEdge } from "../lib/leaving";
import { composeLetter, fillThanks, mailLink, mailSubject, validField } from "../lib/form-rules";
import { initEdge } from "./edge";
import { type Mate, PHONE, makeMate } from "./mate";
import { recall, remember, returned } from "./memory";
import { animate, clamp, reducedMotion, spring, touchScreen } from "./motion";
import { makePull } from "./pull";
import { type Steps, makeSteps } from "./steps";

/** How long the copy button says "Copied" before it is itself again. */
const COPIED_FOR = 2200; // ms

/** Fields that change within this time were filled by the browser, not by hand. */
const AT_ONCE = 45; // ms

type Panel = "stub" | "failed" | "sent";

/** What the sheet needs from the form inside it. */
interface FormHandle {
  /** The sheet closed: go back from the outcome to the form. The text stays unless it was sent. */
  settle: () => void;
  mate: Mate | null;
  steps: Steps;
}

function check(field: HTMLElement): boolean {
  const kind = field.dataset.kind;
  if (kind === "consent") return Boolean(field.querySelector<HTMLInputElement>("input")?.checked);
  const input = field.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
  return validField(kind, input?.value ?? "", field.dataset.required === "true");
}

function initForm(root: HTMLElement, scroller: HTMLElement | null): FormHandle | null {
  const form = root.querySelector<HTMLFormElement>("[data-cf-form]");
  const head = root.querySelector<HTMLElement>("[data-cf-head]");
  const send = root.querySelector<HTMLButtonElement>("[data-cf-send]");
  const summary = root.querySelector<HTMLElement>("[data-cf-summary]");
  if (!form || !send || !summary) return null;
  const fields = [...form.querySelectorAll<HTMLElement>("[data-field]")];
  const panels = Object.fromEntries(
    [...root.querySelectorAll<HTMLElement>("[data-cf-panel]")].map((p) => [p.dataset.cfPanel, p]),
  ) as Record<Panel, HTMLElement | undefined>;
  const touched = new Set<HTMLElement>();
  let tried = false;

  const mark = (field: HTMLElement, showErrors: boolean) => {
    const ok = check(field);
    const input = field.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    const filled = field.dataset.kind === "consent" ? ok : Boolean(input?.value.trim());
    field.classList.toggle("valid", ok && filled && field.dataset.kind !== "consent");
    const bad = !ok && showErrors;
    field.classList.toggle("invalid", bad);
    const error = field.querySelector<HTMLElement>(".error");
    if (error) error.hidden = !bad;
    input?.setAttribute("aria-invalid", bad ? "true" : "false");
    return ok;
  };

  // After a failed try, the summary goes away as soon as everything is right.
  const refresh = () => {
    if (tried) summary.hidden = fields.every((f) => check(f));
  };

  for (const field of fields) {
    const input = field.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    input?.addEventListener("input", () => {
      mark(field, tried || touched.has(field));
      refresh();
    });
    input?.addEventListener("change", () => {
      mark(field, tried || touched.has(field));
      refresh();
    });
    input?.addEventListener("blur", () => {
      if (input.value.trim() || field.dataset.kind === "consent") touched.add(field);
      mark(field, tried || touched.has(field));
    });
  }

  // The draft: what is typed stays in this tab, over a reload and from the sheet to the page.
  type Draft = Record<string, string | boolean>;
  const draftOf = (): Draft => {
    const draft: Draft = {};
    for (const el of form.elements) {
      if (el instanceof HTMLTextAreaElement && el.value) draft[el.name] = el.value;
      if (!(el instanceof HTMLInputElement) || el.name === "nickname_2") continue;
      if (el.type === "radio" ? el.checked : el.type !== "checkbox" && el.value)
        draft[el.name] = el.value;
      if (el.type === "checkbox" && el.checked) draft[el.name] = true;
    }
    return draft;
  };
  const keepDraft = () => {
    const draft = draftOf();
    remember("draft", Object.keys(draft).length ? draft : null);
  };
  const draft = recall<Draft>("draft");
  if (draft) {
    for (const el of form.elements) {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) continue;
      const saved = draft[el.name];
      if (saved === undefined) continue;
      if (el instanceof HTMLInputElement && el.type === "radio") el.checked = el.value === saved;
      else if (el instanceof HTMLInputElement && el.type === "checkbox")
        el.checked = saved === true;
      else el.value = String(saved);
    }
    for (const field of fields) mark(field, false);
  }
  const mate = makeMate(root, scroller);
  const steps = makeSteps({
    root,
    form,
    scroller,
    fields,
    check,
    mark: (field) => {
      touched.add(field);
      return mark(field, true);
    },
    mate,
  });

  /** A field is filled once the visitor goes on to the next one. */
  const told = new Set<HTMLElement>();
  let telling = 0;
  const tell = () => {
    telling = 0;
    const filled = [...told];
    told.clear();
    // Several at once: the browser knew them all. One glad word for that, not a word for each.
    if (filled.length > 1) return mate?.heard("quick", true);
    const field = filled[0];
    if (field) mate?.heard(field.dataset.field ?? "", check(field));
  };
  for (const event of ["input", "change"])
    form.addEventListener(event, (e) => {
      keepDraft();
      steps.refresh();
      mate?.wrote(fields.every(check), e);
      const input = e.target;
      if (event !== "change") return;
      if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
      if (input.type === "radio") return mate?.heard(input.value, true);
      const field = input.closest<HTMLElement>("[data-field]");
      const filled =
        input.type === "checkbox" ? (input as HTMLInputElement).checked : input.value.trim();
      if (!field || !filled) return;
      told.add(field);
      telling ||= window.setTimeout(tell, AT_ONCE);
    });

  const value = (name: string) =>
    (form.elements.namedItem(name) as HTMLInputElement | null)?.value.trim() ?? "";
  const topics = parseJson<Record<string, string>>(root.dataset.topics, {});
  const topic = () =>
    (form.querySelector<HTMLInputElement>('input[name="topic"]:checked')?.value ?? "") as string;

  /** The visitor's message as a letter: what they wrote, then who they are. */
  const letter = () =>
    composeLetter(
      {
        message: value("message"),
        given: value("given"),
        middle: value("middle"),
        family: value("family"),
        org: value("org"),
        email: value("email"),
        phone: value("phone"),
      },
      form.querySelector('[data-field="family"]') === fields[0],
    );

  const copyLetter = async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(letter());
      return true;
    } catch {
      return false;
    }
  };

  /** Points the mail links at a ready letter. One too long for a link is copied instead, to paste. */
  let tooLong = false;
  const prepareMail = () => {
    const chosen = topic();
    const label = chosen && chosen !== "other" ? (topics[chosen] ?? "") : "";
    const subject = mailSubject(root.dataset.subject ?? "{topic}", label);
    const mail = mailLink(root.dataset.email ?? "", subject, letter(), root.dataset.paste ?? "");
    tooLong = mail.tooLong;
    const href = mail.href;
    for (const a of root.querySelectorAll<HTMLAnchorElement>("[data-cf-mail]")) a.href = href;
    for (const note of root.querySelectorAll<HTMLElement>("[data-cf-long]")) note.hidden = !tooLong;
    for (const note of root.querySelectorAll<HTMLElement>("[data-cf-short]")) note.hidden = tooLong;
  };

  const show = (panel: Panel | null) => {
    form.hidden = panel !== null;
    root.toggleAttribute("data-outcome", panel !== null);
    if (head) head.hidden = panel === "sent";
    for (const [name, el] of Object.entries(panels)) if (el) el.hidden = name !== panel;
    mate?.turn(panel === null ? "form" : panel === "sent" ? "sent" : "other");
    if (panel) {
      prepareMail();
      panels[panel]?.querySelector<HTMLElement>("h3")?.focus();
    }
  };

  const sent = () => {
    remember("draft", null);
    const title = panels.sent?.querySelector<HTMLElement>("[data-cf-sent-title]");
    const text = panels.sent?.querySelector<HTMLElement>("[data-cf-sent-text]");
    const fill = (s: string) =>
      fillThanks(s, { given: value("given"), family: value("family"), email: value("email") });
    if (title) title.textContent = fill(root.dataset.sentTitle ?? "");
    if (text) text.textContent = fill(root.dataset.sentText ?? "");
    show("sent");
    const line = panels.sent?.querySelector<SVGPathElement>("path");
    if (line && !reducedMotion()) {
      animate((t) => {
        const p = clamp(t / 1.4);
        line.setAttribute("d", `M8 40 Q356 ${(40 + 190 * spring(p, 2.2, 5)).toFixed(1)} 704 40`);
        return p < 1;
      });
    }
  };

  const busy = (on: boolean) => {
    send.setAttribute("aria-busy", on ? "true" : "false");
    send.disabled = on;
    send.textContent = (on ? send.dataset.busy : send.dataset.label) ?? "";
  };

  const submit = async () => {
    tried = true;
    const bad = fields.filter((field) => !mark(field, true));
    summary.hidden = bad.length === 0;
    if (bad[0]) {
      steps.reveal(bad[0]);
      bad[0].querySelector<HTMLElement>("input, textarea")?.focus();
      mate?.missed();
      return;
    }
    // A hidden field that only robots fill in: nothing is sent.
    if (value("nickname_2")) return show("failed");
    if (root.dataset.live !== "true") return show("stub");

    busy(true);
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      Number(root.dataset.timeout) || FORM.timeoutMs,
    );
    try {
      const data = {
        topic: topic(),
        given: value("given"),
        family: value("family"),
        middle: value("middle"),
        organization: value("org"),
        email: value("email"),
        phone: value("phone"),
        message: value("message"),
        consent: true,
        locale: root.dataset.locale ?? "",
        page: location.pathname,
      };
      const json = root.dataset.format !== "form";
      const response = await fetch(root.dataset.endpoint ?? "", {
        method: "POST",
        headers: json
          ? { "Content-Type": "application/json", Accept: "application/json" }
          : { Accept: "application/json" },
        body: json
          ? JSON.stringify(data)
          : new URLSearchParams(Object.entries(data).map(([k, v]) => [k, String(v)])),
        signal: controller.signal,
      });
      if (response.ok) sent();
      else show("failed");
    } catch {
      show("failed");
    } finally {
      clearTimeout(timer);
      busy(false);
    }
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    void submit();
  });
  root.querySelector("[data-cf-back]")?.addEventListener("click", () => {
    show(null);
    const first = fields[0];
    if (first) steps.reveal(first);
    first?.querySelector<HTMLElement>("input")?.focus();
  });
  root.querySelector("[data-cf-retry]")?.addEventListener("click", () => {
    show(null);
    void submit();
  });
  for (const a of root.querySelectorAll<HTMLAnchorElement>("[data-cf-mail]")) {
    a.addEventListener("click", () => {
      if (tooLong) void copyLetter();
    });
  }
  for (const copy of root.querySelectorAll<HTMLButtonElement>("[data-cf-copy]")) {
    const label = copy.textContent;
    let timer = 0;
    copy.addEventListener("click", async () => {
      if (!(await copyLetter())) return;
      copy.textContent = copy.dataset.done ?? "";
      clearTimeout(timer);
      timer = window.setTimeout(() => (copy.textContent = label), COPIED_FOR);
    });
  }

  return {
    mate,
    steps,
    settle: () => {
      if (!form.hidden) return;
      const wasSent = panels.sent?.hidden === false;
      show(null);
      if (!wasSent) return;
      // The message has gone: the next one starts from a clean form.
      form.reset();
      remember("draft", null);
      tried = false;
      touched.clear();
      summary.hidden = true;
      for (const field of fields) mark(field, false);
      steps.reset();
    },
  };
}

/** Choose a topic, if the opener names one. */
function chooseTopic(root: ParentNode, topic: string | undefined) {
  if (!topic) return;
  const radio = root.querySelector<HTMLInputElement>(
    `input[name="topic"][value="${CSS.escape(topic)}"]`,
  );
  if (radio) radio.checked = true;
}

const windowBox = () => ({ l: 0, t: 0, r: innerWidth, b: innerHeight });

/**
 * On the contact page the form is a card on the page, and a pointer is often beside it. Only once
 * something is written does leaving the card mean leaving. From then on the smiley follows the
 * pointer over the page until it comes back.
 */
function watchCard(root: HTMLElement, handle: FormHandle | null): void {
  let begun = false;
  let outside = false;
  root.addEventListener("input", () => (begun = true));
  root.addEventListener("pointerleave", (e) => {
    const r = root.getBoundingClientRect();
    const card = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    const at = { x: e.clientX, y: e.clientY };
    if (!begun || e.pointerType === "touch" || !throughEdge(at, card)) return;
    outside = true;
    handle?.mate?.leaving(true, at);
  });
  root.addEventListener("pointerenter", (e) => {
    outside = false;
    if (e.pointerType !== "touch") handle?.mate?.leaving(false);
  });
  document.addEventListener("pointermove", (e) => {
    if (outside && e.pointerType !== "touch")
      handle?.mate?.leaving(true, { x: e.clientX, y: e.clientY });
  });
  document.documentElement.addEventListener("pointerleave", (e) => {
    const at = { x: e.clientX, y: e.clientY };
    if (outside && e.pointerType !== "touch" && throughEdge(at, windowBox()))
      handle?.mate?.leaving(true, at, true);
  });
}

export function initForms(): void {
  const sheet = document.querySelector<HTMLDialogElement>("[data-sheet]");
  let inSheet: FormHandle | null = null;
  for (const root of document.querySelectorAll<HTMLElement>("[data-contact-form]")) {
    const inside = sheet?.contains(root);
    const handle = initForm(root, inside ? root.closest<HTMLElement>("[data-edge-scroll]") : null);
    if (inside) inSheet = handle;
    else {
      handle?.mate?.wake();
      watchCard(root, handle);
    }
  }
  if (sheet) initEdge(sheet);

  const reduce = reducedMotion();
  const phone = matchMedia(PHONE);
  const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
  let opener: HTMLElement | null = null;

  /** The sheet is off the screen: close it, and leave everything as it should be next time. */
  const closed = () => {
    if (sheet?.open) sheet.close();
    inSheet?.mate?.sleep();
    remember("sheet", null);
    inSheet?.settle();
    opener?.focus({ preventScroll: true });
  };
  const scroll = sheet?.querySelector<HTMLElement>("[data-edge-scroll]");
  const pull =
    sheet && scroll
      ? makePull(
          sheet,
          scroll,
          () => phone.matches,
          () => inSheet?.mate ?? null,
          closed,
        )
      : null;

  const open = (topic?: string, quietly = false) => {
    if (!sheet) return;
    chooseTopic(sheet, topic);
    elsewhere = false;
    sheet.showModal();
    remember("sheet", location.pathname);
    // On a phone the keyboard would cover half of the form, and the smiley's hello with it.
    const calmStart = touchScreen() || phone.matches;
    sheet
      .querySelector<HTMLElement>(
        calmStart ? "[data-edge-scroll]" : ".cf-form:not([hidden]) .fields input",
      )
      ?.focus();
    inSheet?.steps.refresh();
    inSheet?.mate?.wake();
    if (!reduce && !quietly) {
      if (phone.matches) pull?.open();
      else
        sheet.animate([{ transform: "translateX(100%)" }, { transform: "none" }], {
          duration: 800,
          easing,
        });
      sheet.animate([{ opacity: 0 }, { opacity: 0.5 }], {
        duration: 600,
        pseudoElement: "::backdrop",
      });
    }
  };

  const close = () => {
    if (!sheet?.open) return;
    if (reduce) return closed();
    if (phone.matches) return pull?.fall();
    sheet.animate([{ transform: "none" }, { transform: "translateX(100%)" }], {
      duration: 450,
      easing: "cubic-bezier(0.55, 0, 0.75, 0.2)",
    });
    const fade = sheet.animate([{ opacity: 0.5 }, { opacity: 0 }], {
      duration: 450,
      pseudoElement: "::backdrop",
    });
    fade.finished.then(closed, closed);
  };

  // Links to the contact page open the sheet instead; on the contact page they lead to its form.
  document.addEventListener("click", (e) => {
    const link = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[data-open-form]");
    if (
      !link ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    const topic = link.dataset.topic;
    link.closest<HTMLElement>("[popover]")?.hidePopover?.();
    if (sheet) {
      e.preventDefault();
      // A link of the terminal mode has just closed it: the focus goes back to what had opened that.
      opener = link.closest("dialog") ? (document.activeElement as HTMLElement) : link;
      open(topic);
      return;
    }
    const here = document.querySelector<HTMLElement>("[data-contact-form]");
    if (here && link.pathname === location.pathname) {
      e.preventDefault();
      chooseTopic(here, topic);
      here.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      here.querySelector<HTMLInputElement>(".fields input")?.focus({ preventScroll: true });
    }
  });

  const cross = sheet?.querySelector<HTMLElement>("[data-sheet-close]");
  cross?.addEventListener("click", close);
  // A hand on the cross, or one that leaves the sheet or the window, frightens the smiley: it runs
  // after the pointer. The sheet opens under a resting pointer, often with the cross right below it:
  // that is no wish to leave, so the pointer must have been in the form first.
  let elsewhere = false;
  document.addEventListener("pointermove", (e) => {
    if (!sheet?.open || e.pointerType === "touch") return;
    const r = sheet.getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    const onCross = Boolean(cross?.contains(e.target as Node));
    if (inside && !onCross) elsewhere = true;
    if (elsewhere) inSheet?.mate?.leaving(!inside || onCross, { x: e.clientX, y: e.clientY });
  });
  // Gone from the page is not yet gone: over a list of the browser's own (saved names, spelling) the
  // page loses the pointer as well. Only one that went through the edge of the window has left.
  document.documentElement.addEventListener("pointerleave", (e) => {
    const at = { x: e.clientX, y: e.clientY };
    if (sheet?.open && elsewhere && e.pointerType !== "touch" && throughEdge(at, windowBox()))
      inSheet?.mate?.leaving(true, at, true);
  });
  cross?.addEventListener("focus", () => {
    if (cross.matches(":focus-visible")) inSheet?.mate?.leaving(true);
  });
  cross?.addEventListener("blur", () => inSheet?.mate?.leaving(false));
  // Escape, or the "back" of a phone: there it goes one question back first.
  sheet?.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (!inSheet?.steps.back()) close();
  });
  // A browser may insist and close the sheet by itself.
  sheet?.addEventListener("close", () => recall("sheet") !== null && closed());
  // A click on the dimmed page beside the sheet closes it.
  sheet?.addEventListener("click", (e) => {
    if (e.target === sheet) {
      const r = sheet.getBoundingClientRect();
      const inside =
        e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) close();
    }
  });

  // Reloaded with the form open: it is open again, at once.
  if (recall<string>("sheet") === location.pathname && returned()) open(undefined, true);
  else remember("sheet", null);

  // The contact page: a topic in the address is already chosen.
  const topic = new URLSearchParams(location.search).get("topic");
  const pageForm = document.querySelector<HTMLElement>("main [data-contact-form]");
  if (pageForm && topic) chooseTopic(pageForm, topic);
}
