import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { DESTINATIONS, getAcceleratedTrip } from "@/lib/physics/time-dilation";

import { formatYears } from "../dilation-format";

const ROCKET = "https://math.ucr.edu/home/baez/physics/Relativity/SR/Rocket/rocket.html";

/** 不是等速，而是一路加速再減速時，到同樣四個目的地要多久 */
export function AcceleratedTrips() {
  const { t } = useTranslation("time-dilation");
  const { locale } = useLocale();

  return (
    <ContentSection title={t("accelerated.title")}>
      <div className="max-w-prose space-y-4 leading-relaxed text-pretty">
        <p>{t("accelerated.answer")}</p>
        <dl className="border-t border-foreground tabular-nums">
          {DESTINATIONS.map(({ id, lightYears }) => {
            const { travelerYears, earthYears } = getAcceleratedTrip(lightYears);
            return (
              <div
                key={id}
                className="flex flex-wrap items-baseline justify-between gap-x-6 border-b py-2"
              >
                <dt className="font-bold">{t(`destinations.${id}.name`)}</dt>
                <dd className="ml-auto text-right">
                  {t("accelerated.traveler", { years: formatYears(t, travelerYears, locale) })}{" "}
                  <span className="block text-sm text-muted-foreground">
                    {t("accelerated.earth", { years: formatYears(t, earthYears, locale) })}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
        <p>
          <Trans
            t={t}
            i18nKey="accelerated.limit"
            components={{ rocket: <SourceLink href={ROCKET} /> }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
