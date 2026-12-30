import { FaqSection } from "@/components/faq-section";

const INCLINATION =
  "https://www.space.com/stargazing/how-to-see-chinas-tiangong-space-station-and-the-iss-in-the-predawn-sky-this-week";

const QUESTIONS = {
  look: { astroviewer: "https://www.astroviewer.net/iss/en/observation-css.php" },
  tell: { iss: "/iss" },
  where: { orbit: INCLINATION },
  gaps: {},
  crew: { cmse: "https://www.cmse.gov.cn/fxrw/" },
};

export function TiangongFaq() {
  return <FaqSection namespace="tiangong" questions={QUESTIONS} />;
}
