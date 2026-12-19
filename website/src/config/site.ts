/**
 * The one place for the site's address.
 *
 * Leave it `null` while there is no domain: the site then asks search engines to stay away
 * (`noindex`, `robots.txt` closed) and prints no canonical links, no hreflang and no sitemap,
 * because all of them need a real address.
 *
 * Write the domain here (for example "https://celeste.example") or set `PUBLIC_SITE_URL` when
 * building, and all of them switch on by themselves.
 */
const DOMAIN: string | null = null;

function normalize(value: string | null | undefined): string | null {
  if (!value) return null;
  const url = new URL(value);
  return url.origin;
}

export const SITE_URL: string | null = normalize(import.meta.env.PUBLIC_SITE_URL || DOMAIN);

/** True when the site may be indexed: there is a real address to point search engines at. */
export const INDEXABLE = SITE_URL !== null;

/** An absolute URL on the site, or `null` while there is no domain. */
export function absoluteUrl(path: string): string | null {
  return SITE_URL ? new URL(path, SITE_URL).href : null;
}
