import { Fragment } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { EclipseGlyph } from "@/components/eclipse-glyph";
import { useLocale } from "@/hooks/use-locale";
import type { City, CityId } from "@/lib/cities";
import { type EclipseType, formatDuration, formatFullDate, getPercent } from "@/lib/eclipse-format";
import { formatDate, formatTime, getFormatter } from "@/lib/format-time";

import type { EclipseFacts, EclipseSummary, EclipseView } from "../eclipse-details.server";
import { getKindName, getPlaceName } from "../eclipse-text";

const DIRECTIONS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;

/** 開頭的答案：所選城市看不看得到、幾點看、看到什麼，每句都可單獨引用 */
export function EclipseAnswer({
  eclipse,
  view,
  elsewhere,
  facts,
  city,
}: {
  eclipse: EclipseSummary;
  view: EclipseView | null;
  elsewhere: { count: number; ids: CityId[] };
  facts: EclipseFacts | null;
  city: City;
}) {
  let type: EclipseType = view?.type ?? eclipse;
  // 全食時月亮在地平線下，實際只看得到偏食
  if (view && type.type === "lunar" && type.kind === "total" && view.fullSeconds === 0) {
    type = { type: "lunar", kind: "partial" };
  }
  const obscuration = view?.obscuration ?? facts?.obscuration;

  return (
    <div className="flex items-start gap-4 sm:gap-6">
      <EclipseGlyph {...type} obscuration={obscuration} className="mt-1 size-14 sm:size-28" />
      <div className="max-w-prose space-y-3">
        {view ? (
          <VisibleAnswer eclipse={eclipse} view={view} city={city} />
        ) : (
          <NotVisibleAnswer eclipse={eclipse} elsewhere={elsewhere} facts={facts} city={city} />
        )}
      </div>
    </div>
  );
}

