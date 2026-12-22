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

/** The languages of the source code, in the order of their share. */
export type Lang = "go" | "kotlin" | "typescript" | "python";

/**
 * Lines of the project's own code, tests included, rounded. Left out: generated code, copies of
 * other people's libraries, configuration, SQL, shell scripts, styles and markup.
 */
export const LINES: Fact<Readonly<Record<Lang, number>>> = {
  value: { go: 143_000, kotlin: 50_500, typescript: 18_000, python: 3_300 },
  source: "Line count of the private source code, the version with the Go server",
  date: "2026-12-22",
};

/** Test functions, rounded down: every language has more than this. */
export const TESTS: Fact<Readonly<Record<Lang, number>>> = {
  value: { go: 1_600, kotlin: 1_100, typescript: 200, python: 60 },
  source: "Count of test functions in the private source code",
  date: "2026-12-22",
};

/** Services of the server. */
export const SERVICES: Fact<number> = {
  value: 7,
  source: "The programs of the server in the private source code",
  date: "2026-12-22",
};

/** Workspaces of the operators' web console: health, logs, live pipeline, terminals, commands. */
export const CONSOLE_PAGES: Fact<number> = {
  value: 5,
  source: "The guide of the web console in the private source code",
  date: "2026-12-22",
};

/** Languages of the terminal's screen: Uruguayan Spanish, English, Russian. */
export const SCREEN_LANGS: Fact<number> = {
  value: 3,
  source: "The language switch of the terminal app",
  date: "2026-12-22",
};

/**
 * Face models that Python fetches, checks and converts: YuNet, SFace, two of MiniFASNet, Face Mesh
 * and Blendshapes.
 */
export const MODELS: Fact<number> = {
  value: 6,
  source: "The register of the models in the private source code",
  date: "2026-12-22",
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
