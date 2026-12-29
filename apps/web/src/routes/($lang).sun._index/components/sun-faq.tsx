import { FaqSection } from "@/components/faq-section";

const USNO_DEFINITIONS = "https://aa.usno.navy.mil/faq/RST_defs";

const QUESTIONS = {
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
  solstice: { usno: "https://aa.usno.navy.mil/faq/rs_solstices" },
};

export function SunFaq() {
  return <FaqSection namespace="sun" questions={QUESTIONS} />;
}
