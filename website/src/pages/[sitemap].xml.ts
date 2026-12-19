import type { APIRoute, GetStaticPaths } from "astro";
import { SITE_URL, absoluteUrl } from "../config/site";
import { ENABLED_LOCALES } from "../i18n/locales";
import { PAGES, alternates, pathFor } from "../i18n/routes";

/** `sitemap.xml` exists only when the domain is known: every page in every enabled language. */
export const getStaticPaths: GetStaticPaths = () =>
  SITE_URL ? [{ params: { sitemap: "sitemap" } }] : [];

export const GET: APIRoute = () => {
  const urls = ENABLED_LOCALES.flatMap((locale) =>
    PAGES.map(({ key }) => {
      const links = alternates(key)
        .map(
          (a) =>
            `    <xhtml:link rel="alternate" hreflang="${a.locale.code}" href="${absoluteUrl(a.path)}"/>`,
        )
        .join("\n");
      return `  <url>\n    <loc>${absoluteUrl(pathFor(locale, key))}</loc>\n${links}\n  </url>`;
    }),
  );
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `${urls.join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
