import { FaqSection } from "@/components/faq-section";

import { CWA_FORECASTS } from "../sources";

const QUESTIONS = {
  what: { nyc: "https://www.nyctourism.com/articles/where-to-see-manhattanhenge-in-nyc/" },
  twice: {},
  other: { sun: "/sun" },
  safety: {
    cwa: CWA_FORECASTS.y2027,
    nasa: "https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/safety/",
  },
};

export function StreetSunsetsFaq() {
  return <FaqSection namespace="street-sunsets" questions={QUESTIONS} />;
}
