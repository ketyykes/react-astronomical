import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { getCoordinatedMarsTime } from "@/lib/mars-units";

function formatMarsTime(date: Date): string {
  const { hours, minutes, seconds } = getCoordinatedMarsTime(date);
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

/**
 * 協調火星時，以載入時刻加上經過時間推算。
 * 持續變動的數字不給螢幕報讀器，改讀載入時的固定句子。
 */
export function MarsClock({ now }: { now: Date }) {
  const { t } = useTranslation("mars");
  // 火星秒比地球秒稍長，更新得比每秒密一些，跳動才平均
  const elapsedMs = useElapsedMs(now, 500);

  return (
    <ContentSection title={t("clock.title")} note={t("clock.note")}>
      <p className="sr-only">{t("clock.spoken", { time: formatMarsTime(now).slice(0, 5) })}</p>
      <div>
        <p data-md-skip className="text-sm text-muted-foreground">
          {t("clock.label")}
        </p>
        <p
          aria-hidden="true"
          data-testid="mars-clock"
          className="mt-2 text-[clamp(2.5rem,11vw,6rem)] leading-none tabular-nums"
        >
          {formatMarsTime(new Date(now.getTime() + elapsedMs))}
        </p>
      </div>
      <p className="mt-6 max-w-prose leading-relaxed text-pretty">{t("clock.explain")}</p>
    </ContentSection>
  );
}
