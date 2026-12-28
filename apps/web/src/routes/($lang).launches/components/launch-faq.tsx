import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  delays: {
    winds:
      "https://science.nasa.gov/blogs/dscovr/2015/02/10/high-winds-cancel-todays-launch-attempt/",
    scrub: "https://www.popsci.com/why-scrub-rocket-launch/",
  },
  webcast: {
    nasa: "https://plus.nasa.gov/",
    spacex: "https://www.spacex.com/launches",
    spaceLaunchNow: "https://spacelaunchnow.app/",
  },
  taiwan: { pts: "https://news.pts.org.tw/article/707963" },
};

export function LaunchFaq() {
  return <FaqSection namespace="launches" questions={QUESTIONS} />;
}
