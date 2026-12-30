import { cn } from "@react-astronomical/ui/lib/utils";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { StargazingNight } from "@/lib/astronomy/stargazing.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, getFormatter } from "@/lib/format-time";
import { getNightWindow } from "@/lib/night-window";

import { type ChartAxis, getChartAxis } from "../stargazing-format";
import { HourTable } from "./hour-table";
import { NightChart } from "./night-chart";

const MOON_KEYS = {
  all: "nights.moonAll",
  part: "nights.moonPart",
  none: "nights.moonNone",
} as const;

/** 三晚各一列：左邊是判斷與重點，右邊是逐時的圖 */
export function NightList({
  nights,
  hasForecast,
  city,
}: {
  nights: StargazingNight[];
  hasForecast: boolean;
  city: City;
}) {
  const { t } = useTranslation(["stargazing", "cities"]);
  const axis = getChartAxis(nights);

  return (
    <section aria-labelledby="nights-title" className="border-t pt-8">
      <h2 id="nights-title" className="text-2xl font-bold">
        {t("nights.title")}
      </h2>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t(hasForecast ? "nights.note" : "nights.noteWithoutForecast", {
          city: t(`cities:${city.id}`),
        })}
      </p>
      <ol className="mt-6 border-t border-foreground">
        {nights.map((night, index) => (
          <NightRow key={night.date} night={night} index={index} axis={axis} city={city} />
        ))}
      </ol>
    </section>
  );
}

function NightRow({
  night,
  index,
  axis,
  city,
}: {
  night: StargazingNight;
  index: number;
  axis: ChartAxis;
  city: City;
}) {
  const { t } = useTranslation(["stargazing", "sky"]);
  const { locale } = useLocale();
  const { rating, window, minCloud, dark, forecastEnd, isOver } = night;
  const date = new Date(night.date);
  const formatWindow = (period: { start: Date; end: Date }) => {
    const { kind, values } = getNightWindow(period, night.date, locale, city.timeZone);
    return t(`sky:nightWindows.${kind}`, values);
  };
  const isTooShort = rating === "unknown" && !isOver && forecastEnd !== null;

  return (
    <li
      data-testid="stargazing-night"
      className="grid grid-cols-1 gap-x-12 gap-y-4 border-b py-6 lg:grid-cols-[19rem_1fr] print:break-inside-avoid"
    >
      <div>
        <h3 className="flex flex-wrap items-baseline gap-x-2">
          <time dateTime={night.date} className="text-lg font-bold tabular-nums">
            {formatDate(date, locale, "UTC")}
          </time>{" "}
          <span className="text-sm text-muted-foreground">
            {getFormatter(locale, { timeZone: "UTC", weekday: "short" }).format(date)}
          </span>
          {index === 0 && (
            <>
              {" "}
              <span className="text-sm text-muted-foreground">{t("nights.tonight")}</span>
            </>
          )}
        </h3>
        <p
          data-testid="rating"
          className={cn("mt-1 text-2xl font-bold", rating === "good" && "text-primary")}
        >
          {t(`nights.ratings.${isOver ? "over" : rating}`)}
        </p>
        <dl className="mt-3 space-y-1 text-sm leading-relaxed tabular-nums">
          {window && (
            <Fact label={t("nights.best")}>
              {t("nights.bestValue", {
                window: formatWindow(window),
                cloud: Math.round(window.cloud),
              })}
            </Fact>
          )}
          {rating === "poor" && minCloud !== null && (
            <Fact label={t("nights.cloud")}>
              {minCloud === 100
                ? t("nights.cloudFull")
                : t("nights.cloudAbove", { cloud: Math.floor(minCloud) })}
            </Fact>
          )}
          <Fact label={t("nights.dark")}>
            {night.hasDarkness
              ? formatWindow(dark)
              : t("nights.notDark", { window: formatWindow(dark) })}
          </Fact>
          <Fact label={t("nights.moon")}>
            {t(MOON_KEYS[night.darkMoon], {
              percent: Math.round(night.moonIllumination * 100),
            })}
          </Fact>
        </dl>
        {night.briefBreak && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {t("sky:briefBreak")}
          </p>
        )}
        {forecastEnd && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground tabular-nums">
            {t("nights.partial", { time: formatTime(forecastEnd, locale, city.timeZone) })}
            {isTooShort && `${locale === "en" ? " " : ""}${t("nights.tooShort")}`}
          </p>
        )}
      </div>
      <div className="min-w-0">
        <NightChart night={night} index={index} axis={axis} city={city} />
        <HourTable night={night} city={city} />
      </div>
    </li>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4rem_1fr] gap-x-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-pretty">{children}</dd>
    </div>
  );
}
