import { localizePath, SUPPORTED_LOCALES } from "@/i18n/config";
import { getAlternates } from "@/lib/seo";
import { PUBLIC_PAGES } from "@/lib/site-pages";

export function loader({ request }: { request: Request }) {
  const { origin } = new URL(request.url);

  const urls = PUBLIC_PAGES.flatMap(({ path }) => {
    const alternates = getAlternates(origin, path)
      .map(
        ({ hrefLang, href }) =>
          `<xhtml:link rel="alternate" hreflang="${hrefLang}" href="${href}"/>`,
      )
      .join("");

    return SUPPORTED_LOCALES.map(
      (locale) => `<url><loc>${origin}${localizePath(path, locale)}</loc>${alternates}</url>`,
    );
  });

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
