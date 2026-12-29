import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";

import type { SpotDetails } from "../spot-details.server";

/** 計算用的位置 */
export function SpotPlace({
  details: { id, elevation, latitude, longitude },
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
        <p>{t("spot.place.note")}</p>
        <p>
          <Link
            to={getCityPath("/sun/taiwan")}
            className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t("spot.place.all")}
          </Link>
        </p>
      </div>
    </ContentSection>
  );
}
