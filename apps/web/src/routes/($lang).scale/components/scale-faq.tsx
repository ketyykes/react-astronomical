import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  size: {
    age: "https://science.nasa.gov/universe/overview/",
    radius: "https://en.wikipedia.org/wiki/Observable_universe",
  },
  edge: {
    finite:
      "https://www.esa.int/Science_Exploration/Space_Science/Is_the_Universe_finite_or_infinite_An_interview_with_Joseph_Silk",
    balloon: "https://imagine.gsfc.nasa.gov/ask_astro/cosmology.html",
  },
  star: {
    stephenson: "https://en.wikipedia.org/wiki/Stephenson_2_DFK_1",
    wohLow: "https://en.wikipedia.org/wiki/WOH_G64",
    woh: "https://www.eso.org/public/news/eso2417/",
  },
  unit: { nasa: "https://science.nasa.gov/exoplanets/what-is-a-light-year/" },
};

export function ScaleFaq() {
  return <FaqSection namespace="scale" questions={QUESTIONS} />;
}
