import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";
import { getStandingThere } from "@/lib/exoplanets/standing-there";
import { formatLargeNumber } from "@/lib/format-number";

import { formatValue, formatYearLength, getDisplayName } from "../exoplanet-text";
import { Fact } from "./fact";
import { StarComparison } from "./star-comparison";

const BODY_KILOGRAMS = 60;
const MILLION = 1e6;

/** 航海家一號要飛的年數；英文到百萬才用文字單位 */
function formatVoyagerYears(years: number, locale: Locale): string {
  if (locale === "en" && years < MILLION) {
    return years.toLocaleString(locale, { maximumSignificantDigits: 2 });
  }
  return formatLargeNumber(years, locale, 2);
}

function getTexts(t: TFunction<"exoplanets">, planet: Exoplanet, locale: Locale) {
  const { starSize, yearDays, starlight, weight, lightYears, voyagerYears } =
    getStandingThere(planet);
  const noData = t("noData");
  const format = (value: number) => formatValue(value, locale);

  return {
    starSize: starSize === null ? noData : t("standing.starSizeValue", { value: format(starSize) }),
    yearLength: yearDays === null ? noData : formatYearLength(t, yearDays, locale),
    starlight:
      starlight === null ? noData : t("standing.starlightValue", { value: format(starlight) }),
    weight:
      weight === null
        ? t("standing.noWeight")
        : t("standing.weightValue", {
            value: formatValue(weight, locale, 2),
            // 用顯示的倍數計算，讀者自己乘才會得到相同的公斤數
            kilograms: format(Math.round(Number(weight.toPrecision(2)) * BODY_KILOGRAMS)),
          }),
    light: lightYears === null ? noData : t("standing.lightValue", { value: format(lightYears) }),
    voyager:
      voyagerYears === null
        ? noData
        : t("standing.voyagerValue", { value: formatVoyagerYears(voyagerYears, locale) }),
  };
}

/** 看不見的那一份用的文字，比任何一顆行星的都長 */
function getLongestTexts(t: TFunction<"exoplanets">, locale: Locale) {
  return {
    starSize: t("standing.starSizeValue", { value: "0.00049" }),
    yearLength: t("standing.years", { value: formatValue(1_100_000, locale) }),
    starlight: t("standing.starlightValue", { value: formatValue(636_000, locale) }),
    weight: t("standing.weightValue", { value: "0.0088", kilograms: formatValue(8880, locale) }),
    light: t("standing.lightValue", { value: formatValue(27_700, locale) }),
    voyager: t("standing.voyagerValue", { value: formatVoyagerYears(480_000_000, locale) }),
  };
}

const FACTS = ["starSize", "yearLength", "starlight", "weight", "light", "voyager"] as const;

/** 恆星在那顆行星的天空中有多大、一年多長、體重與過去要多久 */
export function StandingThere({ planet }: { planet: Exoplanet }) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();

  return (
    <ContentSection title={t("standing.title")} note={t("standing.note")}>
      <p className="text-lg font-bold wrap-anywhere">{getDisplayName(planet.name, locale)}</p>
      <div className="mt-3">
        <StarComparison size={planet.starSize} temperature={planet.starTemperature} />
      </div>
      {/* 看不見的那一份疊在同一格，撐出最長的高度，切換行星時下方的清單才不會移動 */}
      <div className="mt-6 grid *:col-start-1 *:row-start-1">
        <FactList texts={getTexts(t, planet, locale)} />
        <div aria-hidden data-md-skip className="invisible">
          <FactList texts={getLongestTexts(t, locale)} />
        </div>
      </div>
    </ContentSection>
  );
}

function FactList({ texts }: { texts: Record<(typeof FACTS)[number], string> }) {
  const { t } = useTranslation("exoplanets");

  return (
    <dl className="grid content-start gap-x-6 gap-y-4 sm:grid-cols-2">
      {FACTS.map((id) => (
        <Fact key={id} label={t(`standing.${id}`)}>
          {texts[id]}
        </Fact>
      ))}
    </dl>
  );
}
