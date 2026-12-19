import type { APIRoute } from "astro";
import { INDEXABLE, absoluteUrl } from "../config/site";

/** Closed while there is no domain; open, with the sitemap, once `src/config/site.ts` has one. */
export const GET: APIRoute = () => {
  const body = INDEXABLE
    ? `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl("/sitemap.xml")}\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
