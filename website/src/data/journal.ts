/**
 * How the project began: what was done and when, the oldest first, as a receipt prints it. Every day
 * is the one the work landed in the private source repository (its git history); the talks before the
 * first commit are the owner's own words. The texts live in the dictionaries (`journal.entries`), in
 * the same order. It is a story with an end, not a log: nothing here has to be added every week.
 */
export interface JournalDay {
  /** ISO date, or a month alone ("2026-10") where there is no exact day. */
  readonly date: string;
  /** What in the source repository shows it. */
  readonly source: string;
}

export const JOURNAL: readonly JournalDay[] = [
  { date: "2026-10", source: "The owner's account of the first talks" },
  { date: "2026-11-04", source: "The first commits: the terminal app in Kotlin" },
  { date: "2026-11-05", source: "Commits: the server in Rust, the first face model" },
  { date: "2026-11-08", source: "Commit: charge the identified customer" },
  { date: "2026-11-16", source: "Commit: take customer consent on enrollment" },
  { date: "2026-11-20", source: "Commit: demo accounts with balances" },
  { date: "2026-11-21", source: "Commits: the smile confirms a payment; the stand" },
  { date: "2026-11-26", source: "Commits: the web console, five workspaces" },
  { date: "2026-12-02", source: "Commits: fixes after the code and security audits" },
  { date: "2026-12-06", source: "Commit: a stand for a 2 vCPU / 4 GB server" },
  { date: "2026-12-10", source: "Commits: the name Celeste and the capybara" },
  { date: "2026-12-13", source: "Commit: the server judges the smile" },
  { date: "2026-12-15", source: "The tag of the trial run" },
  { date: "2026-12-17", source: "Commit: the terminal keeps a core for the screen" },
  { date: "2026-12-19", source: "This repository; the code of the films moved here" },
  { date: "2026-12-22", source: "Commits: the server moves from Rust to Go" },
  { date: "2026-12-22", source: "Commits: the same payment, live, on the Go server" },
];

/** The one word in the barcode at the foot of the receipt: any scanner reads it. */
export const HIDDEN_WORD = "SMILE";
