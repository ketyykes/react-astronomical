import { useTranslation } from "react-i18next";

import { MoonDisc } from "@/components/moon-disc";
import { useLocale } from "@/hooks/use-locale";
import type { MoonState } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

/** 目前月面與相關數字 */
export function MoonFigure({
  moon,
  city,
}: {
  moon: MoonState & { moonrise: Date | null; moonset: Date | null };
  city: City;
}) {
  const { t } = useTranslation(["moon", "sky", "cities"]);
  const { locale } = useLocale();
  const isSouthern = city.latitude < 0;
  const percent = Math.round(moon.illumination * 100);
  const distance = new Intl.NumberFormat(locale).format(Math.round(moon.distanceKm));

  return (
    <div className="grid items-center gap-x-10 gap-y-8 sm:grid-cols-[1fr_auto]">
      <figure>
        <MoonDisc
          phaseAngle={moon.phaseAngle}
          flipped={isSouthern}
          detailed
          title={t("disc.label", {
            city: t(`cities:${city.id}`),
            phase: t(`sky:moonPhases.${moon.phase}`),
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
        <Fact label={t("facts.distance")} value={t("facts.kilometers", { distance })} />
        {(["moonrise", "moonset"] as const).map((id) => {
          const time = moon[id];
          return (
            <Fact
              key={id}
              label={t(`facts.${id}`)}
              value={time ? formatTime(time, locale, city.timeZone) : t("facts.none")}
              note={time ? formatDate(time, locale, city.timeZone, "short") : undefined}
            />
          );
        })}
      </dl>
    </div>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl whitespace-nowrap tabular-nums">
        {value} {note && <span className="text-xs text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}
