import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { MoonDisc } from "@/components/moon-disc";
import { useLocale } from "@/hooks/use-locale";
import type { HiddenReason, MilkyWayNight } from "@/lib/astronomy/milky-way";
import type { City } from "@/lib/cities";

import {
  formatDuration,
  formatMoonNote,
  formatNightDate,
  formatNightWindows,
  formatReason,
  getBestValues,
  type TextContext,
} from "../milky-way-format";

const REASONS: HiddenReason[] = ["low", "twilight", "sun", "moon"];

/** 選到的那一晚：時段、最高的位置與月亮。各欄預留最長內容的高度，換日期時下方的版面不移動 */
export function NightDetail({ night, city }: { night: MilkyWayNight; city: City }) {
  const { t } = useTranslation(["milky-way", "sky", "cities", "common"]);
  const { locale } = useLocale();
  const context: TextContext = { t, locale, timeZone: city.timeZone };
  const { moon, reason } = night;

  return (
    <section data-testid="night-detail" className="tabular-nums print:break-inside-avoid">
      <h3 className="text-2xl font-bold">
        <time dateTime={night.date}>
          {t("detail.title", { date: formatNightDate(night.date, locale) })}
        </time>
      </h3>
      <dl className="mt-4 grid gap-x-10 gap-y-4 border-t border-foreground pt-4 sm:grid-cols-3">
        <Item
          title={t("detail.window")}
          reserved={REASONS.map((item) => formatReason(item, t))}
          isLive
        >
          {reason
            ? formatReason(reason, t)
            : t("detail.windowValue", {
                window: formatNightWindows(night, context),
                duration: formatDuration(night.minutes, t),
              })}
        </Item>
        <Item title={t("detail.best")} reserved={[t("detail.bestNone"), t("detail.bestTwilight")]}>
          {getBestText(night, context)}
        </Item>
        <Item
          title={t("detail.moon")}
          reserved={(["none", "thin", "sets", "rises", "bright"] as const).map(
            (key) =>
              `${t("detail.moonValue", { phase: t("sky:moonPhases.waningGibbous"), percent: 88 })}\n${t(`detail.moonNotes.${key}`, { time: "00:00" })}`,
          )}
        >
          <MoonDisc
            phaseAngle={moon.phaseAngle}
            flipped={city.latitude < 0}
            className="mr-2 inline-block size-5 align-[-0.2em]"
          />
          {t("detail.moonValue", {
            phase: t(`sky:moonPhases.${moon.phase}`),
            percent: Math.round(moon.illumination * 100),
          })}
          {"\n"}
          <span className="text-muted-foreground">{formatMoonNote(night, context)}</span>
        </Item>
      </dl>
    </section>
  );
}

function getBestText(night: MilkyWayNight, context: TextContext): string {
  const { t } = context;
  if (night.best) return t("detail.bestValue", getBestValues(night, context));
  return t(night.reason === "twilight" ? "detail.bestTwilight" : "detail.bestNone");
}

/** reserved 是這一欄可能出現的較長內容，以看不見的文字疊在同一格撐出高度；放在 CSS 的 content 才不會被讀到 */
function Item({
  title,
  reserved,
  isLive = false,
  children,
}: {
  title: string;
  reserved: string[];
  isLive?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{title}</dt>
      <dd className="mt-1 grid leading-relaxed text-pretty whitespace-pre-line *:[grid-area:1/1]">
        {reserved.map((text) => (
          <span
            key={text}
            aria-hidden
            data-text={text}
            className="invisible before:content-[attr(data-text)]"
          />
        ))}
        <span aria-live={isLive ? "polite" : undefined}>{children}</span>
      </dd>
    </div>
  );
}
