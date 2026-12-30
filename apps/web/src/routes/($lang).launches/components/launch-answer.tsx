import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { getLaunchPageUrl, type Launch } from "@/lib/launches";

import { formatNextLaunchTime, getSiteName, parseMission } from "./format-launch";

/** 開頭的答案：下一次發射的時間、火箭、發射場與任務；next 為 null 代表近期的時間都還沒確定 */
export function LaunchAnswer({ next, city }: { next: Launch | null; city: City }) {
  const { t } = useTranslation(["launches", "cities"]);
  const { locale } = useLocale();

  if (!next) {
    return (
      <p className="max-w-prose text-lg leading-relaxed text-pretty">{t("answer.undetermined")}</p>
    );
  }

  const { name, isUnnumbered } = parseMission(next.mission);
  const values = {
    when: formatNextLaunchTime(t, next, locale, city.timeZone, t(`cities:${city.id}`)),
    rocket: next.rocket,
    site: getSiteName(t, next.location),
    mission: name,
  };

  return (
    <div className="max-w-prose space-y-4 text-pretty">
      <p className="text-lg leading-relaxed wrap-anywhere">
        <Trans
          t={t}
          i18nKey={name ? "answer.next" : "answer.nextWithoutMission"}
          values={values}
          components={{ original: <span lang="en" /> }}
        />
        {isUnnumbered && t("answer.unnumbered")}
      </p>
      <p>
        <SourceLink href={getLaunchPageUrl(next.id)}>{t("answer.watch")}</SourceLink>
      </p>
    </div>
  );
}

/** 來源失效且沒有舊資料時的說明 */
export function MissingLaunches() {
  const { t } = useTranslation("launches");

  return (
    <p className="max-w-prose text-lg leading-relaxed text-pretty">
      <Trans
        t={t}
        i18nKey="answer.missing"
        components={{
          spaceDevs: <SourceLink href="https://thespacedevs.com/" />,
          spaceLaunchNow: <SourceLink href="https://spacelaunchnow.app/" />,
        }}
      />
    </p>
  );
}
