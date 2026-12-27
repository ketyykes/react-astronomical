import { DEFAULT_LOCALE, localizePath, SUPPORTED_LOCALES, type Locale } from "@/i18n/config";
import { PUBLIC_PAGES } from "@/lib/site-pages";

export function loader({ request }: { request: Request }) {
  const { origin } = new URL(request.url);

  const urls = PUBLIC_PAGES.flatMap(({ path }) => {
    const targets: { hreflang: string; locale: Locale }[] = [
      ...SUPPORTED_LOCALES.map((locale) => ({ hreflang: locale, locale })),
      { hreflang: "x-default", locale: DEFAULT_LOCALE },
    ];
    const alternates = targets
      .map(
        ({ hreflang, locale }) =>
          `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${origin}${localizePath(path, locale)}"/>`,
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
