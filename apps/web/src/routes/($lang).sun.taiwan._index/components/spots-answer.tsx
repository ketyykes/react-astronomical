import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatSpotTime, formatWhen } from "@/lib/sun-spots/spot-format";

import type { SpotGroup } from "../spot-list.server";

/** 第一個畫面的答案：高山與平地哪裡最早看得到日出，以及為什麼比新聞寫的晚 */
export function SpotsAnswer({ sunrise, today }: { sunrise: SpotGroup; today: string }) {
  const { t } = useTranslation(["sun-spots", "common"]);
  const { locale } = useLocale();
  // 清單由早到晚，兩種地形與阿里山都一定有
  const high = sunrise.items.find(({ isHighland }) => isHighland)!;
  const low = sunrise.items.find(({ isHighland }) => !isHighland)!;
  const alishan = sunrise.items.find(({ id }) => id === "alishan")!;

  return (
    <div data-testid="spots-answer" aria-live="polite" className="max-w-prose space-y-4">
      <p className="text-2xl leading-snug font-bold text-pretty tabular-nums">
        {t("list.answer", {
          when: formatWhen(sunrise.date, today, t, locale).trim(),
          high: t(`spots.${high.id}.name`),
          highTime: formatSpotTime(high.time, locale),
          low: t(`spots.${low.id}.name`),
          lowTime: formatSpotTime(low.time, locale),
        })}
      </p>
      <p className="text-lg leading-relaxed text-pretty tabular-nums">
        {t("list.example", {
          time: formatSpotTime(alishan.time, locale),
          minutes: alishan.delay,
        })}
      </p>
    </div>
  );
}
