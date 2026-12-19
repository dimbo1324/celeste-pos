/**
 * Where the form sends a message. The only file to change when the service is connected.
 *
 * - "stub": nothing is sent. The visitor is told so honestly and offered their own email app,
 *   with the message already written. The "Sent" screen never appears in this mode.
 * - "live": the message goes to `endpoint` (a form service that accepts JSON or form posts and
 *   answers 2xx on success, Formspree-style). "Sent" appears only after the service says so.
 *
 * A live mode without an endpoint falls back to the stub.
 */
export type FormMode = "stub" | "live";

export const FORM = {
  mode: "stub" as FormMode,
  endpoint: "",
  /** How the service wants the data. */
  format: "json" as "json" | "form",
  /** Give up after this long and keep the visitor's text. */
  timeoutMs: 15000,
} as const;
