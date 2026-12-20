import type { APIRoute, GetStaticPaths } from "astro";
import { useI18n } from "../../i18n";
import { ENABLED_LOCALES, type LocaleCode } from "../../i18n/locales";
import { pathFor } from "../../i18n/routes";

/** `/site.webmanifest`, `/ru/site.webmanifest`: one for every language. */
export const getStaticPaths: GetStaticPaths = () =>
  ENABLED_LOCALES.map(({ code, prefix }) => ({
    params: { lang: prefix || undefined },
    props: { code },
  }));

/**
 * What a phone keeps among its applications is the terminal, not the whole site: links to the other
 * pages go on opening in the browser.
 */
export const GET: APIRoute<{ code: LocaleCode }> = ({ props }) => {
  const { t, locale } = useI18n(props.code);
  const terminal = pathFor(locale, "pay");
  const icon = (file: string, size: number, purpose: "any" | "maskable") => ({
    src: `/brand/${file}.png`,
    sizes: `${size}x${size}`,
    type: "image/png",
    purpose,
  });
  const manifest = {
    id: terminal,
    name: t.meta.siteName,
    short_name: t.meta.siteName,
    description: t.meta.pages.pay.description,
    lang: locale.code,
    dir: locale.dir,
    start_url: terminal,
    scope: terminal,
    display: "standalone",
    theme_color: "#0b1038",
    background_color: "#0b1038",
    icons: [
      icon("icon-192", 192, "any"),
      icon("icon-512", 512, "any"),
      icon("icon-maskable-512", 512, "maskable"),
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
};
