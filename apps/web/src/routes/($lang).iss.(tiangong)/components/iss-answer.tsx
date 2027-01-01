import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { IssPass } from "@/lib/astronomy/iss-passes.server";
import { STATION_PATHS } from "@/lib/astronomy/station";
import type { City } from "@/lib/cities";

import { getHighestAnswer, getPassAnswer } from "../pass-text";
import { useStation } from "../station-context";
import { NOW_ID } from "./iss-now";
import { PASSES_ID } from "./pass-table";

const LINK_CLASS =
  "inline-flex min-h-11 items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 開頭的答案：下一次看得到的過境，以及到另一座太空站的連結；passes 為 null 代表沒有可用的軌道資料，無法預報 */
export function IssAnswer({
  passes,
  now,
  city,
}: {
  passes: IssPass[] | null;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["iss", "tiangong", "common", "cities"]);
  const { locale } = useLocale();
  const station = useStation();
  const getCityPath = useCityPath();
  const other = station.id === "iss" ? "tiangong" : "iss";

  function getAnswer() {
    if (!passes) {
      return (
        <Trans
          t={t}
          i18nKey={station.id === "tiangong" ? "tiangong:missing" : "answer.missing"}
          components={{
            nasa: <SourceLink href="https://www.nasa.gov/spot-the-station/" />,
            heavensAbove: <SourceLink href="https://www.heavens-above.com/" />,
          }}
        />
      );
    }
    if (passes.length === 0) {
      return t("answer.none", { station: station.name, city: t(`cities:${city.id}`) });
    }
    // 英文句子之間需要空格，中文不用
    return [
      getPassAnswer(t, { station: station.id, pass: passes[0], now, city, locale }),
      getHighestAnswer(t, { passes, now, city, locale }),
    ]
      .filter(Boolean)
      .join(locale === "en" ? " " : "");
  }

  return (
    <div className="space-y-2">
      <p className="max-w-prose text-lg leading-relaxed text-pretty">{getAnswer()}</p>
      <div className="flex flex-wrap gap-x-6">
        {passes && passes.length > 0 && (
          <a href={`#${PASSES_ID}`} className={LINK_CLASS}>
            {t("passes.link")}
          </a>
        )}
        {/* 沒有軌道資料時頁面上沒有目前位置 */}
        {passes && (
          <a href={`#${NOW_ID}`} className={LINK_CLASS}>
            {t("now.link")}
          </a>
        )}
        <Link to={getCityPath(STATION_PATHS[other])} className={LINK_CLASS}>
          {t(`switchTo.${other}`)}
        </Link>
      </div>
    </div>
  );
}
