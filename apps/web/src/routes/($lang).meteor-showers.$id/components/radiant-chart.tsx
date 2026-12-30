import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SkyChartFigure } from "@/components/sky-chart/sky-chart";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { toLocalMoment } from "@/lib/astronomy/sky-time";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";

import { isOverhead } from "../is-overhead";
import type { GuideStarId } from "../radiant-sky.server";
import type { ShowerDetails } from "../shower-details.server";

/** 顆數最多那一刻的星圖，標出輻射點，並用一顆好認的亮星說明在哪裡 */
export function RadiantChart({
  best,
  sky: { chart, moon, radiant, guide },
  shower,
  city,
}: {
  best: NonNullable<ShowerDetails["best"]>;
  sky: NonNullable<ShowerDetails["sky"]>;
  shower: ShowerDetails["shower"];
  city: City;
}) {
  const { t } = useTranslation(["meteors", "cities", "common", "sky"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const moment = {
    date: formatDate(best.time, locale, city.timeZone),
    time: formatTime(best.time, locale, city.timeZone),
  };
  const cityName = t(`cities:${city.id}`);
  const star = t(`detail.sky.guides.${shower.id}`);
  const search = new URLSearchParams({ ...toLocalMoment(best.time.getTime(), city.timeZone) });

  // 首頁的星圖沒有標名稱的那幾顆，寫在流星雨的語系檔
  function getStarName(id: GuideStarId): string {
    if (id === "alkaid" || id === "enif" || id === "mirfak") {
      return t(`detail.sky.stars.${id}`);
    }
    return t(`sky:stars.${id}`);
  }

  function getGuideText({ side, degrees }: NonNullable<typeof guide>): string {
    return t("detail.sky.guide", {
      star,
      side: t(`detail.sky.sides.${side}`),
      degrees: Math.round(degrees),
    });
  }

  return (
    <ContentSection title={t("detail.sky.title")} note={t("detail.sky.note", { city: cityName })}>
      <div className="space-y-6">
        {guide && (
          <p className="max-w-prose text-lg leading-relaxed text-pretty">{getGuideText(guide)}</p>
        )}
        <SkyChartFigure
          chart={chart}
          moon={moon}
          city={city}
          radiant={{
            ...radiant,
            text: t("detail.sky.radiant"),
            star: guide
              ? { id: guide.id, x: guide.x, y: guide.y, text: getStarName(guide.id) }
              : undefined,
          }}
          label={t(
            isOverhead(best.radiantAltitude) ? "detail.sky.labelOverhead" : "detail.sky.label",
            {
              ...moment,
              city: cityName,
              direction: t(`common:directions.${getDirectionKey(best.radiantAzimuth)}`),
              altitude: Math.round(best.radiantAltitude),
            },
          )}
          caption={t("detail.sky.caption", moment)}
        />
        <div>
          <Link
            to={getCityPath(`/sky?${search}`)}
            className="inline-flex min-h-11 items-center font-bold underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t("detail.sky.link")}
          </Link>
          <p className="text-sm text-muted-foreground">
            <Trans
              t={t}
              i18nKey="detail.sky.source"
              components={{
                imo: <SourceLink href="https://www.imo.net/resources/glossary/" />,
              }}
            />
          </p>
        </div>
      </div>
    </ContentSection>
  );
}
