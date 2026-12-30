import { FaqSection } from "@/components/faq-section";

const NASA_FAQ =
  "https://www.nasa.gov/missions/station/spot-the-station-frequently-asked-questions/";

const QUESTIONS = {
  look: {
    brightness:
      "https://www.nasa.gov/news-release/spot-the-space-station-over-your-backyard-with-new-nasa-service/",
  },
  train: {
    cna: "https://www.cna.com.tw/news/ahel/202201110090.aspx",
    earthsky: "https://earthsky.org/space/spacex-starlink-satellites-explained/",
  },
  crew: { nasa: "https://www.nasa.gov/international-space-station/expedition-missions/" },
  tiangong: {
    space: "https://www.space.com/how-to-see-track-chinese-space-station-tiangong",
    passes: "/iss/tiangong",
  },
  plane: { spot: "https://www.nasa.gov/spot-the-station/" },
  vanish: { faq: NASA_FAQ },
  gaps: { faq: NASA_FAQ },
  orbit: {
    sunrises:
      "https://science.nasa.gov/earth/earth-observatory/sunset-from-the-international-space-station-44267/",
  },
  retirement: {
    nasa: "https://www.nasa.gov/faqs-the-international-space-station-transition-plan/",
  },
};

export function IssFaq() {
  return <FaqSection namespace="iss" questions={QUESTIONS} />;
}
