import { FaqSection } from "@/components/faq-section";

import { SOURCES } from "../sources";

const QUESTIONS = {
  impact: {
    facts: SOURCES.asteroidFacts,
    overview: SOURCES.planetaryDefense,
    sentry: SOURCES.sentry,
  },
  yr4: { nasa: SOURCES.yr4Nasa, esa: SOURCES.yr4Esa },
  danger: {
    facts: SOURCES.asteroidFacts,
    burn: SOURCES.fastFacts,
    injured: "https://en.wikipedia.org/wiki/Chelyabinsk_meteor",
    chelyabinsk: SOURCES.asteroidFacts,
  },
  discovery: { search: SOURCES.search, surveyor: SOURCES.neoSurveyor },
  names: { mpc: SOURCES.designations, named: SOURCES.naming },
};

export function AsteroidFaq() {
  return <FaqSection namespace="asteroids" questions={QUESTIONS} />;
}
