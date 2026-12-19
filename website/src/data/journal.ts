/**
 * The journal of the project: what was done and when. Every date is the day the work landed in the
 * private source repository (its git history), or the day of the measurement. Newest first. The words
 * live in the dictionaries (`journal.entries`), in the same order.
 */
export interface JournalDay {
  /** ISO date. */
  readonly date: string;
  /** What in the source repository shows it. */
  readonly source: string;
}

export const JOURNAL: readonly JournalDay[] = [
  {
    date: "2026-12-19",
    source: "Repository celeste-pos: one name, Celeste POS, and the public showcase",
  },
  { date: "2026-12-18", source: "This repository" },
  { date: "2026-12-15", source: "Tag mvp-stand-trial" },
  { date: "2026-12-13", source: "Commit: the server judges the smile on a short series (D-79)" },
  { date: "2026-12-10", source: "Commits: Celeste in the app and the capybara emblem" },
  { date: "2026-12-06", source: "Commit: stand size small for a 2 vCPU / 4 GB server (M11)" },
  { date: "2026-12-03", source: "Measurement on a terminal, 316 ms (FASTEST_PAYMENT)" },
  { date: "2026-11-20", source: "Commit: the payment simulator has demo accounts with balances" },
  { date: "2026-11-16", source: "Commit: take customer consent on terminal enrollment" },
  {
    date: "2026-11-05",
    source: "Commits: Rust workspace; gateway, biometric-worker, audit-service",
  },
  { date: "2026-11-04", source: "Initial commit; the Android app" },
];