function VisibleAnswer({
  eclipse,
  view,
  city,
}: {
  eclipse: EclipseSummary;
  view: EclipseView;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const { type, visibility, begin, best, end, risesDuring, setsDuring } = view;
  const cityName = t(`cities:${city.id}`);

  // 日期只在第一個時刻與換日時寫出，跨年時連同年份
  function formatMoment(date: Date, previous?: Date): string {
    const time = formatTime(date, locale, city.timeZone);
    const isSame = (options: Intl.DateTimeFormatOptions) => {
      const formatter = getFormatter("en", { timeZone: city.timeZone, ...options });
      return previous !== undefined && formatter.format(previous) === formatter.format(date);
    };
    if (isSame({ dateStyle: "short" })) {
      return time;
    }
    const day = isSame({ year: "numeric" })
      ? formatDate(date, locale, city.timeZone)
      : formatFullDate(date, locale, city.timeZone);
    return t("detail.dateTime", { date: day, time });
  }

  function getVisibleText(): string {
    const kind = getKindName(t, type);
    if (visibility === "all" || visibility === "part" || visibility === "faint") {
      return t(`detail.visible.${visibility}`, { city: cityName, kind });
    }
    const key = type.kind === eclipse.kind ? "sameKind" : "otherKind";
    return t(`detail.visible.${key}`, { city: cityName, kind });
  }

  function getBeginText(): string {
    const time = formatMoment(begin);
    if (risesDuring) {
      return t(`detail.begin.${type.type}Rise`, { time });
    }
    return t("detail.begin.start", { time });
  }

  function getEndText(): string {
    const time = formatMoment(end, best);
    if (setsDuring) {
      return t(`detail.end.${type.type}Set`, { time });
    }
    return t("detail.end.finish", { time });
  }

  const direction = t(`detail.directions.${DIRECTIONS[Math.round(view.azimuth / 45) % 8]}`);
  const body = t(`detail.body.${type.type}`);
  let position: string;
  if (best.getTime() === begin.getTime()) {
    position = t("detail.position.rising", { body, direction });
  } else if (best.getTime() === end.getTime()) {
    position = t("detail.position.setting", { body, direction });
  } else {
    const altitude = Math.round(view.altitude);
    const height = t(`detail.height.${getHeightKey(altitude)}`, { altitude });
    position = t(`detail.position.${type.type}Up`, { direction, height });
  }

  const sentences = [
    getVisibleText(),
    t("detail.course", {
      begin: getBeginText(),
      best: t(`detail.best.${getBestKey(view)}`, {
        time: formatMoment(best, begin),
        duration: formatDuration(t, type.type, view.fullSeconds),
        percent: getPercent(view.obscuration),
      }),
      end: getEndText(),
    }),
    position,
  ];

  // en-CA 的格式為 2027-08-02，可直接比較先後
  const localDay = getFormatter("en-CA", {
    timeZone: city.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(best);
  const titleDay = eclipse.peak.toISOString().slice(0, 10);

  return (
    <>
      <p className="text-lg leading-relaxed text-pretty">
        {/* 英文句子之間需要空格，中文不用 */}
        {sentences.join(locale === "en" ? " " : "")}
      </p>
      {localDay !== titleDay && (
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          {t(localDay > titleDay ? "detail.localDate.later" : "detail.localDate.earlier", {
            city: cityName,
            date: formatFullDate(best, locale, city.timeZone),
          })}
        </p>
      )}
    </>
  );
}

function getHeightKey(altitude: number) {
  if (altitude < 10) {
    return "lowest";
  }
  if (altitude < 30) {
    return "low";
  }
  if (altitude < 60) {
    return "middle";
  }
  return "high";
}

function getBestKey({ type, begin, best, end, fullSeconds }: EclipseView) {
  const isAtBegin = best.getTime() === begin.getTime();
  const isAtEnd = best.getTime() === end.getTime();

  if (type.type === "solar") {
    if (isAtBegin) {
      return "solarSunrise";
    }
    if (isAtEnd) {
      return "solarSunset";
    }
    if (type.kind === "total") {
      return "solarTotal";
    }
    return type.kind === "annular" ? "solarAnnular" : "solarPartial";
  }

  const isPeakHidden = isAtBegin || isAtEnd;
  if (type.kind === "total") {
    if (fullSeconds === 0) {
      return "lunarTotalMissed";
    }
    return isPeakHidden ? "lunarTotalCut" : "lunarTotal";
  }
  if (type.kind === "partial") {
    return isPeakHidden ? "lunarPartialCut" : "lunarPartial";
  }
  return isPeakHidden ? "lunarPenumbralCut" : "lunarPenumbral";
}

function NotVisibleAnswer({
  eclipse,
  elsewhere,
  facts,
  city,
}: {
  eclipse: EclipseSummary;
  elsewhere: { count: number; ids: CityId[] };
  facts: EclipseFacts | null;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const { count, ids } = elsewhere;
  const values = { city: t(`cities:${city.id}`), kind: getKindName(t, eclipse) };

  function getOtherPlaces() {
    if (ids.length === 0) {
      if (facts?.type === "solar") {
        return t("detail.notVisible.greatest", { place: getPlaceName(t, facts) });
      }
      return t("detail.notVisible.noCity");
    }
    return (
      <Trans
        t={t}
        i18nKey={count > ids.length ? "detail.notVisible.someCities" : "detail.notVisible.cities"}
        values={{ count }}
        components={{ cities: <CityLinks ids={ids} /> }}
      />
    );
  }

  const isPenumbral = eclipse.kind === "penumbral";

  return (
    <p className="text-lg leading-relaxed text-pretty">
      {t(`detail.notVisible.${isPenumbral ? "penumbral" : eclipse.type}`, values)}
      {locale === "en" && " "}
      {getOtherPlaces()}
      {isPenumbral && (
        <>
          {locale === "en" && " "}
          {t("detail.notVisible.penumbralNote")}
        </>
      )}
    </p>
  );
}

/** 城市名稱的清單，點選後切換觀測城市 */
function CityLinks({ ids }: { ids: CityId[] }) {
  const { t } = useTranslation("cities");
  const { locale } = useLocale();
  const parts = new Intl.ListFormat(locale).formatToParts(ids.map((id) => t(id)));
  let index = 0;

  return parts.map(({ type, value }) => {
    if (type === "literal") {
      return <Fragment key={`literal-${index}`}>{value}</Fragment>;
    }
    const id = ids[index++];
    return (
      <Link
        key={id}
        to={{ search: `?city=${id}` }}
        className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      >
        {value}
      </Link>
    );
  });
}
