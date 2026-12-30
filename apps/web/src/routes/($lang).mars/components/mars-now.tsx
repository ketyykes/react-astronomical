import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { MarsOpposition, MarsStatus } from "@/lib/astronomy/mars.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";
import { getNightWindow } from "@/lib/night-window";
import type resources from "@/locales";

import type { MarsNight, MarsViewing } from "../mars-viewing.server";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["mars"]["constellations"];

// 滿月的平均視直徑（角秒）
const MOON_DIAMETER_ARCSEC = 1865;
// 全天最亮的恆星
const SIRIUS_MAGNITUDE = -1.46;
// 仰角高於此值（度）時方位已難以分辨，改說在頭頂
const OVERHEAD_ALTITUDE = 80;

/** 現在適不適合看火星、今晚與火星衝那晚在所選城市幾點看，以及它在天空中的樣子 */
export function MarsNow({
  status: { magnitude, angularDiameterArcsec, constellation },
  viewing,
  nights: { tonight, opposition },
  nextOpposition,
  city,
}: {
  status: MarsStatus;
  viewing: MarsViewing;
  nights: { tonight: MarsNight; opposition: MarsNight | null };
  nextOpposition: MarsOpposition;
  city: City;
}) {
  const { t } = useTranslation(["mars", "cities", "common", "sky"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const moonRatio = Math.round(MOON_DIAMETER_ARCSEC / angularDiameterArcsec / 10) * 10;

  function describeNight(kind: "tonight" | "opposition", { date, planet }: MarsNight) {
    const values = {
      city: t(`cities:${city.id}`),
      date: formatDate(new Date(`${date}T12:00:00Z`), locale, "UTC"),
    };
    if (!planet.isVisible) return t(`now.${kind}.hidden`, values);
    const { kind: windowKind, values: times } = getNightWindow(planet, date, locale, city.timeZone);
    return t(`now.${kind}.visible`, {
      ...values,
      window: t(`sky:nightWindows.${windowKind}`, times),
      time: formatTime(planet.bestTime, locale, city.timeZone),
      position: t(planet.altitude >= OVERHEAD_ALTITUDE ? "now.overhead" : "now.direction", {
        direction: t(`common:directions.${getDirectionKey(planet.azimuth)}`),
        altitude: Math.round(planet.altitude),
      }),
    });
  }

  return (
    <ContentSection title={t("now.title")}>
      <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty tabular-nums">
        <p>
          <Trans
            t={t}
            i18nKey={`now.viewing.${viewing}`}
            values={{ date: formatFullDate(nextOpposition.time, locale, "UTC") }}
            components={{ date: <span className="whitespace-nowrap" /> }}
          />
        </p>
        <p>{describeNight("tonight", tonight)}</p>
        {opposition && (
          <p>
            {describeNight("opposition", opposition)}
            {opposition.planet.isVisible && (
              <>
                {locale === "en" && " "}
                {t(
                  opposition.planet.magnitude < SIRIUS_MAGNITUDE
                    ? "now.brighterThanSirius"
                    : "now.fainterThanSirius",
                )}
              </>
            )}
          </p>
        )}
      </div>
      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
        <Fact label={t("now.magnitude")} note={t("now.magnitudeNote")}>
          {formatNumber(magnitude, locale, 1)}
        </Fact>
        <Fact label={t("now.diameter")} note={t("now.diameterNote", { ratio: moonRatio })}>
          {t("units.arcsec", { arcsec: formatNumber(angularDiameterArcsec, locale, 1) })}
        </Fact>
        <Fact label={t("now.constellation")}>
          {t(`constellations.${constellation as ConstellationKey}`)}
        </Fact>
      </dl>
      <p className="mt-8 leading-relaxed text-pretty">
        <Trans
          t={t}
          i18nKey="now.links"
          components={{
            planets: (
              <Link
                to={getCityPath("/planets")}
                className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
    </ContentSection>
  );
}

function Fact({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 tabular-nums">
        <span className="text-2xl">{children}</span>
        {note && <span className="mt-1 block text-sm text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}
