/** 任務列在哪些頁面；launches 是發射頁，只列最受矚目的幾項 */
export type MissionTopic = "moon" | "mars" | "probes" | "launches";

/**
 * 官方已宣布的重要任務，依預定時間排列；名稱、時間與說明在 locales/<語系>/future-missions.ts。
 * until 是官方說的時間最晚的一天，過了就不再列出，避免說已經過去的事還沒發生
 */
export const FUTURE_MISSIONS = [
  {
    id: "griffin-1",
    topics: ["moon"],
    until: "2027-06-30",
    sourceUrl: "https://www.nasa.gov/event/clps-flight-astrobotics-griffin-mission-one/",
  },
  {
    id: "im-3",
    topics: ["moon"],
    until: "2027-06-30",
    sourceUrl:
      "https://aerospaceamerica.aiaa.org/nasa-expects-one-lunar-launch-this-year-moon-base-manager-says/",
  },
  {
    id: "blue-moon-mk1",
    topics: ["moon"],
    until: "2027-12-31",
    sourceUrl:
      "https://aerospaceamerica.aiaa.org/nasa-expects-one-lunar-launch-this-year-moon-base-manager-says/",
  },
  {
    id: "change-7",
    topics: ["moon", "launches"],
    until: "2027-12-31",
    sourceUrl: "https://www.news.cn/20261224/d159069534b54266a71dc3a2ff29fcaf/c.html",
  },
  {
    id: "blue-ghost-2",
    topics: ["moon"],
    until: "2027-12-31",
    sourceUrl:
      "https://aerospaceamerica.aiaa.org/nasa-expects-one-lunar-launch-this-year-moon-base-manager-says/",
  },
  {
    id: "lanyue-1",
    topics: ["moon"],
    until: "2027-12-31",
    sourceUrl: "https://www.news.cn/20261224/d159069534b54266a71dc3a2ff29fcaf/c.html",
  },
  {
    id: "artemis-iii",
    topics: ["moon", "launches"],
    until: "2027-12-31",
    sourceUrl: "https://www.nasa.gov/humans-in-space/artemis/",
  },
  {
    id: "artemis-iv",
    topics: ["moon", "launches"],
    until: "2028-12-31",
    sourceUrl:
      "https://www.nasa.gov/missions/artemis/nasa-strengthens-artemis-adds-mission-refines-overall-architecture/",
  },
  {
    id: "artemis-v",
    topics: ["moon"],
    until: "2028-12-31",
    sourceUrl: "https://www.nasa.gov/event/artemis-v/",
  },
  {
    id: "chandrayaan-4",
    topics: ["moon"],
    until: "2028-12-31",
    sourceUrl:
      "https://www.deccanherald.com/india/isro-to-triple-spacecraft-output-launch-chandrayaan-4-in-2028-chairman-v-narayanan-3799777",
  },
  {
    id: "lupex",
    topics: ["moon"],
    until: "2030-12-31",
    sourceUrl: "https://www.mext.go.jp/content/20261104-mxt_uchukai01-000052862_08.pdf",
  },
  {
    id: "change-8",
    topics: ["moon"],
    until: "2029-12-31",
    sourceUrl: "https://en.people.cn/n3/2025/0424/c90000-20306806.html",
  },
  {
    id: "china-crewed-lunar",
    topics: ["moon"],
    until: "2030-12-31",
    sourceUrl: "https://m.gmw.cn/2026-11/01/content_1304581568.htm",
  },
  {
    id: "tianwen-3",
    topics: ["mars", "launches"],
    until: "2028-12-31",
    sourceUrl: "https://www.news.cn/tech/20260424/eed7e446371b43a580b416a7a93cc676/c.html",
  },
  {
    id: "rosalind-franklin",
    topics: ["mars"],
    until: "2029-03-31",
    sourceUrl:
      "https://science.nasa.gov/blogs/mars-rosa/2026/04/16/nasa-begins-implementation-for-esas-rosalind-franklin-mission-to-mars/",
  },
  {
    id: "sr-1-freedom",
    topics: ["mars"],
    until: "2029-03-31",
    sourceUrl: "https://www.nasa.gov/general/nasa-locks-in-sr1-freedom-mission-architecture/",
  },
  {
    id: "bepicolombo",
    topics: ["probes"],
    until: "2027-04-30",
    sourceUrl:
      "https://www.esa.int/articles/about-us/directorates/science/bepicolombo/arrival-bepicolombo-becomes-first-two-spacecraft-mission-at-mercury",
  },
  {
    id: "plato",
    topics: ["probes", "launches"],
    until: "2027-04-30",
    sourceUrl: "https://www.esa.int/missions/about-us/directorates/science/plato",
  },
  {
    id: "neo-surveyor",
    topics: ["probes"],
    until: "2028-12-31",
    sourceUrl: "https://science.nasa.gov/mission/neo-surveyor/",
  },
  {
    id: "dragonfly",
    topics: ["probes", "launches"],
    until: "2029-06-30",
    sourceUrl: "https://science.nasa.gov/mission/dragonfly/",
  },
  {
    id: "comet-interceptor",
    topics: ["probes"],
    until: "2029-06-30",
    sourceUrl: "https://www.cosmos.esa.int/web/comet-interceptor/mission-status-plan-with-table",
  },
  {
    id: "juice",
    topics: ["probes"],
    until: "2029-01-31",
    sourceUrl:
      "https://www.esa.int/articles/about-us/directorates/science/juice/successful-earth-flyby-improves-juice-s-course-to-jupiter",
  },
  {
    id: "psyche",
    topics: ["probes"],
    until: "2029-08-31",
    sourceUrl: "https://science.nasa.gov/mission/psyche/",
  },
  {
    id: "europa-clipper",
    topics: ["probes"],
    until: "2030-04-30",
    sourceUrl: "https://science.nasa.gov/mission/europa-clipper/",
  },
  {
    id: "haven-1",
    topics: ["launches"],
    until: "2027-12-31",
    sourceUrl: "https://www.vastspace.com/haven-1",
  },
] as const satisfies {
  id: string;
  topics: MissionTopic[];
  until: string;
  sourceUrl: string;
}[];

export type FutureMissionId = (typeof FUTURE_MISSIONS)[number]["id"];

/** 資料查證的日期 */
export const MISSIONS_CHECKED_ON = "2026-12-30";

/** 某個頁面要列的任務，不含時間已過的 */
export function getFutureMissions(topic: MissionTopic, now: Date): FutureMissionId[] {
  const today = now.toISOString().slice(0, 10);
  return (
    FUTURE_MISSIONS.filter(
      ({ topics, until }) => (topics as readonly MissionTopic[]).includes(topic) && today <= until,
    )
      // 發射頁的任務來自不同目的地，合在一起時仍依時間排列
      .sort((a, b) => a.until.localeCompare(b.until))
      .map(({ id }) => id)
  );
}
