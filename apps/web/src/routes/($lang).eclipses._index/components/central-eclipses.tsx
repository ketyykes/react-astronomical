import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { CentralEclipse } from "@/lib/astronomy/central-eclipses.server";
import type { City } from "@/lib/cities";
import { getPercent } from "@/lib/eclipse-format";
import { formatFullDate } from "@/lib/format-time";

/** 所選城市什麼時候看得到日全食與日環食；推算到 2100 年為止，沒有時直接說沒有 */
export function CentralEclipses({
  total,
  annular,
  taiwanObscuration,
  city,
}: {
  total: CentralEclipse | null;
  annular: CentralEclipse | null;
  // 2070 年台灣南端看得到日全食時，所選城市的遮蔽比例；不是台灣的城市時為 null
  taiwanObscuration: number | null;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const cityName = t(`cities:${city.id}`);

  return (
    <ContentSection title={t("central.title", { city: cityName })} note={t("central.note")}>
      <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
        {total || annular ? (
          <CentralAnswer kind="total" eclipse={total} city={city} />
        ) : (
          <p>{t("central.none.both", { city: cityName })}</p>
        )}
        {taiwanObscuration !== null && (
          <p>{t("central.taiwan", { city: cityName, percent: getPercent(taiwanObscuration) })}</p>
        )}
        {(total || annular) && <CentralAnswer kind="annular" eclipse={annular} city={city} />}
      </div>
    </ContentSection>
  );
}

function CentralAnswer({
  kind,
  eclipse,
  city,
}: {
  kind: "total" | "annular";
  eclipse: CentralEclipse | null;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const cityName = t(`cities:${city.id}`);
  if (!eclipse) return <p>{t(`central.none.${kind}`, { city: cityName })}</p>;

  const { time, slug } = eclipse;
  const date = formatFullDate(time, locale, city.timeZone);

  return (
    <p>
      <Trans
        t={t}
        i18nKey={`central.next.${kind}`}
        values={{ city: cityName, date }}
        components={{
          event: slug ? (
            <Link
              to={getCityPath(`/eclipses/${slug}`)}
              className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
            />
          ) : (
            <b />
          ),
        }}
      />
    </p>
  );
}
