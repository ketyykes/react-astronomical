import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { getDisplayKp } from "@/lib/aurora/display-kp";
import type { NightMoon } from "@/lib/aurora/nights.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { formatNumber } from "@/lib/format-number";
import { formatDate, getFormatter } from "@/lib/format-time";

import { formatDay, getPeriodText } from "../aurora-format";
import type { LocalDarkNight, LocalNight, LocalNights, LocalOffset } from "../local-nights.server";

type AuroraText = TFunction<["aurora"]>;

const LINK_CLASS =
  "underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 所選地點接下來三晚看得到的機會、天黑時段、Kp、雲量與月光，以及模型目前的機率 */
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
  const getCityPath = useCityPath();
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
      <Probability local={local} place={place} />
      {nights.every(({ darkness }) => darkness === "none") ? (
        <p className="border-t border-foreground pt-4 leading-relaxed text-pretty not-first:mt-6">
          {t("nights.allNone")}
        </p>
      ) : (
        <>
          <ol className="border-t border-foreground not-first:mt-6">
            {nights.map((night) => (
              <NightRow key={night.date} night={night} hasKpForecast={hasKpForecast} />
            ))}
          </ol>
          <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
            <Trans
              t={t}
              i18nKey="nights.rules"
              components={{
                stargazing: <Link to={getCityPath("/stargazing")} className={LINK_CLASS} />,
                moon: <Link to={getCityPath("/moon")} className={LINK_CLASS} />,
              }}
            />
          </p>
        </>
      )}
    </ContentSection>
  );
}

/** 模型算出的機率，只代表大約一小時後 */
function Probability({
  local: { probability, isDarkNow },
  place,
}: {
  local: LocalNights;
  place: AuroraPlace;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  if (!probability) {
    return null;
  }

  const hemisphere = place.latitude > 0 ? "north" : "south";
  const isHigherPoleward = probability.poleward > probability.overhead;
  const sentences = [
    t(`nights.${isHigherPoleward ? "chance" : "chanceSame"}.${hemisphere}`, {
      place: t(`places.${place.id}`),
      ...probability,
    }),
  ];
  if (!isDarkNow) {
    sentences.push(t("nights.daylight"));
  } else if (isHigherPoleward) {
    sentences.push(t("nights.distant"));
  }

  return (
    <p className="max-w-prose leading-relaxed text-pretty tabular-nums">
      {sentences.join(locale === "en" ? " " : "")}
    </p>
  );
}

function NightRow({ night, hasKpForecast }: { night: LocalNight; hasKpForecast: boolean }) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const date = new Date(night.date);
  const bestText = night.darkness !== "none" && getBestText(t, night);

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
        <div>
          <p className="font-bold">{t(`nights.chances.${night.chance}`)}</p>
          {bestText && <p className="mt-1 tabular-nums">{bestText}</p>}
          <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-[3fr_2fr]">
            <Fact label={t("nights.dark")}>{getDarkText(t, night)}</Fact>
            <Fact label={t("nights.kp")} note={getKpNote(t, night.kp)}>
              {getKpText(t, night.kp, hasKpForecast)}
            </Fact>
            <Fact
              label={t("nights.cloud")}
              note={night.cloud?.isPartial ? t("nights.partial") : null}
            >
              {night.cloud ? `${night.cloud.average}%` : t("nights.cloudNone")}
            </Fact>
            <Fact label={t("nights.moon")}>{getMoonText(t, night.moon)}</Fact>
          </dl>
        </div>
      )}
    </li>
  );
}

function Fact({
  label,
  note = null,
  children,
}: {
  label: string;
  // 數值下方的小字
  note?: string | null;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-pretty tabular-nums">
        {children}
        {note && <span className="block text-sm text-muted-foreground"> {note}</span>}
      </dd>
    </div>
  );
}

function getDarkText(t: AuroraText, night: LocalDarkNight): string {
  if (night.darkness === "allDay") {
    return t("nights.allDay");
  }
  if (night.isInProgress) {
    return t("nights.until", { end: night.end });
  }
  return getPeriodText(t, night);
}

/** 不是整晚都一樣時，寫出最好的一段與那時的 Kp、雲量 */
function getBestText(t: AuroraText, { chance, best }: LocalDarkNight): string | null {
  if (!best || best.isWholeNight || chance === "slim") {
    return null;
  }
  let key: "best" | "bestCloudy" | "bestNoCloud" = "best";
  if (chance === "cloudy") key = "bestCloudy";
  if (best.cloud === null) key = "bestNoCloud";
  return t(`nights.${key}`, {
    window: getPeriodText(t, best),
    kp: getDisplayKp(best.kp.max, best.kp.stormScale),
    cloud: best.cloud,
  });
}

/** 最高的 Kp 不是來自三天預報，或預報還沒涵蓋整晚 */
function getKpNote(t: AuroraText, kp: LocalDarkNight["kp"]): string | null {
  if (kp?.source === "warning") return t("nights.kpWarning");
  if (kp?.source === "nowcast") return t("nights.kpNowcast");
  return kp?.isPartial ? t("nights.partial") : null;
}

function getKpText(t: AuroraText, kp: LocalDarkNight["kp"], hasKpForecast: boolean): string {
  if (!kp) {
    return t(hasKpForecast ? "nights.kpNone" : "nights.missing");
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
