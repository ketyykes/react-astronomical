import { FaqSection } from "@/components/faq-section";

const NASA_OVERVIEW = "https://science.nasa.gov/universe/black-holes/";
const NASA_TYPES = "https://science.nasa.gov/universe/black-holes/types/";
const NASA_QUESTIONS =
  "https://science.nasa.gov/universe/10-questions-you-might-have-about-black-holes/";
const NASA_FALL =
  "https://science.nasa.gov/universe/black-holes/supermassive-black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/";

const QUESTIONS = {
  exist: {
    ligo: "https://www.ligo.caltech.edu/news/ligo20160211",
    image:
      "https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole",
    nobel: "https://www.nobelprize.org/prizes/physics/2020/press-release/",
  },
  noodle: { noodle: NASA_QUESTIONS, stellar: NASA_FALL },
  outside: { frozen: NASA_FALL, dilation: "/time-dilation?mode=gravity" },
  nearest: {
    esa: "https://www.cosmos.esa.int/web/gaia/dr4-black-holes",
    cfa: "https://cfa.harvard.edu/index.php/news/astronomers-discover-closest-black-hole-earth",
    preprint: "https://arxiv.org/abs/2612.05617",
  },
  sun: {
    mass: NASA_TYPES,
    dwarf: "https://science.nasa.gov/sun/facts/",
    orbit: NASA_QUESTIONS,
  },
  suck: { same: NASA_OVERVIEW, earth: NASA_QUESTIONS },
  simplified: {
    spin: NASA_OVERVIEW,
    nasa: "https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/",
  },
};

export function BlackHoleFaq() {
  return <FaqSection namespace="black-hole" questions={QUESTIONS} />;
}
