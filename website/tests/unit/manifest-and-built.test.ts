import { statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENABLED_LOCALES } from "../../src/i18n/locales";
import { builtFiles } from "../../src/lib/built";
import { GET, getStaticPaths } from "../../src/pages/[...lang]/site.webmanifest";

interface Manifest {
  id: string;
  name: string;
  description: string;
  lang: string;
  dir: string;
  start_url: string;
  scope: string;
  icons: { src: string; sizes: string; purpose: string }[];
}

const routes = (await getStaticPaths({} as never)) as unknown as {
  params: { lang: string | undefined };
  props: { code: string };
}[];
const read = async (code: string) => {
  const answer = (await GET({ props: { code } } as never)) as Response;
  expect(answer.headers.get("Content-Type")).toMatch(/^application\/manifest\+json/);
  return (await answer.json()) as Manifest;
};

describe("the terminal among the applications of a phone", () => {
  it("has a manifest in every language, at the root for English", () => {
    expect(routes).toHaveLength(ENABLED_LOCALES.length);
    expect(routes.map((r) => r.params.lang)).toEqual(
      ENABLED_LOCALES.map((l) => l.prefix || undefined),
    );
  });

  it("opens the page of the terminal in its own language, and keeps to it", async () => {
    for (const { params, props } of routes) {
      const manifest = await read(props.code);
      const terminal = params.lang ? `/${params.lang}/pay/` : "/pay/";
      expect(manifest).toMatchObject({
        id: terminal,
        name: "Celeste POS",
        lang: props.code,
        dir: props.code === "ar" ? "rtl" : "ltr",
        start_url: terminal,
        scope: terminal,
      });
      expect(manifest.description).not.toBe("");
    }
  });

  it("has icons that are there, one of them for a phone that cuts its own shape", async () => {
    const { icons } = await read("en-US");
    for (const icon of icons) expect(statSync(`public${icon.src}`).size).toBeGreaterThan(1000);
    expect(icons.filter((i) => i.purpose === "maskable").map((i) => i.sizes)).toEqual(["512x512"]);
  });
});

describe("the files a page is made of", () => {
  it("are those of the build, once each, and nothing of anybody else", () => {
    const origin = "https://celeste.example";
    expect(
      builtFiles(
        [
          `${origin}/_astro/b.css`,
          `${origin}/_astro/a.js`,
          `${origin}/_astro/a.js`,
          `${origin}/ru/`,
          `blob:${origin}/5f0c-11`,
          "https://elsewhere.example/_astro/c.js",
        ],
        origin,
      ),
    ).toEqual(["/_astro/a.js", "/_astro/b.css"]);
  });
});
