import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { CONSTELLATION_IDS } from "@/lib/astronomy/constellation-ids";
import type { MeteorShower } from "@/lib/astronomy/meteor-showers";
import { formatDate } from "@/lib/format-time";

function getSpeedKey(speed: number) {
  if (speed < 30) {
    return "slow";
  }
  if (speed < 55) {
    return "medium";
  }
  return "fast";
}

/** 這場流星雨的簡介與每年大致不變的基本資料 */
export function ShowerFactList({ shower }: { shower: MeteorShower }) {
  const { t } = useTranslation("meteors");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { id, activeFrom, activeTo, zhr, zhrRange, speed, parentBody } = shower;

  // 活動期間每年相同，年份只用來組成日期
  const formatMonthDay = (monthDay: string) =>
    formatDate(new Date(`2001-${monthDay}T00:00:00Z`), locale, "UTC");

  const items: { label: string; value: ReactNode; note?: string }[] = [
    {
      label: t("detail.facts.active"),
      value: t("detail.facts.activeRange", {
        from: formatMonthDay(activeFrom),
        to: formatMonthDay(activeTo),
      }),
    },
    {
      label: t("detail.facts.zhr"),
      value: zhrRange
        ? t("detail.facts.zhrRange", { zhr, min: zhrRange[0], max: zhrRange[1] })
        : String(zhr),
      note: t("detail.facts.zhrNote"),
    },
    {
      label: t("detail.facts.speed"),
      value: t("detail.facts.speedValue", {
        speed,
        word: t(`detail.facts.${getSpeedKey(speed)}`),
      }),
    },
    {
      label: t("detail.facts.parent"),
      value: parentBody,
      note: t(`detail.parents.${id}`),
    },
    {
      label: t("detail.facts.radiant"),
      value: (
        <Trans
          t={t}
          i18nKey={`detail.radiants.${id}`}
          components={Object.fromEntries(
            CONSTELLATION_IDS.map((constellationId) => [
              constellationId,
              <Link
                key={constellationId}
                to={getCityPath(`/constellations/${constellationId}`)}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />,
            ]),
          )}
        />
      ),
    },
  ];

  return (
    <ContentSection title={t("detail.facts.title", { name: t(`names.${id}`) })}>
      <p className="leading-relaxed text-pretty">{t(`detail.intros.${id}`)}</p>
      <dl className="mt-6 border-t border-foreground">
        {items.map(({ label, value, note }) => (
          <div
            key={label}
            className="grid gap-x-4 gap-y-1 border-b py-3 sm:grid-cols-[8rem_1fr] sm:items-baseline"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd>
              <span className="tabular-nums">{value}</span>
              {note && (
                <span className="block text-sm leading-relaxed text-muted-foreground first-letter:uppercase">
                  {note}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        <Trans
          t={t}
          i18nKey="detail.facts.source"
          components={{
            imo: <SourceLink href="https://www.imo.net/files/meteor-shower/cal2027.pdf" />,
          }}
        />
      </p>
    </ContentSection>
  );
}
