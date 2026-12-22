/**
 * The journal of the project: what was done and when, the oldest first, as a receipt prints it. Every
 * day is the one the work landed in the private source repository (its git history); the talks before
 * the first commit are the owner's own words. The texts live in the dictionaries
 * (`journal.entries`), in the same order.
 */
export interface JournalDay {
  /** ISO date, or a month alone ("2026-10") where there is no exact day. */
  readonly date: string;
  /** Lines of the project's own code at the end of that day, counted like `LINES`, rounded. */
  readonly lines: number;
  /** What in the source repository shows it. */
  readonly source: string;
}

export const JOURNAL: readonly JournalDay[] = [
  { date: "2026-10", lines: 0, source: "The owner's account of the first talks" },
  { date: "2026-11-04", lines: 3_200, source: "The first commits: the terminal app in Kotlin" },
  {
    date: "2026-11-05",
    lines: 18_000,
    source: "Commits: the server in Rust, the first face model",
  },
  { date: "2026-11-08", lines: 39_900, source: "Commit: charge the identified customer" },
  { date: "2026-11-16", lines: 60_000, source: "Commit: take customer consent on enrollment" },
  { date: "2026-11-20", lines: 62_600, source: "Commit: demo accounts with balances" },
  { date: "2026-11-21", lines: 72_100, source: "Commits: the smile confirms a payment; the stand" },
  { date: "2026-11-26", lines: 137_000, source: "Commits: the web console, five workspaces" },
  {
    date: "2026-12-02",
    lines: 147_000,
    source: "Commits: fixes after the code and security audits",
  },
  { date: "2026-12-06", lines: 165_000, source: "Commit: a stand for a 2 vCPU / 4 GB server" },
  { date: "2026-12-10", lines: 184_000, source: "Commits: the name Celeste and the capybara" },
  { date: "2026-12-13", lines: 204_000, source: "Commit: the server judges the smile" },
  { date: "2026-12-15", lines: 207_000, source: "The tag of the trial run" },
  {
    date: "2026-12-17",
    lines: 219_000,
    source: "Commit: the terminal keeps a core for the screen",
  },
  {
    date: "2026-12-19",
    lines: 188_000,
    source: "This repository; the code of the films moved here",
  },
  { date: "2026-12-22", lines: 215_000, source: "Commits: the server moves from Rust to Go" },
  {
    date: "2026-12-22",
    lines: 215_000,
    source: "Commits: the same payment, live, on the Go server",
  },
];

/**
 * How much landed on every day from the first commit to the last count: the barcode at the foot of
 * the receipt. Commits a day in the private source repository, 4 November to 22 December 2026.
 */
export const WORK: readonly number[] = [
  14, 19, 24, 18, 67, 54, 1, 0, 0, 0, 0, 1, 32, 0, 0, 0, 22, 120, 23, 0, 12, 17, 44, 44, 2, 2, 7,
  23, 14, 62, 36, 48, 51, 10, 9, 98, 23, 11, 43, 57, 27, 13, 6, 20, 9, 5, 0, 28, 429,
];
