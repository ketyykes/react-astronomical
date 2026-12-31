import { cn } from "@react-astronomical/ui/lib/utils";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { MoonNight } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatMoonDistance } from "@/lib/format-moon-distance";
import { formatDate, formatTime } from "@/lib/format-time";
import { getMoonLitShape } from "@/lib/moon-shape";

import { getPhaseText } from "../moon-format";

/** 那天晚上的月面：月球正面的影像，沒照到太陽的部分變暗。即時的月面出現後淡出 */
export function MoonDiscPhoto({ night, city }: { night: MoonNight; city: City }) {
  const { t } = useTranslation(["moon", "cities"]);
  const clipId = useId();
  const isSouthern = city.latitude < 0;

  return (
    <div className="relative group-data-live/space:opacity-0 effects:transition-opacity effects:duration-700 print:opacity-100! print:transition-none!">
      <img
        src="/moon-near-side.webp"
        // lazy：等版面排好才下載，文字才不會比較晚出現
        loading="lazy"
        fetchPriority="high"
        alt=""
        width={720}
        height={720}
        // 影像下載前先是一片灰，看得出月相
        className={cn("block h-auto w-full rounded-full bg-[#8a8a8a]", isSouthern && "rotate-180")}
      />
      {/* 與影像對齊，半徑 100 */}
      <svg
        viewBox="-100 -100 200 200"
        role="img"
        className="absolute inset-0 size-full"
        aria-label={t("disc.label", {
          city: t(`cities:${city.id}`),
          phase: getPhaseText(t, night),
          percent: Math.round(night.illumination * 100),
        })}
      >
        <clipPath id={clipId}>
          <circle r="100.5" />
        </clipPath>
        <g transform={isSouthern ? "rotate(180)" : undefined} clipPath={`url(#${clipId})`}>
          {/* 受光面的另一半；留一點亮度，是地球反照的微光。列印時底色是白的，暗面仍要用黑色 */}
          <g className="fill-background/86 blur-[1px] print:fill-black/80">
            <g transform="scale(101)">
              <path data-testid="moon-shade" {...getMoonLitShape((night.phaseAngle + 180) % 360)} />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}

/** 照亮比例、距離，以及月出、最高與月落 */
export function MoonFacts({ night, city }: { night: MoonNight; city: City }) {
  const { t } = useTranslation("moon");
  const { locale } = useLocale();
  const altitude = t("facts.altitude", { altitude: Math.round(night.transitAltitude) });

  return (
    <dl className="grid grid-cols-2 gap-6 border-t pt-6 sm:grid-cols-3 lg:grid-cols-5">
      <Fact label={t("facts.illumination")} value={`${Math.round(night.illumination * 100)}%`} />
      {(["rise", "transit", "set"] as const).map((event) => (
        <Fact
          key={event}
          label={t(`facts.${event}`)}
          value={formatTime(night[event], locale, city.timeZone)}
          note={[
            formatDate(night[event], locale, city.timeZone, "short"),
            ...(event === "transit" ? [altitude] : []),
          ].join(locale === "en" ? ", " : " ")}
        />
      ))}
      <Fact
        label={t("facts.distance")}
        value={t("facts.kilometers", {
          distance: formatMoonDistance(night.distanceKm, locale),
        })}
      />
    </dl>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl tabular-nums">
        <span className="whitespace-nowrap">{value}</span>{" "}
        {note && <span className="text-xs whitespace-nowrap text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}
