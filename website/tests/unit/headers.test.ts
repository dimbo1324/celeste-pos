import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORM } from "../../src/config/form";
import { STATS } from "../../src/config/stats";
import { VIDEO } from "../../src/config/video";

const text = readFileSync("public/_headers", "utf8");
const lines = text.split(/\r?\n/);
const header = (name: RegExp) => lines.find((l) => name.test(l.trim()))?.trim() ?? "";

/** The Content Security Policy as directives, whether it only reports or already blocks. */
const policy = new Map(
  header(/^Content-Security-Policy/)
    .replace(/^[^:]+:\s*/, "")
    .split(";")
    .map((d) => d.trim().split(/\s+/))
    .map(([name, ...sources]) => [name ?? "", sources] as const),
);

describe("public/_headers", () => {
  it("stays within what Cloudflare Pages reads: 100 rules, 2,000 characters a line", () => {
    const rules = lines.filter((l) => l.trim() && !/^\s|^#/.test(l));
    expect(rules).toEqual(["/*", "/_astro/*"]);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(2000);
  });

  it("lets the page reach the form service and the video, and nobody else", () => {
    expect(policy.get("connect-src")).toEqual([
      "'self'",
      "blob:",
      new URL(FORM.endpoint).origin,
      ...(STATS.token ? [STATS.report] : []),
    ]);
    // The counter of the visits is let in together with its token, and not before.
    expect(policy.get("script-src")?.includes(new URL(STATS.script).origin)).toBe(
      STATS.token !== "",
    );
    expect(policy.get("frame-src")).toEqual([new URL(VIDEO.embedUrl).origin]);
    expect([...policy.values()].flat()).not.toContain("*");
    expect(policy.get("default-src")).toEqual(["'self'"]);
    expect(policy.get("object-src")).toEqual(["'none'"]);
  });

  it("keeps the camera for the site itself and the site out of other people's frames", () => {
    expect(header(/^Permissions-Policy/)).toContain("camera=(self)");
    expect(header(/^Permissions-Policy/)).toContain("microphone=()");
    expect(header(/^X-Frame-Options/)).toMatch(/DENY$/);
    expect(policy.get("frame-ancestors")).toEqual(["'none'"]);
    expect(header(/^X-Content-Type-Options/)).toMatch(/nosniff$/);
  });
});
