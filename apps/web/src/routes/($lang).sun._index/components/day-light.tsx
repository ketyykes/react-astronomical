import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { SunCrossings, SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";

import { type LightPhase, PHASE_STYLES } from "../light-phases";
import { formatMoment } from "../sun-format";

type Moment = keyof SunCrossings;

// 依發生的順序；phase 是從那一刻開始的光線
const MORNING: { key: Moment; phase: LightPhase }[] = [
  { key: "astronomical", phase: "astronomical" },
  { key: "nautical", phase: "nautical" },
  { key: "civil", phase: "blue" },
  { key: "blue", phase: "golden" },
  { key: "horizon", phase: "golden" },
  { key: "golden", phase: "day" },
];
const EVENING: { key: Moment; phase: LightPhase }[] = [
  { key: "golden", phase: "golden" },
  { key: "horizon", phase: "golden" },
  { key: "blue", phase: "blue" },
  { key: "civil", phase: "nautical" },
  { key: "nautical", phase: "astronomical" },
  { key: "astronomical", phase: "night" },
];

/** 一天裡光線改變的時刻 */
export function DayLight({ day, city }: { day: SunDay; city: City }) {
  const { t } = useTranslation(["sun", "cities", "common"]);

  return (
    <ContentSection
      title={t("light.title")}
      note={t("light.note", { city: t(`cities:${city.id}`) })}
    >
      <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
        <MomentList part="morning" moments={MORNING} day={day} city={city} />
        <MomentList part="evening" moments={EVENING} day={day} city={city} />
      </div>
    </ContentSection>
  );
}

function MomentList({
  part,
  moments,
  day,
  city,
}: {
  part: "morning" | "evening";
  moments: { key: Moment; phase: LightPhase }[];
  day: SunDay;
  city: City;
}) {
  const { t } = useTranslation(["sun", "cities", "common"]);
  const { locale } = useLocale();
  const context = { t, locale, timeZone: city.timeZone };

  return (
    <div>
      <h3 className="border-b border-foreground pb-2 text-lg font-bold">{t(`light.${part}`)}</h3>
      <ol data-testid={`light-${part}`}>
        {moments.map(({ key, phase }) => {
          const time = day[part][key];
          // 高緯度的夏天沒有全黑，只在傍晚說明一次
          if (time === null && (part === "morning" || key !== "astronomical")) return null;
          return (
            <li
              key={key}
              className="grid grid-cols-[0.75rem_1fr] gap-x-3 border-b py-3 tabular-nums"
            >
              <span aria-hidden className={cn("mt-1 mb-1 border", PHASE_STYLES[phase])} />
              {time === null ? (
                <p>{t("light.never")}</p>
              ) : (
                <div>
                  <p className={cn(key === "horizon" && "font-bold")}>
                    <time dateTime={new Date(time).toISOString()}>
                      {formatMoment(time, day.date, context)}
                    </time>{" "}
                    <span className="ml-1">{t(`light.moments.${part}.${key}.name`)}</span>
                  </p>{" "}
                  <p className="mt-0.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                    {t(`light.moments.${part}.${key}.text`)}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
