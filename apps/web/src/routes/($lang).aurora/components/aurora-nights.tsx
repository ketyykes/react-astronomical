import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { NightKp, NightMoon } from "@/lib/aurora/nights.server";
import { AURORA_PLACES, type AuroraPlace } from "@/lib/aurora/places";
import { formatNumber } from "@/lib/format-number";
import { formatDate, getFormatter } from "@/lib/format-time";

import { formatDay, getDisplayKp } from "../aurora-format";
import type { LocalNight, LocalNights, LocalOffset } from "../local-nights.server";

type AuroraText = TFunction<["aurora"]>;

/** 所選地點接下來三晚的天黑時段、Kp 與月光，以及模型目前的機率 */
export function AuroraNights({
  local,
  place,
  hasKpForecast,
}: {
  local: LocalNights;
  place: AuroraPlace;
  hasKpForecast: boolean;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const { offset, offsetChange, nights } = local;
  const placeName = t(`places.${place.id}`);
  const direction = offset.fromTaipei < 0 ? "behind" : "ahead";
  const formatUtcOffset = ({ fromUtc }: LocalOffset) =>
    fromUtc === 0 ? "UTC" : `UTC${fromUtc > 0 ? "+" : ""}${formatNumber(fromUtc, locale)}`;
  const offsetValues = {
    place: placeName,
    hours: Math.abs(offset.fromTaipei),
    utcOffset: formatUtcOffset(offset),
  };

  return (
    <ContentSection
      title={t("nights.title", { place: placeName })}
      note={
        offsetChange
          ? t(`nights.noteWithChange.${direction}`, {
              ...offsetValues,
              date: formatDay(offsetChange.date, locale),
              nextHours: Math.abs(offsetChange.fromTaipei),
              nextUtcOffset: formatUtcOffset(offsetChange),
            })
          : t(`nights.note.${direction}`, offsetValues)
      }
    >
      <PlaceNavigation placeId={place.id} />
      <Chance local={local} place={place} />
      {nights.every(({ darkness }) => darkness === "none") ? (
        <p className="mt-6 border-t border-foreground pt-4 leading-relaxed text-pretty">
          {t("nights.allNone")}
        </p>
      ) : (
        <>
          <ol className="mt-6 border-t border-foreground">
            {nights.map((night) => (
              <NightRow key={night.date} night={night} hasKpForecast={hasKpForecast} />
            ))}
          </ol>
          <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
            {t("nights.rules")}
          </p>
        </>
      )}
    </ContentSection>
  );
}

/** 以連結選擇地點，網址可分享，沒有 JavaScript 也能用 */
function PlaceNavigation({ placeId }: { placeId: AuroraPlace["id"] }) {
  const { t } = useTranslation("aurora");
  const [searchParams] = useSearchParams();

  function getLink(id: string) {
    const params = new URLSearchParams(searchParams);
    params.set("place", id);
    // 地圖改為顯示新地點所在的半球
    params.delete("hemisphere");
    return { search: params.toString() };
  }

  return (
    <nav aria-label={t("nights.picker")}>
      <ul className="-mx-2 flex flex-wrap">
        {AURORA_PLACES.map(({ id }) => (
          <li key={id}>
            <Link
              to={getLink(id)}
              preventScrollReset
              aria-current={id === placeId ? "true" : undefined}
              className="flex h-11 min-w-11 items-center justify-center px-2 text-muted-foreground underline decoration-border underline-offset-8 -outline-offset-2 outline-ring hover:text-foreground focus-visible:outline-2 aria-current:font-bold aria-current:text-foreground aria-current:decoration-primary aria-current:decoration-2"
            >
              {t(`places.${id}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Chance({
  local: { chance, isDarkNow },
  place,
}: {
  local: LocalNights;
  place: AuroraPlace;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  if (!chance) {
    return null;
  }

  const hemisphere = place.latitude > 0 ? "north" : "south";
  const isHigherPoleward = chance.poleward > chance.overhead;
  const sentences = [
    t(`nights.${isHigherPoleward ? "chance" : "chanceSame"}.${hemisphere}`, {
      place: t(`places.${place.id}`),
      ...chance,
    }),
  ];
  if (!isDarkNow) {
    sentences.push(t("nights.daylight"));
  } else if (isHigherPoleward) {
    sentences.push(t("nights.distant"));
  }

  return (
    <p className="mt-4 max-w-prose leading-relaxed text-pretty tabular-nums">
      {sentences.join(locale === "en" ? " " : "")}
    </p>
  );
}

function NightRow({ night, hasKpForecast }: { night: LocalNight; hasKpForecast: boolean }) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const date = new Date(night.date);

  return (
    <li
      data-testid="aurora-night"
      className="grid gap-x-4 gap-y-3 border-b py-4 sm:grid-cols-[5.5rem_1fr]"
    >
      <p className="flex flex-wrap items-baseline gap-x-2 sm:block">
        <time dateTime={night.date} className="font-bold tabular-nums">
          {formatDate(date, locale, "UTC", "short")}
        </time>{" "}
        <span className="text-sm text-muted-foreground sm:block">
          {getFormatter(locale, { timeZone: "UTC", weekday: "short" }).format(date)}
          {night.darkness === "night" && night.isInProgress && (
            <span className="font-bold text-foreground"> {t("nights.now")}</span>
          )}
        </span>
      </p>
      {night.darkness === "none" ? (
        <p>{t("nights.none")}</p>
      ) : (
        <dl className="grid grid-cols-[2fr_3fr] gap-4 sm:grid-cols-[2fr_1fr_2fr]">
          <Fact label={t("nights.dark")} className="max-sm:col-span-2">
            {getDarkText(t, night)}
          </Fact>
          <Fact label={t("nights.kp")}>
            {getKpText(t, night.kp, hasKpForecast)}
            {night.kp?.isPartial && (
              <span className="block text-sm text-muted-foreground">{t("nights.kpPartial")}</span>
            )}
          </Fact>
          <Fact label={t("nights.moon")}>{getMoonText(t, night.moon)}</Fact>
        </dl>
      )}
    </li>
  );
}

function Fact({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-pretty tabular-nums">{children}</dd>
    </div>
  );
}

function getDarkText(t: AuroraText, night: Exclude<LocalNight, { darkness: "none" }>): string {
  if (night.darkness === "allDay") {
    return t("nights.allDay");
  }
  if (night.isInProgress) {
    return t("nights.until", { end: night.end });
  }
  const { start, end } = night;
  // 夏末可能過了午夜才天黑，起訖都在隔天
  if (night.startsNextDay) {
    return t("nights.rangeAfterMidnight", { start, end });
  }
  return t(night.endsNextDay ? "nights.rangeNextDay" : "nights.range", { start, end });
}

function getKpText(t: AuroraText, kp: NightKp | null, hasKpForecast: boolean): string {
  if (!kp) {
    return t(hasKpForecast ? "nights.kpNone" : "nights.kpMissing");
  }
  const value = getDisplayKp(kp.max, kp.stormScale);
  return kp.stormScale ? t("nights.kpStorm", { kp: value, scale: kp.stormScale }) : String(value);
}

function getMoonText(t: AuroraText, { illumination, visibility }: NightMoon): string {
  if (visibility === "none") {
    return t("nights.moonNone");
  }
  const percent = Math.round(illumination * 100);
  return t(visibility === "all" ? "nights.moonAll" : "nights.moonPart", { percent });
}
