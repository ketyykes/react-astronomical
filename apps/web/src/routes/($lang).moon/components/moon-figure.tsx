import { useTranslation } from "react-i18next";

import { MoonDisc } from "@/components/moon-disc";
import { useLocale } from "@/hooks/use-locale";
import type { MoonNight } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatTime } from "@/lib/format-time";

import { getPhaseText } from "../moon-format";

/** 那天晚上的月面，以及月出、最高與月落 */
export function MoonFigure({ night, city }: { night: MoonNight; city: City }) {
  const { t } = useTranslation(["moon", "sky", "cities"]);
  const { locale } = useLocale();
  const isSouthern = city.latitude < 0;
  const percent = Math.round(night.illumination * 100);
  const altitude = t("facts.altitude", { altitude: Math.round(night.transitAltitude) });

  return (
    <div className="grid items-center gap-x-10 gap-y-8 sm:grid-cols-[1fr_auto]">
      <figure>
        <MoonDisc
          phaseAngle={night.phaseAngle}
          flipped={isSouthern}
          detailed
          title={t("disc.label", {
            city: t(`cities:${city.id}`),
            phase: getPhaseText(t, night),
            percent,
          })}
          className="mx-auto w-full max-w-64 sm:max-w-104"
        />
        {isSouthern && (
          <figcaption className="mt-4 text-center text-sm text-balance text-muted-foreground">
            {t("disc.southern")}
          </figcaption>
        )}
      </figure>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-1">
        <Fact label={t("facts.illumination")} value={`${percent}%`} />
        {(["rise", "transit", "set"] as const).map((event) => (
          <Fact
            key={event}
            label={t(`facts.${event}`)}
            value={formatTime(night[event], locale, city.timeZone)}
            note={[
              formatDate(night[event], locale, city.timeZone, "short"),
              ...(event === "transit" ? [altitude] : []),
            ].join(locale === "en" ? ", " : " ")}
          />
        ))}
        <Fact
          label={t("facts.distance")}
          value={t("facts.kilometers", {
            distance: formatNumber(Math.round(night.distanceKm / 100) * 100, locale),
          })}
        />
      </dl>
    </div>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl tabular-nums">
        <span className="whitespace-nowrap">{value}</span>{" "}
        {note && <span className="text-xs whitespace-nowrap text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}
