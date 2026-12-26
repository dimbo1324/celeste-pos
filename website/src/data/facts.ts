/**
 * The few figures of the site, with where they come from and when. The owner's rules for Celeste POS:
 * show only what exists in the code and has been checked, and show no figure that grows with the
 * project (lines of code, tests, services, "as of" dates): the page has to stay true for months
 * without a hand on it. Pages format the numbers for each language with Intl.
 */

export interface Fact<T> {
  readonly value: T;
  readonly source: string;
  /** ISO date of the check. */
  readonly date: string;
}

/** The languages of the source code, in the order the site shows them. */
export type Lang = "go" | "kotlin" | "typescript" | "python";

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

/** A face becomes 128 numbers (the SFace embedding of the biometric worker). */
export const EMBEDDING_SIZE: Fact<number> = {
  value: 128,
  source: "The biometric worker of the server, SFace 128-D embedding",
  date: "2026-12-18",
};
