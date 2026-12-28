import { FaqSection } from "@/components/faq-section";

import { SOURCES } from "../sources";

const QUESTIONS = {
  taiwan: {},
  eye: { eyes: SOURCES.eyes },
  city: { atlas: SOURCES.atlas },
  winter: { winter: SOURCES.winter, ori: "/constellations/ori" },
};

export function MilkyWayFaq() {
  return <FaqSection namespace="milky-way" questions={QUESTIONS} />;
}
