import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatFullDate } from "@/lib/format-time";
import type { LandingMission } from "@/lib/landings/landing-page.server";

/** 開頭的答案：登陸次數與最近一次，每句都可單獨引用 */
export function MoonLandingsAnswer({
  missions,
  dataDate,
}: {
  missions: LandingMission[];
  dataDate: string;
}) {
  const { t } = useTranslation("moon-landings");
  const { locale } = useLocale();
  const latest = missions.at(-1)!;

  return (
    <div className="mt-6 max-w-prose space-y-3">
      <p className="text-lg leading-relaxed text-pretty">
        {t("answer", {
          date: formatFullDate(new Date(dataDate), locale, "UTC"),
          count: missions.length,
          crewed: missions.filter(({ isCrewed }) => isCrewed).length,
          tipped: missions.filter(({ outcome }) => outcome === "tipped").length,
          latest: latest.name,
          latestDate: formatFullDate(new Date(latest.date), locale, "UTC"),
        })}
      </p>
      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{t("scope")}</p>
    </div>
  );
}
