import { FaqSection } from "@/components/faq-section";

const PODCAST = "https://www.nasa.gov/podcasts/houston-we-have-a-podcast/mars-is-hard-heres-why/";

const QUESTIONS = {
  moonSize: {
    hoax: "https://www.nationalgeographic.com/science/article/100826-science-space-mars-email-two-moons-friday-hoax",
  },
  telescope: {
    nasa: "https://science.nasa.gov/solar-system/skywatching/whats-up-january-2025-skywatching-tips-from-nasa/",
  },
  visited: {
    robots: "https://science.nasa.gov/mars/facts/",
    record:
      "https://www.nasa.gov/news-release/nasas-artemis-ii-crew-eclipses-record-for-farthest-human-spaceflight/",
    plan: "https://www.nasa.gov/humans-in-space/humans-to-mars/",
  },
  duration: {
    perseverance: "https://science.nasa.gov/mission/mars-2020-perseverance/",
    faster: PODCAST,
  },
  radiation: {
    rad: "https://science.nasa.gov/resource/radiation-exposure-comparisons-with-mars-trip-calculation/",
    risk: "https://www.swri.org/newsroom/press-releases/swri-scientists-publish-first-radiation-measurements-the-surface-of-mars",
  },
  landing: {
    thin: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/landing-on-mars-a-tricky-feat/",
    density: "https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/",
    minutes:
      "https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/how-we-land-on-mars/",
    heavy: "https://www.nasa.gov/wp-content/uploads/2024/12/acr24-mars-edl-challenges.pdf",
  },
  return: { wait: PODCAST, total: "https://www.nasa.gov/hrp/hazards/" },
};

export function MarsFaq() {
  return <FaqSection namespace="mars" questions={QUESTIONS} />;
}
