import { cn } from "@react-astronomical/ui/lib/utils";
import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { PROBES } from "@/lib/astronomy/probes";
import type { ProbeStatus } from "@/lib/astronomy/probes.server";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate } from "@/lib/format-time";
import type resources from "@/locales";

import { formatAu, formatDistance, formatLightTime } from "./format-probe";
import { LiveDistance } from "./live-distance";
import { PROBE_MISSIONS } from "./probe-missions";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["probes"]["constellations"];

/** 發射至今滿幾年；launchDate 為 YYYY-MM-DD */
function getFlightYears(launchDate: string, now: Date): number {
  const today = now.toISOString().slice(0, 10);
  const years = Number(today.slice(0, 4)) - Number(launchDate.slice(0, 4));
  return today.slice(5) < launchDate.slice(5) ? years - 1 : years;
}

export function ProbeList({ probes, now }: { probes: ProbeStatus[]; now: Date }) {
  const { t } = useTranslation("probes");

  return (
    <ContentSection title={t("list.title")} note={t("list.note")}>
      <ul className="-mt-8 divide-y">
        {probes.map((probe) => (
          <ProbeItem key={probe.id} probe={probe} now={now} />
        ))}
      </ul>
    </ContentSection>
  );
}

function ProbeItem({ probe, now }: { probe: ProbeStatus; now: Date }) {
  const { t } = useTranslation("probes");
  const { locale } = useLocale();
  const { id, earthDistanceKm, earthRateKmS, lightTimeSeconds, speedKmS, constellation } = probe;
  const { isActive, source } = PROBE_MISSIONS[id];
  const { launchDate } = PROBES.find((item) => item.id === id)!;

  return (
    <li className="py-8 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-xl font-bold">{t(`probes.${id}`)}</h3>
        <p className="flex items-center gap-2 text-sm">
          {/* 與方向圖相同：實心仍在通訊，空心已失聯 */}
          <span
            className={cn("size-2.5 rounded-full border-2 border-planet", isActive && "bg-planet")}
          />
          {t(isActive ? "list.active" : "list.silent")}
        </p>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey={`list.status.${id}`}
          components={{ nasa: <SourceLink href={source} /> }}
        />
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 max-[22.4rem]:grid-cols-1 sm:grid-cols-4">
        <Fact
          label={t("list.earthDistance")}
          note={t(earthRateKmS < 0 ? "list.approaching" : "list.receding", {
            au: formatAu(t, earthDistanceKm, locale),
            rate: formatNumber(Math.abs(earthRateKmS), locale, 1),
          })}
          className="col-span-full sm:col-span-2"
        >
          <span className="text-2xl min-[22.4rem]:whitespace-nowrap">
            <LiveDistance
              km={earthDistanceKm}
              rateKmS={earthRateKmS}
              now={now}
              spoken={formatDistance(t, earthDistanceKm, locale)}
            />{" "}
            <span aria-hidden="true" className="text-base">
              {t("list.kilometers")}
            </span>
          </span>
        </Fact>
        <Fact label={t("list.lightTime")}>{formatLightTime(t, lightTimeSeconds)}</Fact>
        <Fact label={t("list.speed")}>
          {t("units.speed", { speed: formatNumber(speedKmS, locale, 1) })}
        </Fact>
        <Fact
          label={t("list.launch")}
          note={t("list.years", { years: getFlightYears(launchDate, now) })}
          className="sm:col-span-2"
        >
          <time dateTime={launchDate}>{formatFullDate(new Date(launchDate), locale, "UTC")}</time>
        </Fact>
        <Fact label={t("list.constellation")}>
          {t(`constellations.${constellation as ConstellationKey}`)}
        </Fact>
      </dl>
    </li>
  );
}

function Fact({
  label,
  note,
  className,
  children,
}: {
  label: string;
  note?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 tabular-nums">
        {children}
        {note && <span className="mt-1 block text-sm text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}
