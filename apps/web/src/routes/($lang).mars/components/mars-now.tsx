import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { MarsOpposition, MarsStatus } from "@/lib/astronomy/mars.server";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate } from "@/lib/format-time";
import type resources from "@/locales";

import type { MarsViewing } from "../mars-viewing.server";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["mars"]["constellations"];

// 滿月的平均視直徑（角秒）
const MOON_DIAMETER_ARCSEC = 1865;

/** 現在適不適合看火星，以及它在天空中的樣子 */
export function MarsNow({
  status: { magnitude, angularDiameterArcsec, constellation },
  viewing,
  nextOpposition,
}: {
  status: MarsStatus;
  viewing: MarsViewing;
  nextOpposition: MarsOpposition;
}) {
  const { t } = useTranslation("mars");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const moonRatio = Math.round(MOON_DIAMETER_ARCSEC / angularDiameterArcsec / 10) * 10;

  return (
    <ContentSection title={t("now.title")}>
      <p className="max-w-prose text-lg leading-relaxed text-pretty">
        {t(`now.viewing.${viewing}`, { date: formatFullDate(nextOpposition.time, locale, "UTC") })}
      </p>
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
          i18nKey="now.tonight"
          components={{
            tonight: (
              <Link
                to={getCityPath("/")}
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
