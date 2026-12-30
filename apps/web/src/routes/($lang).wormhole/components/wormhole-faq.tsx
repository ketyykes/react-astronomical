import { FaqSection } from "@/components/faq-section";

// James 等人（2015），Am. J. Phys. 83, 486：蟲洞的研究現況、Ellis 度規與《星際效應》的做法
const VISUALIZING_WORMHOLE = "https://arxiv.org/abs/1502.03809";
const ASTROPHYSICAL_WORMHOLES = "https://arxiv.org/abs/2105.00881";

const QUESTIONS = {
  exist: {
    evidence:
      "https://www.port.ac.uk/news-events-and-blogs/blogs/academic-expertise/wormholes-may-not-exist-weve-found-they-reveal-something-deeper-about-time-and-the-universe",
    search: ASTROPHYSICAL_WORMHOLES,
  },
  travel: { pinch: VISUALIZING_WORMHOLE },
  blackHole: {
    horizon: "https://science.nasa.gov/universe/black-holes/anatomy/",
    traversable: ASTROPHYSICAL_WORMHOLES,
    shortcut: "https://science.nasa.gov/universe/black-holes/",
  },
  time: {
    machine: "https://doi.org/10.1103/PhysRevLett.61.1446",
    protection: "https://doi.org/10.1103/PhysRevD.46.603",
  },
  computed: {
    metric: VISUALIZING_WORMHOLE,
    exotic: "https://www.spacetimetravel.org/wurmlochflug",
  },
  interstellar: { paper: VISUALIZING_WORMHOLE },
};

export function WormholeFaq() {
  return <FaqSection namespace="wormhole" questions={QUESTIONS} />;
}
