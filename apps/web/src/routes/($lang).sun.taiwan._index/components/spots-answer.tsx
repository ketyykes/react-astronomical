import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatDate, formatTime } from "@/lib/format-time";
import { formatSpotTime, formatWhen, TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

import type { SpotGroup } from "../spot-list.server";

// 雲最少的列出幾個
const MAX_CLEAREST = 3;

/** 第一個畫面的答案：高山與平地哪裡最早看得到日出，以及為什麼比新聞寫的晚 */
export function SpotsAnswer({
  sunrise,
  today,
  now,
}: {
  sunrise: SpotGroup;
  today: string;
  now: Date;
}) {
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
      <CloudAnswer sunrise={sunrise} now={now} />
      <p className="text-lg leading-relaxed text-pretty tabular-nums">
        {t("list.example", {
          time: formatSpotTime(alishan.time, locale),
          minutes: alishan.delay,
        })}
      </p>
      <p className="leading-relaxed">{t("list.official")}</p>
    </div>
  );
}

/** 那時候雲最少的地點；日子還早時說明預報什麼時候才有 */
function CloudAnswer({ sunrise, now }: { sunrise: SpotGroup; now: Date }) {
  const { t } = useTranslation("sun-spots");
  const { locale } = useLocale();
  const { cloudsUpdatedAt, isForecastPending } = sunrise;

  if (isForecastPending) {
    return <p className="text-lg leading-relaxed">{t("spot.clouds.pending")}</p>;
  }
  // 太陽已經出來的地點不比較
  const covered = sunrise.items.flatMap(({ id, time, clouds }) =>
    clouds && time > now.getTime() ? { id, ...clouds } : [],
  );
  if (covered.length === 0 || !cloudsUpdatedAt) return null;

  covered.sort((a, b) => a.cover - b.cover);
  const [clearest] = covered;
  const names = covered
    .filter(({ rating, cover }) => rating === clearest.rating && cover < 100)
    .slice(0, MAX_CLEAREST)
    .map(({ id, cover }) => t("list.clouds.item", { name: t(`spots.${id}.name`), cover }))
    .join(t("list.clouds.separator"));
  return (
    <div className="space-y-1">
      <p className="text-lg leading-relaxed font-bold text-pretty tabular-nums">
        {t(`list.clouds.${clearest.cover === 100 ? "overcast" : clearest.rating}`, { names })}
      </p>
      <p className="text-sm text-muted-foreground tabular-nums">
        {t("spot.clouds.updated", {
          date: formatDate(cloudsUpdatedAt, locale, TAIWAN_TIME_ZONE),
          time: formatTime(cloudsUpdatedAt, locale, TAIWAN_TIME_ZONE),
        })}
      </p>
    </div>
  );
}
