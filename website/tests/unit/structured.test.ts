import { describe, expect, it } from "vitest";
import { LINKS } from "../../src/data/contact";
import { jsonLd, organization } from "../../src/lib/structured";

const channels = {
  youtube: LINKS.youtube.href,
  telegram: LINKS.telegramChannel.href,
  github: LINKS.github.href,
  linkedin: LINKS.linkedin.href,
};

describe("structured data", () => {
  it("names the project, its address, its emblem and its channels", () => {
    const data = organization(
      "https://celeste.example",
      "https://celeste.example/logo.png",
      channels,
    );
    expect(data.name).toBe("Celeste POS");
    expect(data.url).toBe("https://celeste.example");
    expect(data.logo).toBe("https://celeste.example/logo.png");
    expect(data.sameAs).toEqual([
      LINKS.youtube.href,
      LINKS.telegramChannel.href,
      LINKS.github.href,
    ]);
    expect(data.founder.sameAs).toEqual([LINKS.linkedin.href]);
  });

  it("never lets a value close its script element", () => {
    const text = jsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
