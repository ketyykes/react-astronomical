import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate } from "@/lib/format-time";
import { formatWindow, getMoonKey } from "@/lib/meteor-format";

import type { UpcomingShower } from "../upcoming-showers.server";

export function ShowerList({ showers, city }: { showers: UpcomingShower[]; city: City }) {
  const { t } = useTranslation(["meteors", "cities"]);

  return (
    <ContentSection title={t("list.title")} note={t("list.note", { city: t(`cities:${city.id}`) })}>
      <ol className="border-t border-foreground">
        {showers.map((shower) => (
          <li key={shower.id} className="border-b">
            <ShowerRow shower={shower} city={city} />
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        {t("list.source")}
        <a
          href="https://www.imo.net/files/meteor-shower/cal2027.pdf"
          rel="noreferrer"
          className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          IMO 2027 Meteor Shower Calendar
        </a>
      </p>
    </ContentSection>
  );
}

function ShowerRow({ shower, city }: { shower: UpcomingShower; city: City }) {
  const { t } = useTranslation("meteors");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { id, peak, zhr, zhrRange, best, moon, isRadiantNeverUp } = shower;

  let details: string[];
  if (best) {
    details = [
      formatWindow(t, best, locale, city.timeZone),
      t("list.rate", { rate: best.rate }),
      t(`moon.${getMoonKey(best.interference, moon.illumination)}`),
    ];
  } else {
    details = [
      t(isRadiantNeverUp ? "list.belowHorizon" : "list.lowRate"),
      t("list.illumination", { percent: Math.round(moon.illumination * 100) }),
    ];
  }

  return (
    <Link
      to={getCityPath(`/meteor-showers/${id}`)}
      className="group grid grid-cols-[4.5rem_1fr_1rem] items-center gap-x-3 py-3 outline-ring focus-visible:outline-2"
    >
      <time dateTime={peak.toISOString()} className="self-start whitespace-nowrap tabular-nums">
        {formatDate(peak, locale, city.timeZone, "short")}
      </time>{" "}
      <span className="grid gap-y-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current">
            {t(`names.${id}`)}
          </span>{" "}
          <span className="text-sm text-muted-foreground tabular-nums">
            ZHR {zhrRange ? zhrRange.join("–") : zhr}
          </span>
        </span>{" "}
        <span className="flex flex-wrap gap-x-4 text-sm tabular-nums">
          {details.map((detail) => (
            <span key={detail} className="first-letter:uppercase">
              {detail}{" "}
            </span>
          ))}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
    </Link>
  );
}
