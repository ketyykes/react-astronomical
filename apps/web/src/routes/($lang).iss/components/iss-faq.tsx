import { FaqSection } from "@/components/faq-section";

const NASA_FAQ =
  "https://www.nasa.gov/missions/station/spot-the-station-frequently-asked-questions/";

const QUESTIONS = {
  look: {
    brightness:
      "https://www.nasa.gov/news-release/spot-the-space-station-over-your-backyard-with-new-nasa-service/",
  },
  plane: { spot: "https://www.nasa.gov/spot-the-station/" },
  vanish: { faq: NASA_FAQ },
  gaps: { faq: NASA_FAQ },
  orbit: {
    sunrises:
      "https://science.nasa.gov/earth/earth-observatory/sunset-from-the-international-space-station-44267/",
  },
};

export function IssFaq() {
  return <FaqSection namespace="iss" questions={QUESTIONS} />;
}
