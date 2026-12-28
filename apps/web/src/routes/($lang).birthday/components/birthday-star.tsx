import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { BirthdayStarResult } from "@/lib/astronomy/birthday.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";

/** 距離光年數最接近年齡的恆星；年紀太小時改說明最近的恆星 */
export function BirthdayStar({
  star,
  city,
  date,
}: {
  star: BirthdayStarResult;
  city: City;
  date: string;
}) {
  const { t } = useTranslation(["birthday", "cities"]);
  const { locale } = useLocale();
  const { distanceLightYears } = star;
  const values = {
    star: t(`stars.${star.id}`),
    city: t(`cities:${city.id}`),
    // 十幾光年以上的距離誤差較大，只取整數
    distance: formatNumber(distanceLightYears, locale, distanceLightYears < 10 ? 1 : 0),
  };

  let answer: string;
  let note = t("star.note", values);
  if (star.status === "arrived") {
    const count = Math.round(star.ageAtDeparture);
    const answerKey = count === 0 ? "star.arrivedAtBirth" : "star.arrived";
    answer = t(answerKey, { ...values, count, year: star.departureYear });
  } else {
    note = t("star.noteTraveling", values);
    answer = t("star.traveling", {
      ...values,
      years: formatNumber(star.yearsRemaining, locale, 1),
    });
  }

  return (
    <ContentSection title={t("star.title")} note={note}>
      <h3 className="text-3xl font-bold sm:text-4xl">{values.star}</h3>
      <p className="mt-3 max-w-prose text-lg leading-relaxed text-pretty">{answer}</p>
      <LightPath star={star} name={values.star} birthYear={date.slice(0, 4)} />
      <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("star.accuracy", values)}
      </p>
    </ContentSection>
  );
}

/**
 * 星光走了多遠；純輔助，內容與上方文字相同。
 * 星光已抵達時是出生到今天的時間軸，粗線為星光在路上的時間；還沒抵達時是恆星到地球的距離，粗線為走過的部分
 */
function LightPath({
  star,
  name,
  birthYear,
}: {
  star: BirthdayStarResult;
  name: string;
  birthYear: string;
}) {
  const { t } = useTranslation("birthday");
  const isArrived = star.status === "arrived";
  const { distanceLightYears } = star;

  let marker: number;
  if (isArrived) {
    marker = star.ageAtDeparture / (star.ageAtDeparture + distanceLightYears);
  } else {
    marker = 1 - star.yearsRemaining / distanceLightYears;
  }
  const position = `${marker * 100}%`;
  const isLeftHalf = marker < 0.5;

  return (
    <div aria-hidden className="mt-8 text-sm tabular-nums">
      <div className="flex justify-between">
        <span>{isArrived ? t("star.path.birth", { year: birthYear }) : name}</span>
        <span>{isArrived ? t("star.path.today") : t("star.path.earth")}</span>
      </div>
      <div className="relative mt-2 h-4">
        <span className="absolute inset-x-0 top-1/2 h-px bg-foreground" />
        <span
          className="absolute top-1/2 h-[3px] -translate-y-1/2 bg-planet"
          style={isArrived ? { left: position, right: 0 } : { left: 0, width: position }}
        />
        <span
          className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-planet"
          style={{ left: position }}
        />
      </div>
      <p
        className={cn("mt-2 w-fit text-muted-foreground", !isLeftHalf && "ml-auto text-right")}
        style={isLeftHalf ? { marginLeft: position } : { marginRight: `${(1 - marker) * 100}%` }}
      >
        {isArrived
          ? t("star.path.departure", { year: star.departureYear })
          : t("star.path.progress")}
      </p>
    </div>
  );
}
