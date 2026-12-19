/**
 * Every figure on the site, with where it comes from and when. The owner's rule for Celeste POS:
 * show only what exists in the code and has been checked; nothing is invented, and anything not
 * done yet is not shown as done. Pages format the numbers for each language with Intl.
 */

export interface Fact<T> {
  readonly value: T;
  readonly source: string;
  /** ISO date of the count or measurement. */
  readonly date: string;
}

/** Lines of Rust in the Celeste POS source code: about 115,000, across seven services, shared crates and tools. */
export const RUST_LINES: Fact<number> = {
  value: 115_000,
  source: "Line count of the private source repository",
  date: "2026-12-18",
};

/** Services of the Rust server. */
export const SERVICES: Fact<number> = {
  value: 7,
  source: "Line count of the private source repository",
  date: "2026-12-18",
};

/** Rust tests: more than 1,250. */
export const RUST_TESTS: Fact<number> = {
  value: 1_250,
  source: "Count of test functions in the private source repository",
  date: "2026-12-18",
};

/** Lines of Kotlin in the Android terminal app: about 50,000. */
export const KOTLIN_LINES: Fact<number> = {
  value: 50_000,
  source: "Line count of the private source repository",
  date: "2026-12-18",
};

/**
 * From smile to answer: 0.3 s. The best result so far, not a promise:
 * 316 ms measured on a terminal against the test server.
 */
export const FASTEST_PAYMENT: Fact<{ seconds: number; measuredMs: number }> = {
  value: { seconds: 0.3, measuredMs: 316 },
  source: "Measured on a terminal with the test server",
  date: "2026-12-03",
};

/** The test server: 2 CPU cores, 4 GB of memory, no graphics card. */
export const SERVER: Fact<{ cores: number; memoryGb: number; gpu: false }> = {
  value: { cores: 2, memoryGb: 4, gpu: false },
  source: "The test server",
  date: "2026-12-18",
};

/** Terminals: Android 10 or newer. */
export const ANDROID_MIN: Fact<number> = {
  value: 10,
  source: "Requirements of the terminal app",
  date: "2026-12-18",
};

/** Real terminals in trial use since December 2026: the status of the project. */
export const TRIAL_SINCE: Fact<string> = {
  value: "2026-12-01",
  source: "Project status from the owner",
  date: "2026-12-18",
};

/** The date the site's copy describes ("A non-commercial project, December 2026"). */
export const STATUS_DATE = "2026-12-18";

/** A face becomes 128 numbers (the SFace embedding of the biometric worker). */
export const EMBEDDING_SIZE: Fact<number> = {
  value: 128,
  source: "The biometric worker of the server, SFace 128-D embedding",
  date: "2026-12-18",
};
