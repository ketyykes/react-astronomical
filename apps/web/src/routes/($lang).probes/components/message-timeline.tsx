import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { ProbeStatus } from "@/lib/astronomy/probes.server";
import { formatNumber } from "@/lib/format-number";

import { formatLightTime } from "./format-probe";

/** 對航海家一號說聲嗨：訊號抵達與最快收到回覆要多久 */
export function MessageTimeline({ probe }: { probe: ProbeStatus }) {
  const { t } = useTranslation("probes");
  const { locale } = useLocale();
  const { lightTimeSeconds, sunRateKmS } = probe;
  const movedKm = sunRateKmS * lightTimeSeconds;

  const steps = [
    { time: t("message.send"), detail: t("message.sendDetail") },
    {
      time: t("message.arrive", { lightTime: formatLightTime(t, lightTimeSeconds) }),
      detail: t("message.arriveDetail", {
        tenThousandKm: formatNumber(movedKm / 1e4, locale),
        millionKm: formatNumber(movedKm / 1e6, locale, 1),
      }),
    },
    {
      time: t("message.reply", { lightTime: formatLightTime(t, lightTimeSeconds, 2) }),
      detail: t("message.replyDetail"),
    },
  ];

  return (
    <ContentSection title={t("message.title")} note={t("message.note")}>
      <ol className="border-l border-foreground sm:grid sm:grid-cols-3 sm:border-t sm:border-l-0">
        {steps.map(({ time, detail }) => (
          <li
            key={time}
            className="relative pb-8 pl-6 last:pb-0 sm:pt-6 sm:pr-6 sm:pb-0 sm:pl-0 sm:last:pr-0"
          >
            <span className="absolute top-2 -left-[5.5px] size-2.5 rounded-full bg-foreground sm:-top-[5.5px] sm:left-0" />
            <p className="text-xl font-bold tabular-nums">{time}</p>
            <p className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">
              {detail}
            </p>
          </li>
        ))}
      </ol>
    </ContentSection>
  );
}
