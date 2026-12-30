import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  midAutumn: {},
  super: {
    nasa: "https://science.nasa.gov/moon/supermoons/",
    list: "http://www.astropixels.com/ephemeris/moon/fullperigee2001.html",
  },
  blue: {
    blue: "https://science.nasa.gov/solar-system/moon/super-blue-moons-your-questions-answered/",
  },
};

export function MoonYearFaq() {
  return <FaqSection namespace="moon-year" questions={QUESTIONS} />;
}
