/**
 * Counting visits with Cloudflare Web Analytics: no cookies, and nobody is followed from site to site.
 *
 * Off while `token` is empty: the pages load nothing and the privacy page says that nothing is counted.
 * To turn it on, write the token of the site here (Cloudflare: Analytics & Logs, Web Analytics; it is no
 * secret, every page shows it) and allow `script` in script-src and `report` in connect-src of
 * public/_headers. tests/unit/headers.test.ts keeps the two together.
 */
export const STATS = {
  token: "" as string,
  script: "https://static.cloudflareinsights.com/beacon.min.js",
  report: "https://cloudflareinsights.com",
} as const;
