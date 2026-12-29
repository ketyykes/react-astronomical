import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  first: { museum: "https://www.ctee.com.tw/news/20261221701106-431401" },
  news: {
    news: "https://www.ctee.com.tw/news/20261221701106-431401",
    railway: "https://news.tvbs.com.tw/life/4061343",
  },
  arrive: {},
  safety: { nasa: "https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/safety/" },
};

export function SpotsFaq() {
  return <FaqSection namespace="sun-spots" questions={QUESTIONS} />;
}
