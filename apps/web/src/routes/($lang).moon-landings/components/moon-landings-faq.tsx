import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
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
