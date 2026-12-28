import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";

/** 所選城市天象的行事曆訂閱與下載連結 */
export function CalendarLinks({ city, origin }: { city: City; origin: string }) {
  const { t } = useTranslation("events");
  const { locale } = useLocale();
  const path = `/calendar.ics?${new URLSearchParams({ city: city.id, lang: locale })}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <a
          href={`${origin.replace(/^https?:/, "webcal:")}${path}`}
          className="flex h-11 items-center border border-foreground px-4 outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {t("upcoming.subscribe")}
        </a>
        <a
          href={path}
          download
          className="py-2 underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("upcoming.download")}
        </a>
      </div>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("upcoming.subscribeNote")}
      </p>
    </div>
  );
}
