import { cn } from "@react-astronomical/ui/lib/utils";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import type { PlanetNight, VisiblePlanetNight } from "@/lib/astronomy/planets.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const HOUR_LABEL_INTERVAL = 3;

// 直向尺寸（像素）；橫向以百分比排列，窄螢幕時文字大小不變
const LABEL_HEIGHT = 20;
const ROW_HEIGHT = 32;
const AXIS_HEIGHT = 24;

// 圖與圖例共用同一組樣式：亮色主題越暗的時段底色越深，深色主題的全暗與星圖同色
const BAND_STYLES = {
  bright: "fill-constellation/10 dark:fill-constellation/55",
  twilight: "fill-constellation/25",
  dark: "fill-constellation/45 dark:fill-sky",
};
const BAR_STYLE = "stroke-primary";
const BEST_STYLE = "fill-primary";
const BINOCULARS_DASHES = "5 3";

/** 日落到日出之間，每顆行星看得到的時段 */
export function NightTimeline({ night, now, city }: { night: PlanetNight; now: Date; city: City }) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const { sunset, sunrise, duskEnd, dawnStart } = night;
  const { timeZone } = city;

  // 永晝或永夜沒有日落與日出，畫不出橫軸
  if (!sunset || !sunrise) {
    return null;
  }

  const visible = night.planets.filter((planet): planet is VisiblePlanetNight => planet.isVisible);
  const hidden = night.planets.filter(({ isVisible }) => !isVisible);
  const hasFullDarkness = duskEnd !== null && dawnStart !== null;

  const values = {
    sunsetDate: formatDate(sunset, locale, timeZone),
    sunset: formatTime(sunset, locale, timeZone),
    sunriseDate: formatDate(sunrise, locale, timeZone),
    sunrise: formatTime(sunrise, locale, timeZone),
  };

  return (
    <ContentSection
      title={t("timeline.title")}
      note={t("timeline.note", { city: t(`cities:${city.id}`) })}
    >
      <p className="leading-relaxed text-pretty tabular-nums">
        {hasFullDarkness
          ? t("timeline.sky", {
              ...values,
              duskEnd: formatTime(duskEnd, locale, timeZone),
              dawnStart: formatTime(dawnStart, locale, timeZone),
            })
          : t("timeline.skyWithoutDarkness", values)}
      </p>
      {visible.length > 0 && (
        <div data-md-skip className="mt-6">
          <Chart
            night={night}
            planets={visible}
            sunset={sunset}
            sunrise={sunrise}
            now={now}
            city={city}
          />
          <Legend
            hasBinoculars={visible.some(({ equipment }) => equipment === "binoculars")}
            hasFullDarkness={hasFullDarkness}
          />
          {hidden.length > 0 && (
            <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
              {t("timeline.hidden", {
                planets: new Intl.ListFormat(locale).format(
                  hidden.map(({ id }) => t(`names.${id}`)),
                ),
              })}
            </p>
          )}
        </div>
      )}
    </ContentSection>
  );
}

