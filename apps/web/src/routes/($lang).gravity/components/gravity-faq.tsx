import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  mass: { nasa: "https://www.nasa.gov/wp-content/uploads/2011/10/591747main_mvw_intro.pdf" },
  surface: {
    nasa: "https://science.nasa.gov/jupiter/jupiter-facts/",
    notes: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html",
  },
  saturn: {
    mass: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html",
    size: "https://science.nasa.gov/saturn/facts/",
  },
  station: {
    nasa: "https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-microgravity-grades-5-8/",
  },
  apollo: {
    nasa: "https://www.nasa.gov/image-article/john-w-youngs-lunar-salute",
    suit: "https://airandspace.si.edu/collection-objects/pressure-suit-a7-lb-young-apollo-16-flown/nasm_A19740149000",
  },
};

export function GravityFaq() {
  return <FaqSection namespace="gravity" questions={QUESTIONS} />;
}
