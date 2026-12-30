import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { getSpotPath } from "@/lib/sun-spots/spot-format";

import type { SpotDetails } from "../spot-details.server";

/** 計算用的位置 */
export function SpotPlace({
  details: { id, elevation, latitude, longitude, selectedDate },
}: {
  details: SpotDetails;
}) {
  const { t } = useTranslation("sun-spots");
  const getCityPath = useCityPath();

  return (
    <ContentSection title={t("spot.place.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        <p className="first-letter:uppercase">
          {t("spot.place.text", {
            place: t(`spots.${id}.place`),
            elevation: elevation.toLocaleString("en"),
            latitude: latitude.toFixed(3),
            longitude: longitude.toFixed(3),
          })}
        </p>
        <p>
          {/* 附近就差很多的地點，寫出差多少 */}
          {id === "wuling" || id === "waiao" ? t(`spot.place.nearby.${id}`) : t("spot.place.note")}
        </p>
        {id === "alishan" && (
          <p>
            <Trans
              t={t}
              i18nKey="spot.place.train"
              components={{
                train: <SourceLink href="https://afrts.forest.gov.tw/TI01_2.aspx" />,
              }}
            />
          </p>
        )}
        <p>
          <Link
            to={getCityPath(getSpotPath(selectedDate))}
            className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t("spot.place.all")}
          </Link>
        </p>
      </div>
    </ContentSection>
  );
}
