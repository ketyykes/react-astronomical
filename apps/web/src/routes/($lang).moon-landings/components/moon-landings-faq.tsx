import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  who: {
    walked: "https://www.space.com/how-many-people-have-walked-on-the-moon",
    nations: "https://en.wikipedia.org/wiki/Moon_landing",
  },
  nearSide: {
    relay:
      "https://www.nasa.gov/news-release/nasa-picks-firefly-aerospace-for-robotic-delivery-to-far-side-of-moon/",
  },
  flags: { lroc: "https://lroc.im-ldi.com/images/537" },
  telescope: {
    hubble:
      "https://science.nasa.gov/image-article/apod-2002-june-28-lunar-module-at-taurus-littrow/",
    lro: "https://lroc.im-ldi.com/images/157",
  },
  next: {
    mission: "https://www.nasa.gov/mission/artemis-iv/",
    program: "https://www.nasa.gov/humans-in-space/artemis/",
  },
};

export function MoonLandingsFaq() {
  return <FaqSection namespace="moon-landings" questions={QUESTIONS} />;
}
