import { useTranslation } from "react-i18next";

import { FaqSection } from "@/components/faq-section";
import { useLocale } from "@/hooks/use-locale";
import { formatSpotTime } from "@/lib/sun-spots/spot-format";

import type { NewYearSunrise } from "../spot-list.server";

const QUESTIONS = {
  first: {
    cwa: "https://www.cwa.gov.tw/V8/C/D/astronomy_data.html",
    museum: "https://tam.gov.taipei/News.aspx?n=794B17A953424610&sms=9D72E82EC16F3E64",
  },
  news: { railway: "https://afrts.forest.gov.tw/TI01_2.aspx" },
  arrive: {},
  safety: { nasa: "https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/safety/" },
};

/** 元旦的答案由下一個元旦的時刻組成，每年不必修改 */
export function SpotsFaq({ newYear, sunrise }: { newYear: string; sunrise: NewYearSunrise }) {
  const { t } = useTranslation("sun-spots");
  const { locale } = useLocale();
  const { count, high, low, mainland, alishan } = sunrise;

  return (
    <FaqSection
      namespace="sun-spots"
      questions={QUESTIONS}
      values={{
        year: newYear.slice(0, 4),
        count,
        high: t(`spots.${high.id}.name`),
        highTime: formatSpotTime(high.time, locale),
        low: t(`spots.${low.id}.name`),
        lowTime: formatSpotTime(low.time, locale),
        mainland: t(`spots.${mainland.id}.name`),
        mainlandTime: formatSpotTime(mainland.time, locale),
        alishanTime: formatSpotTime(alishan.time, locale),
        minutes: alishan.delay,
      }}
    />
  );
}
