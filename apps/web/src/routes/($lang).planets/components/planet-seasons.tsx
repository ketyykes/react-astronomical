import { cn } from "@react-astronomical/ui/lib/utils";
import { Fragment } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import type {
  PlanetSeasons as Seasons,
  SeasonSession,
  SeasonSpan,
} from "@/lib/astronomy/planet-seasons.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { formatFullDate, getDaysBetween, getFormatter } from "@/lib/format-time";

const SESSIONS = ["beforeMidnight", "afterMidnight"] as const;
const FAR_NIGHTS = 330;
const LINK_CLASS =
  "whitespace-nowrap underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

// 直向尺寸（像素）；橫向以百分比排列
const AXIS_HEIGHT = 20;
const ROW_HEIGHT = 36;
const BAR_OFFSET = 5;
// 午夜前畫在上面、午夜後畫在下面，不只靠顏色區分
const BARS = {
  beforeMidnight: { offset: -BAR_OFFSET, className: "stroke-primary" },
  afterMidnight: { offset: BAR_OFFSET, className: "stroke-constellation" },
};
// 太靠近右邊界的月份名稱會超出畫面
const LAST_LABEL_PERCENT = 95;

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

/** 接下來一年，五顆肉眼行星在午夜前與午夜後看得到的期間 */
export function PlanetSeasons({ seasons, city }: { seasons: Seasons; city: City }) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const cityName = t(`cities:${city.id}`);

  return (
    <div id="planet-seasons" className="scroll-mt-4">
      <ContentSection
        title={t("seasons.title")}
        note={t("seasons.note", {
          city: cityName,
          end: formatFullDate(toDate(seasons.to), locale, "UTC"),
        })}
      >
        <div data-md-skip>
          <Chart seasons={seasons} label={t("seasons.label", { city: cityName })} />
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {SESSIONS.map((session) => (
              <li key={session} className="flex items-center gap-2">
                <svg viewBox="0 0 24 14" aria-hidden className="h-3.5 w-6 shrink-0">
                  <path
                    d={`M0 ${7 + BARS[session].offset * 0.6}H24`}
                    strokeWidth="5"
                    className={BARS[session].className}
                  />
                </svg>
                {t(`seasons.legend.${session}`)}
              </li>
            ))}
          </ul>
        </div>
        <ul className="mt-6 border-t border-foreground tabular-nums">
          {seasons.planets.map(({ id, ...spans }) => (
            <li
              key={id}
              className="grid gap-x-3 border-b py-3 leading-relaxed min-[18rem]:grid-cols-[4rem_1fr]"
            >
              <h3 className="font-bold">{t(`names.${id}`)}</h3>{" "}
              {spans.beforeMidnight.length + spans.afterMidnight.length === 0 ? (
                <p className="text-pretty text-muted-foreground">{t("seasons.none")}</p>
              ) : (
                <dl className="grid gap-x-3 gap-y-1 min-[22rem]:grid-cols-[auto_1fr]">
                  {SESSIONS.map((session) => (
                    <div key={session} className="grid grid-cols-subgrid min-[22rem]:col-span-2">
                      <dt className="text-muted-foreground">{t(`seasons.sessions.${session}`)}</dt>{" "}
                      <dd>
                        <Spans spans={spans[session]} session={session} from={seasons.from} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          ))}
        </ul>
      </ContentSection>
    </div>
  );
}

/** 看得到的各段日期；還沒開始的，開始那天連到那一晚 */
function Spans({
  spans,
  session,
  from,
}: {
  spans: SeasonSpan[];
  session: SeasonSession;
  // 今晚
  from: string;
}) {
  const { t } = useTranslation("planets");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const isFar = (night: string) => getDaysBetween(from, night) > FAR_NIGHTS;

  function getItem({ first, last, continues }: SeasonSpan) {
    const hasStarted = first === from;
    if (hasStarted && continues) return t("seasons.whole");

    let key: "until" | "since" | "single" | "range" = "range";
    if (hasStarted) key = "until";
    else if (continues) key = "since";
    else if (first === last) key = "single";
    // 將近一年後的日期和今天只差幾天，不寫年份會看成剛過去的
    const start = formatNight(first, session, locale, isFar(first));
    const isEndFar = isFar(last) && (key === "until" || !isFar(first));
    return (
      <Trans
        t={t}
        i18nKey={`seasons.${key}`}
        values={{ start, end: formatNight(last, session, locale, isEndFar) }}
        components={{
          night: <Link to={getCityPath(`/planets?date=${first}`)} className={LINK_CLASS} />,
          day: <span className="whitespace-nowrap" />,
        }}
      />
    );
  }

  if (spans.length === 0) {
    return <span className="text-muted-foreground">{t("seasons.never")}</span>;
  }
  // 放得下時只在兩段之間換行
  return spans.map((span, index) => (
    <Fragment key={span.first}>
      <span className="inline-block">
        {getItem(span)}
        {index < spans.length - 1 && t("seasons.separator")}
      </span>
      {locale === "en" && " "}
    </Fragment>
  ));
}

/** 看得到的當地日期；午夜後的是隔天早上 */
function formatNight(
  night: string,
  session: SeasonSession,
  locale: Locale,
  hasYear: boolean,
): string {
  return getFormatter(locale, {
    timeZone: "UTC",
    year: hasYear ? "numeric" : undefined,
    month: "short",
    day: "numeric",
  }).format(toDate(session === "afterMidnight" ? addDays(night, 1) : night));
}

function Chart({ seasons: { from, to, planets }, label }: { seasons: Seasons; label: string }) {
  const { t } = useTranslation("planets");
  const { locale } = useLocale();
  const nightCount = getDaysBetween(from, to) + 1;
  const toPercent = (date: string) => (getDaysBetween(from, date) / nightCount) * 100;
  const plotBottom = AXIS_HEIGHT + planets.length * ROW_HEIGHT;

  // 範圍內每個月的 1 日
  const months: string[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (date.endsWith("-01")) months.push(date);
  }

  return (
    <div className="pl-18">
      <svg
        role="img"
        aria-label={label}
        width="100%"
        height={plotBottom + 1}
        className="block overflow-visible fill-muted-foreground text-xs"
      >
        {months.map((month, index) => (
          <g key={month}>
            <line
              x1={`${toPercent(month)}%`}
              x2={`${toPercent(month)}%`}
              y1={AXIS_HEIGHT}
              y2={plotBottom}
              className="stroke-foreground/15"
            />
            {toPercent(month) <= LAST_LABEL_PERCENT && (
              // 窄螢幕放不下每個月，隔一個月寫一次，最窄時隔兩個月
              <text
                x={`${toPercent(month)}%`}
                y="12"
                className={cn(
                  index % 2 !== 0 && "min-[20rem]:max-sm:hidden",
                  index % 3 !== 0 && "max-[20rem]:hidden",
                )}
              >
                {getFormatter(locale, { month: "short", timeZone: "UTC" }).format(toDate(month))}
              </text>
            )}
          </g>
        ))}
        {planets.map(({ id, ...spans }, index) => {
          const top = AXIS_HEIGHT + index * ROW_HEIGHT;
          return (
            <g key={id} data-testid="season-row">
              <line x1="-4.5rem" x2="100%" y1={top} y2={top} className="stroke-foreground/15" />
              <text
                x="-4.5rem"
                y={top + ROW_HEIGHT / 2}
                dy="0.35em"
                className="fill-foreground text-sm"
              >
                {t(`names.${id}`)}
              </text>
              {SESSIONS.flatMap((session) =>
                spans[session].map(({ first, last }) => (
                  <line
                    key={`${session}-${first}`}
                    x1={`${toPercent(first)}%`}
                    x2={`${toPercent(addDays(last, 1))}%`}
                    y1={top + ROW_HEIGHT / 2 + BARS[session].offset}
                    y2={top + ROW_HEIGHT / 2 + BARS[session].offset}
                    strokeWidth="6"
                    className={BARS[session].className}
                  />
                )),
              )}
            </g>
          );
        })}
        <line
          x1="-4.5rem"
          x2="100%"
          y1={plotBottom}
          y2={plotBottom}
          className="stroke-foreground"
        />
      </svg>
    </div>
  );
}
