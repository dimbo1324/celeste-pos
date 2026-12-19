/**
 * Structured data for search engines: who stands behind the site and where its channels are.
 * Printed on the home page only, and only once the site has a domain (`config/site.ts`).
 */

export interface Channels {
  readonly youtube: string;
  readonly telegram: string;
  readonly github: string;
  readonly linkedin: string;
}

/** The project as a schema.org Organization, with its founder. */
export function organization(siteUrl: string, logo: string, channels: Channels) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Celeste POS",
    slogan: "Pay with a smile",
    url: siteUrl,
    logo,
    sameAs: [channels.youtube, channels.telegram, channels.github],
    founder: {
      "@type": "Person",
      name: "Dmitrii Prikhodko",
      sameAs: [channels.linkedin],
    },
  };
}

/** JSON for a `<script type="application/ld+json">`: no `<` can close the element early. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
