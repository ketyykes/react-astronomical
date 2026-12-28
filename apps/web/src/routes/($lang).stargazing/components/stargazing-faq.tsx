import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  cloud: { nws: "https://www.weather.gov/bgm/forecast_terms" },
  moon: {
    nps: "https://www.nps.gov/jotr/planyourvisit/stargazing.htm",
    nasa: "https://science.nasa.gov/moon/viewing-guide/",
    phases: "/moon",
  },
  light: {
    bortle: "https://en.wikipedia.org/wiki/Bortle_scale",
    atlas: "https://cires.colorado.edu/news/milky-way-now-hidden-one-third-humanity",
  },
};

export function StargazingFaq() {
  return <FaqSection namespace="stargazing" questions={QUESTIONS} />;
}
