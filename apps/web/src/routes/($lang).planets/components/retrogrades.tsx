import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { getRetrogrades, Retrograde } from "@/lib/astronomy/retrogrades.server";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate, getLocalDate } from "@/lib/format-time";

/** 水星目前或下一次的逆行，接下來幾次的日期，以及其他行星的下一次；日期是所選城市的當地日期 */
export function Retrogrades({
  retrogrades: { mercury, others },
  now,
  city,
}: {
  retrogrades: ReturnType<typeof getRetrogrades>;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const [current] = mercury;
  if (!current) return null;

  const getYear = (date: Date) => getLocalDate(date, city.timeZone).slice(0, 4);
  // 同一年結束時不重複寫年份；英文的年份在後面，兩邊都寫比較清楚
  const formatRange = ({ start, end }: Retrograde) => ({
    start: formatFullDate(start, locale, city.timeZone),
    end:
      locale === "zh-TW" && getYear(start) === getYear(end)
        ? formatDate(end, locale, city.timeZone)
        : formatFullDate(end, locale, city.timeZone),
  });
  const rows = [
    { key: "mercury", periods: mercury },
    ...others.map((other) => ({ key: other.planet, periods: [other] })),
  ] as const;

  return (
    <ContentSection
      title={t("retrograde.title")}
      note={t("retrograde.note", { city: t(`cities:${city.id}`) })}
    >
      <div className="max-w-prose space-y-4 text-pretty">
        <p className="text-lg leading-relaxed tabular-nums">
          {t(current.start <= now ? "retrograde.now" : "retrograde.next", formatRange(current))}
        </p>
        <p className="leading-relaxed">
          <Trans
            t={t}
            i18nKey="retrograde.explain"
            components={{
              earthsky: (
                <SourceLink href="https://earthsky.org/astronomy/what-is-retrograde-motion/" />
              ),
            }}
          />
        </p>
      </div>
      <dl className="mt-6 border-t border-foreground">
        {rows.map(({ key, periods }) => (
          <div
            key={key}
            className="grid grid-cols-[minmax(4rem,auto)_minmax(0,1fr)] gap-x-6 border-b py-3 sm:grid-cols-[7rem_minmax(0,1fr)]"
          >
            <dt className="font-bold">{t(`names.${key}`)}</dt>
            {/* 只在空格處換行，窄螢幕才不會把「28日」拆成兩行 */}
            <dd className="space-y-1 tabular-nums min-[22.4rem]:break-keep">
              {periods.map((period) => (
                <p key={period.start.toISOString()}>
                  {t(
                    period.start <= now ? "retrograde.ongoing" : "retrograde.range",
                    formatRange(period),
                  )}
                </p>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </ContentSection>
  );
}
