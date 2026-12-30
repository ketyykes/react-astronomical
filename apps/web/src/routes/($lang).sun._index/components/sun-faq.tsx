import { FaqSection } from "@/components/faq-section";
import { useLocale } from "@/hooks/use-locale";

const USNO_DEFINITIONS = "https://aa.usno.navy.mil/faq/RST_defs";

const getQuestions = (calendarYear: number) => ({
  firstLight: { museum: "https://health.tvbs.com.tw/nutrition/367859" },
  definition: {
    usno: USNO_DEFINITIONS,
    spots: "/sun/taiwan",
    hko: "https://www.hko.gov.hk/tc/education/astronomy-and-time/astronomy/00493-effect-of-atmospheric-refraction-on-the-times-of-sunrise-and-sunset.html",
  },
  golden: {
    golden: "https://www.timeanddate.com/astronomy/golden-hour.html",
    blue: "https://www.timeanddate.com/astronomy/blue-hour.html",
    photopills:
      "https://www.photopills.com/articles/understanding-golden-hour-blue-hour-and-twilights",
  },
  dark: { usno: USNO_DEFINITIONS },
  solstice: {
    usno: "https://aa.usno.navy.mil/faq/rs_solstices",
    terms: `/calendar/${calendarYear}#solar-terms`,
  },
});

/** calendarYear 是現在該看哪一年的整年天象 */
export function SunFaq({ calendarYear }: { calendarYear: number }) {
  const { locale } = useLocale();
  const questions = getQuestions(calendarYear);
  // 英文版換成同一份資料的英文頁
  const englishQuestions = {
    ...questions,
    firstLight: { museum: USNO_DEFINITIONS },
    definition: { ...questions.definition, hko: questions.definition.hko.replace("/tc/", "/en/") },
  };
  return <FaqSection namespace="sun" questions={locale === "en" ? englishQuestions : questions} />;
}
