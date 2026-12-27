import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/i18n/config";
import { buildCalendarFeed } from "@/lib/calendar-feed.server";
import { resolveCity } from "@/lib/cities";

export function loader({ request }: { request: Request }) {
  const { origin, searchParams } = new URL(request.url);
  const city = resolveCity(searchParams.get("city"));
  const locale =
    SUPPORTED_LOCALES.find((locale) => locale === searchParams.get("lang")) ?? DEFAULT_LOCALE;

  return new Response(buildCalendarFeed({ from: new Date(), city, locale, origin }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="skywell-${city.id}.ics"`,
      "Cache-Control": "public, max-age=21600",
    },
  });
}
