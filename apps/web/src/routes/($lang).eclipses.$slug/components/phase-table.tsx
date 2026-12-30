import { cn } from "@react-astronomical/ui/lib/utils";
import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import type { City } from "@/lib/cities";
import type { EclipseType } from "@/lib/eclipse-format";

import type { EclipsePhase } from "../eclipse-details.server";
import { LocalTime } from "./local-time";

/** 各階段的時刻：看得到時為當地時刻與仰角，看不到時改列世界時供對照 */
export function PhaseTable({
  localType,
  phases,
  isVisible,
  isPast,
  isStreamedSoon,
  city,
}: {
  // 所選城市看到的類型，看不到時為全球類型
  localType: EclipseType;
  phases: EclipsePhase[];
  isVisible: boolean;
  isPast: boolean;
  // 直播頁已經列出或即將列出這一次
  isStreamedSoon: boolean;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const cityName = t(`cities:${city.id}`);
  const { type, kind } = localType;

  function getNote(): string {
    if (!isVisible) {
      return t(isPast ? "detail.phases.notePast" : "detail.phases.noteNotVisible", {
        city: cityName,
      });
    }
    return t(kind === "annular" ? "detail.phases.noteAnnular" : "detail.phases.note", {
      city: cityName,
    });
  }

  function getPhaseName({ id, isBest }: EclipsePhase): string {
    if (id === "rise" || id === "set") {
      const name = t(`detail.phases.${type}${id === "rise" ? "Rise" : "Set"}`);
      return type === "solar" && isBest ? `${name}${t("detail.phases.deepest")}` : name;
    }
    if (!isVisible && type === "solar" && id !== "peak") {
      // 全環食的路徑兩端都是環食，中段才是全食
      const name =
        id === "totalBegin" || id === "totalEnd"
          ? `${id}.${kind === "total" ? "total" : "annular"}`
          : id;
      return t(`detail.phases.global.${name}` as "detail.phases.global.partialBegin");
    }
    if (kind === "annular" && (id === "totalBegin" || id === "totalEnd")) {
      return t(`detail.ring.${id}`);
    }
    return t(`contacts.${id}`);
  }

  return (
    <ContentSection title={t("detail.phases.title")} note={getNote()}>
      <table aria-label={t("detail.phases.title")} className="w-full text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
            <th scope="col">{t("detail.phases.phase")}</th>
            {isVisible ? (
              <>
                <th scope="col">{t("detail.phases.localTime")}</th>
                <th scope="col" className="text-right">
                  {t(`detail.phases.altitude.${type}`)}
                </th>
              </>
            ) : (
              <>
                <th scope="col">{t("detail.phases.utc")}</th>
                <th scope="col">{t("detail.phases.cityTime", { city: cityName })}</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {phases.map((phase) => {
            const { id, time, altitude, isBest } = phase;
            const isBelow = altitude !== null && altitude <= 0;
            return (
              <tr
                key={id}
                className={cn(
                  "border-b *:py-3 *:align-baseline *:not-last:pr-3",
                  isBest && "font-bold",
                  // 日出日落那一刻仰角恰為 0，仍算看得到
                  isBelow && !isBest && "text-muted-foreground",
                )}
              >
                <th scope="row" className={isBest ? "font-bold" : "font-normal"}>
                  {getPhaseName(phase)}
                </th>
                {isVisible ? (
                  <>
                    <td>
                      <LocalTime time={time} timeZone={city.timeZone} />
                    </td>
                    <td className="text-right">
                      {isBelow && id !== "rise" && id !== "set"
                        ? t("detail.phases.belowHorizon")
                        : `${Math.max(0, Math.round(altitude ?? 0))}°`}
                    </td>
                  </>
                ) : (
                  <>
                    <td>
                      <LocalTime time={time} timeZone="UTC" />
                    </td>
                    <td>
                      <LocalTime time={time} timeZone={city.timeZone} />
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!isVisible && isStreamedSoon && kind !== "penumbral" && (
        <p className="mt-4 text-sm leading-relaxed text-pretty">
          <Trans
            t={t}
            i18nKey="detail.phases.live"
            components={{ live: <SourceLink href="https://www.timeanddate.com/live/" /> }}
          />
        </p>
      )}
    </ContentSection>
  );
}
