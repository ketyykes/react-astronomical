import { cn } from "@react-astronomical/ui/lib/utils";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { getNoonExtremes, getShadowRatio, type SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import { getNoonDirection } from "../sun-path";

/** 當天正午的太陽與影子，以及這一年影子最短與最長的日子 */
export function NoonSun({ day, city }: { day: SunDay; city: City }) {
  const { t } = useTranslation(["sun", "common"]);
  const { locale } = useLocale();
  const year = Number(day.date.slice(0, 4));
  const { highest, lowest } = useMemo(() => getNoonExtremes(year, city), [year, city]);
  const isOverhead = getCentimeters(day) < 1;

  const getValues = ({ noon, noonAltitude }: SunDay) => ({
    time: formatTime(new Date(noon), locale, city.timeZone),
    altitude: Math.round(noonAltitude),
  });
  const getShadow = (item: SunDay) => {
    const centimeters = getCentimeters(item);
    if (centimeters < 1) return t("noon.none");
    return t("noon.length", { centimeters: Math.round(centimeters) });
  };
  const items = [
    ...highest.map((item) => ({ key: "shortest" as const, item })),
    { key: "longest" as const, item: lowest },
  ];

  return (
    <ContentSection title={t("noon.title")} note={t("noon.note")}>
      <div data-testid="noon-sun" className="tabular-nums">
        <p className="max-w-prose text-lg leading-relaxed text-pretty">
          {t(isOverhead ? "noon.overhead" : "noon.summary", {
            ...getValues(day),
            shadow: getShadow(day),
            // 影子和太陽在相反的方向
            direction: t(`common:directions.${getNoonDirection(day, city) === "s" ? "n" : "s"}`),
          })}
        </p>
        <dl
          className={cn(
            "mt-6 grid gap-x-6 border-t border-foreground",
            items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
          )}
        >
          {items.map(({ key, item }) => (
            <div key={item.date} className="border-b py-3">
              <dt className="text-sm text-muted-foreground">{t(`noon.${key}`, { year })}</dt>{" "}
              <dd className="mt-1">
                <span className="block text-lg font-bold">{getShadow(item)}</span>{" "}
                <span className="text-sm">
                  <time dateTime={new Date(item.noon).toISOString()} className="mr-2 inline-block">
                    {formatDate(new Date(item.date), locale, "UTC", "short")} {getValues(item).time}
                  </time>{" "}
                  <span className="inline-block">{t("noon.altitude", getValues(item))}</span>
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </ContentSection>
  );
}

/** 1 公尺高的竿子，正午的影子有幾公分 */
const getCentimeters = ({ noonAltitude }: SunDay) => 100 * getShadowRatio(noonAltitude);