function Chart({
  night,
  planets,
  sunset,
  sunrise,
  now,
  city,
}: {
  night: PlanetNight;
  planets: VisiblePlanetNight[];
  sunset: Date;
  sunrise: Date;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const { timeZone } = city;
  const elapsedMs = useElapsedMs(now, MINUTE);
  const current = new Date(now.getTime() + elapsedMs);
  const isNight = current >= sunset && current <= sunrise;

  const start = sunset.getTime();
  const nightLength = sunrise.getTime() - start;
  const toPercent = (date: Date) => ((date.getTime() - start) / nightLength) * 100;

  // 夜間在日落與日出的標示下方多一列，寫現在的時刻
  const plotTop = isNight ? LABEL_HEIGHT * 2 : LABEL_HEIGHT;
  const plotHeight = planets.length * ROW_HEIGHT;
  const plotBottom = plotTop + plotHeight;

  const firstHour = Math.ceil(start / HOUR);
  const hourCount = Math.floor(sunrise.getTime() / HOUR) - firstHour + 1;
  const hours = Array.from(
    { length: hourCount },
    (_, index) => new Date((firstHour + index) * HOUR),
  );
  // 日光節約時間開始的那一夜，00:00 與 03:00 實際只差 2 小時，窄螢幕上會相黏，因此略過後者
  const labelledHours = hours
    .filter(
      (hour) => Number(formatTime(hour, "en", timeZone).slice(0, 2)) % HOUR_LABEL_INTERVAL === 0,
    )
    .filter(
      (hour, index, all) =>
        index === 0 || hour.getTime() - all[index - 1].getTime() >= HOUR_LABEL_INTERVAL * HOUR,
    );

  return (
    <div className="pl-18">
      <svg
        role="img"
        aria-label={t("timeline.label", {
          city: t(`cities:${city.id}`),
          planets: new Intl.ListFormat(locale).format(planets.map(({ id }) => t(`names.${id}`))),
        })}
        width="100%"
        height={plotBottom + AXIS_HEIGHT}
        className="block overflow-visible fill-muted-foreground text-xs tabular-nums"
      >
        <text y="12">{t("timeline.sunset", { time: formatTime(sunset, locale, timeZone) })}</text>
        <text x="100%" y="12" textAnchor="end">
          {t("timeline.sunrise", { time: formatTime(sunrise, locale, timeZone) })}
        </text>

        {/* 由亮到暗依序疊上：整段、太陽低於 6 度、太陽低於 18 度 */}
        <svg y={plotTop} width="100%" height={plotHeight}>
          <Band kind="bright" from={0} to={100} />
          {night.darkStart && night.darkEnd && (
            <Band kind="twilight" from={toPercent(night.darkStart)} to={toPercent(night.darkEnd)} />
          )}
          {night.duskEnd && night.dawnStart && (
            <Band kind="dark" from={toPercent(night.duskEnd)} to={toPercent(night.dawnStart)} />
          )}
        </svg>

        {hours.map((hour) => {
          const x = `${toPercent(hour)}%`;
          const isLabelled = labelledHours.includes(hour);
          return (
            <g key={hour.toISOString()}>
              <line
                x1={x}
                x2={x}
                y1={isLabelled ? plotTop : plotBottom}
                y2={plotBottom + (isLabelled ? 6 : 4)}
                className={isLabelled ? "stroke-foreground/20" : "stroke-foreground/40"}
              />
              {isLabelled && (
                <text x={x} y={plotBottom + 20} textAnchor="middle">
                  {formatTime(hour, locale, timeZone)}
                </text>
              )}
            </g>
          );
        })}
        <line x2="100%" y1={plotBottom} y2={plotBottom} className="stroke-foreground" />

        {planets.map((planet, index) => (
          <g key={planet.id} data-testid="timeline-row">
            <PlanetRow
              planet={planet}
              y={plotTop + (index + 0.5) * ROW_HEIGHT}
              toPercent={toPercent}
            />
          </g>
        ))}

        {isNight && (
          <CurrentTime
            text={t("timeline.now", { time: formatTime(current, locale, timeZone) })}
            percent={toPercent(current)}
            y1={plotTop}
            y2={plotBottom}
          />
        )}
      </svg>
    </div>
  );
}

function Band({ kind, from, to }: { kind: keyof typeof BAND_STYLES; from: number; to: number }) {
  return (
    <>
      {/* 底色半透明，先蓋掉下面那一段 */}
      <rect x={`${from}%`} width={`${to - from}%`} height="100%" className="fill-background" />
      <rect x={`${from}%`} width={`${to - from}%`} height="100%" className={BAND_STYLES[kind]} />
    </>
  );
}

function PlanetRow({
  planet: { id, start, end, bestTime, equipment },
  y,
  toPercent,
}: {
  planet: VisiblePlanetNight;
  y: number;
  toPercent: (date: Date) => number;
}) {
  const { t } = useTranslation("planets");

  return (
    <>
      <text x="-4.5rem" y={y} dy="0.35em" className="fill-foreground text-sm">
        {t(`names.${id}`)}
      </text>
      <line
        data-testid="timeline-bar"
        x1={`${toPercent(start)}%`}
        x2={`${toPercent(end)}%`}
        y1={y}
        y2={y}
        strokeWidth="3"
        strokeDasharray={equipment === "binoculars" ? BINOCULARS_DASHES : undefined}
        className={BAR_STYLE}
      />
      <circle
        data-testid="timeline-best"
        cx={`${toPercent(bestTime)}%`}
        cy={y}
        r="5.5"
        className={BEST_STYLE}
      />
    </>
  );
}

function CurrentTime({
  text,
  percent,
  y1,
  y2,
}: {
  text: string;
  percent: number;
  y1: number;
  y2: number;
}) {
  const x = `${percent}%`;
  // 靠近兩端時，文字改往圖內延伸
  let textAnchor: "start" | "middle" | "end" = "middle";
  if (percent < 15) {
    textAnchor = "start";
  } else if (percent > 85) {
    textAnchor = "end";
  }

  return (
    <g data-testid="timeline-now">
      <line x1={x} x2={x} y1={y1 - 4} y2={y2} strokeWidth="1.5" className="stroke-foreground" />
      <text x={x} y={y1 - 8} textAnchor={textAnchor} className="fill-foreground font-bold">
        {text}
      </text>
    </g>
  );
}

function Legend({
  hasBinoculars,
  hasFullDarkness,
}: {
  hasBinoculars: boolean;
  hasFullDarkness: boolean;
}) {
  const { t } = useTranslation("planets");

  return (
    <div className="mt-4 space-y-1 text-sm text-muted-foreground *:flex *:flex-wrap *:gap-x-5 *:gap-y-1">
      <ul>
        <LegendItem text={t("timeline.legend.nakedEye")}>
          <path d="M0 7H24" strokeWidth="3" className={BAR_STYLE} />
        </LegendItem>
        {hasBinoculars && (
          <LegendItem text={t("timeline.legend.binoculars")}>
            <path
              d="M0 7H24"
              strokeWidth="3"
              strokeDasharray={BINOCULARS_DASHES}
              className={BAR_STYLE}
            />
          </LegendItem>
        )}
        <LegendItem text={t("timeline.legend.best")}>
          <circle cx="12" cy="7" r="5.5" className={BEST_STYLE} />
        </LegendItem>
      </ul>
      <ul>
        <LegendItem text={t("timeline.legend.bright")}>
          <BandSwatch kind="bright" />
        </LegendItem>
        <LegendItem text={t("timeline.legend.twilight")}>
          <BandSwatch kind="twilight" />
        </LegendItem>
        {hasFullDarkness && (
          <LegendItem text={t("timeline.legend.dark")}>
            <BandSwatch kind="dark" />
          </LegendItem>
        )}
      </ul>
    </div>
  );
}

function BandSwatch({ kind }: { kind: keyof typeof BAND_STYLES }) {
  return (
    <path d="M0.5 0.5H23.5V13.5H0.5Z" className={cn(BAND_STYLES[kind], "stroke-foreground/30")} />
  );
}

function LegendItem({ text, children }: { text: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg viewBox="0 0 24 14" aria-hidden className="h-3.5 w-6 shrink-0">
        {children}
      </svg>
      {text}
    </li>
  );
}
