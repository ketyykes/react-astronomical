import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { STAR_MAGNITUDES } from "@/lib/astronomy/bright-stars";
import type { MarsOpposition, MarsStatus } from "@/lib/astronomy/mars.server";
import type { VisiblePlanetNight } from "@/lib/astronomy/planets.server";
import type { City } from "@/lib/cities";
import { OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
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
const SIRIUS_MAGNITUDE = STAR_MAGNITUDES.sirius;
// 衝那晚最高超過這個仰角（度），前後一個月也不會太低
const COMFORTABLE_ALTITUDE = 25;

/** 現在適不適合看火星、今晚與火星衝那晚在所選城市幾點看，以及它在天空中的樣子 */
export function MarsNow({
  status: { magnitude, angularDiameterArcsec, constellation },
  viewing,
  nights: { tonight, opposition },
  nextOpposition,
  now,
  city,
}: {
  status: MarsStatus;
  viewing: MarsViewing;
  nights: { tonight: MarsNight; opposition: MarsNight | null };
  nextOpposition: MarsOpposition;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["mars", "cities", "common", "sky"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const moonRatio = Math.round(MOON_DIAMETER_ARCSEC / angularDiameterArcsec / 10) * 10;

  const cityName = t(`cities:${city.id}`);

  function describePlanet(planet: VisiblePlanetNight) {
    return {
      city: cityName,
      time: formatTime(planet.bestTime, locale, city.timeZone),
      position: t(planet.altitude >= OVERHEAD_ALTITUDE ? "now.overhead" : "now.direction", {
        direction: t(`common:directions.${getDirectionKey(planet.azimuth)}`),
        altitude: Math.round(planet.altitude),
      }),
    };
  }

  function getTonightText({ date, planet }: MarsNight) {
    if (!planet.isVisible) return null;
    // 含日期，過了午夜才造訪時也不會把當天看成隔天
    const { kind, values } = getNightWindow(planet, date, locale, city.timeZone);
    const window = t(`sky:windows.${kind}`, values);
    if (planet.end <= now) return t("now.tonight.over", { city: cityName, window });
    return t("now.tonight.visible", { ...describePlanet(planet), window });
  }

  function getOppositionText({ date, planet }: MarsNight) {
    const day = formatDate(new Date(`${date}T12:00:00Z`), locale, "UTC");
    if (!planet.isVisible) return t("now.opposition.hidden", { city: cityName, date: day });
    const { kind, values } = getNightWindow(planet, date, locale, city.timeZone);
    const sentences = [
      t("now.opposition.visible", {
        ...describePlanet(planet),
        date: day,
        window: t(`sky:nightWindows.${kind}`, values),
      }),
      t(planet.magnitude < SIRIUS_MAGNITUDE ? "now.brighterThanSirius" : "now.fainterThanSirius"),
    ];
    // 高緯度城市那晚也很低時，前後一個月可能就看不到了
    if (planet.altitude >= COMFORTABLE_ALTITUDE) sentences.push(t("now.anyNight"));
    return sentences.join(locale === "en" ? " " : "");
  }

  const tonightText = getTonightText(tonight);

  return (
    <ContentSection title={t("now.title")}>
      <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty tabular-nums">
        <p>
          <Trans
            t={t}
            i18nKey={`now.viewing.${viewing}`}
            values={{
              city: cityName,
              date: formatFullDate(nextOpposition.time, locale, "UTC"),
            }}
            components={{ date: <span className="whitespace-nowrap" /> }}
          />
        </p>
        {tonightText && <p>{tonightText}</p>}
        {opposition && <p>{getOppositionText(opposition)}</p>}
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
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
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
