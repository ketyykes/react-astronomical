import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatFullDate, formatTime, getDaysBetween, getLocalDate } from "@/lib/format-time";
import { formatLunarDate } from "@/lib/lunar-format";

import { formatMoment, getPhaseText, type MoonText } from "../moon-format";
import type { MoonPage } from "../moon-page.server";
import { MoonNeighbors } from "./moon-neighbors";

/** 第一個畫面的答案：晚上什麼時候看得到月亮，再說明農曆、現在的樣子與下一次滿月、新月 */
export function MoonAnswer({ page }: { page: MoonPage }) {
  const { t } = useTranslation(["moon", "sky", "cities"]);
  const { t: tLunar } = useTranslation("lunar");
  const { locale } = useLocale();
  const { city, now, today, night, current, nextQuarters, superMoon } = page;
  const { timeZone } = city;
  // 今晚的時刻以今天為準，過了午夜就不寫隔天
  const reference = current ? today : night.date;

  const { visibility, festival } = night;
  const headline = t(`answer.visibility.${visibility.kind}`, {
    phase: getPhaseText(t, night),
    time:
      "time" in visibility ? formatMoment(visibility.time, reference, { t, locale, timeZone }) : "",
  });

  const lunar = formatLunarDate(tLunar, night.lunar);
  const lunarText = festival
    ? t("answer.festival", { lunar, festival: tLunar(`festivals.${festival}`) })
    : t("answer.lunar", { lunar });
  // 英文版的讀者多半不用農曆，排到最後
  const details = locale === "en" ? [] : [lunarText];
  if (superMoon) {
    const { year, isLargest } = superMoon;
    details.push(t(isLargest ? "answer.largest" : "answer.super", { year }));
  }
  if (current) {
    details.push(
      t(current.isUp ? "answer.now.up" : "answer.now.down", {
        time: formatTime(now, locale, timeZone),
        percent: Math.round(current.illumination * 100),
      }),
    );
  }

  if (locale === "en") details.push(lunarText);

  return (
    <div data-testid="moon-answer" className="space-y-4">
      {/* 換日期或城市時通知螢幕報讀器 */}
      <p
        aria-live="polite"
        className="text-2xl leading-snug font-bold text-balance tabular-nums first-letter:uppercase"
      >
        {headline}
      </p>
      <p className="text-lg leading-relaxed text-pretty">
        {details.join(locale === "en" ? " " : "")}
      </p>
      <MoonNeighbors page={page} />
      {nextQuarters.map(({ name, time }) => (
        <p key={name} className="text-lg leading-relaxed text-pretty">
          {t(current ? "answer.next" : "answer.following", {
            phase: t(`sky:moonPhases.${name}`),
            date: formatFullDate(time, locale, timeZone),
            time: formatTime(time, locale, timeZone),
            countdown: getCountdown(
              t,
              getDaysBetween(reference, getLocalDate(time, timeZone)),
              current !== null,
            ),
          })}
        </p>
      ))}
    </div>
  );
}

/** 離今天或選的那一天幾天 */
function getCountdown(t: MoonText, days: number, isTonight: boolean): string {
  if (days === 0) return t(isTonight ? "answer.today" : "answer.sameDay");
  if (days === 1) return t(isTonight ? "answer.tomorrow" : "answer.dayAfter");
  return t(isTonight ? "answer.days" : "answer.daysLater", { days });
}
