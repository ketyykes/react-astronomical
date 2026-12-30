/** 任務列在哪些頁面；launches 是發射頁，只列最受矚目的幾項 */
export type MissionTopic = "moon" | "mars" | "probes" | "launches";

/**
 * 官方已宣布的重要任務，名稱、時間與說明在 locales/<語系>/future-missions.ts。
 * order 只用來排列先後，不會顯示：官方只說年份時，放在大致的位置。
 * until 是官方說的時間最晚的一天，過了就不再列出，避免說已經過去的事還沒發生
 */
export const FUTURE_MISSIONS = [
  {
    id: "griffin-1",
    order: "2027-02",
    topics: ["moon"],
    until: "2027-06-30",
    sourceUrl: "https://www.nasa.gov/event/clps-flight-astrobotics-griffin-mission-one/",
  },
  {
    id: "im-3",
    order: "2027-02",
    topics: ["moon"],
    until: "2027-06-30",
    sourceUrl:
      "https://aerospaceamerica.aiaa.org/nasa-expects-one-lunar-launch-this-year-moon-base-manager-says/",
  },
  {
    id: "blue-moon-mk1",
    order: "2027-03",
    topics: ["moon"],
    until: "2027-09-30",
    sourceUrl:
      "https://aerospaceamerica.aiaa.org/nasa-expects-one-lunar-launch-this-year-moon-base-manager-says/",
  },
  {
    id: "change-7",
    order: "2027-07",
    topics: ["moon", "launches"],
    until: "2027-12-31",
    sourceUrl: "https://m.gmw.cn/2026-08/23/content_1304552718.htm",
  },
  {
    id: "blue-ghost-2",
    order: "2027-10",
    topics: ["moon"],
    until: "2027-12-31",
    sourceUrl: "https://fireflyspace.com/missions/blue-ghost-mission-2/",
  },
  {
    id: "lanyue-1",
    order: "2027-08",
    topics: ["moon"],
    until: "2027-12-31",
    sourceUrl: "https://www.news.cn/20261224/d159069534b54266a71dc3a2ff29fcaf/c.html",
  },
  {
    id: "artemis-iii",
    order: "2027-06",
    topics: ["moon", "launches"],
    until: "2027-12-31",
    sourceUrl: "https://www.skyatnightmagazine.com/news/artemis-iii-december-2026-update",
  },
  {
    id: "artemis-iv",
    order: "2028-02",
    topics: ["moon", "launches"],
    until: "2028-12-31",
    sourceUrl:
      "https://www.nasa.gov/missions/artemis/nasa-strengthens-artemis-adds-mission-refines-overall-architecture/",
  },
  {
    id: "artemis-v",
    order: "2028-11",
    topics: ["moon"],
    until: "2028-12-31",
    sourceUrl: "https://www.nasa.gov/event/artemis-v/",
  },
  {
    id: "chandrayaan-4",
    order: "2028-06",
    topics: ["moon"],
    until: "2028-12-31",
    sourceUrl:
      "https://www.deccanherald.com/india/isro-to-triple-spacecraft-output-launch-chandrayaan-4-in-2028-chairman-v-narayanan-3799777",
  },
  {
    id: "lupex",
    order: "2028-12",
    topics: ["moon"],
    until: "2030-12-31",
    sourceUrl: "https://www.mext.go.jp/content/20261104-mxt_uchukai01-000052862_08.pdf",
  },
  {
    id: "change-8",
    order: "2029-06",
    topics: ["moon"],
    until: "2029-12-31",
    sourceUrl: "https://en.people.cn/n3/2025/0424/c90000-20306806.html",
  },
  {
    id: "china-crewed-lunar",
    order: "2030-06",
    topics: ["moon"],
    until: "2030-12-31",
    sourceUrl: "https://m.gmw.cn/2026-11/01/content_1304581568.htm",
  },
  {
    id: "tianwen-3",
    order: "2028-07",
    topics: ["mars", "launches"],
    until: "2028-12-31",
    sourceUrl: "https://www.news.cn/tech/20260424/eed7e446371b43a580b416a7a93cc676/c.html",
  },
  {
    id: "rosalind-franklin",
    order: "2028-10",
    topics: ["mars"],
    until: "2029-03-31",
    sourceUrl:
      "https://science.nasa.gov/blogs/mars-rosa/2026/04/16/nasa-begins-implementation-for-esas-rosalind-franklin-mission-to-mars/",
  },
  {
    id: "sr-1-freedom",
    order: "2028-11",
    topics: ["mars"],
    until: "2029-03-31",
    sourceUrl: "https://www.nasa.gov/general/nasa-locks-in-sr1-freedom-mission-architecture/",
  },
  {
    id: "bepicolombo",
    order: "2027-04",
    topics: ["probes"],
    until: "2027-04-30",
    sourceUrl:
      "https://www.esa.int/articles/about-us/directorates/science/bepicolombo/arrival-bepicolombo-becomes-first-two-spacecraft-mission-at-mercury",
  },
  {
    id: "plato",
    order: "2027-04",
    topics: ["probes", "launches"],
    until: "2027-04-30",
    sourceUrl: "https://www.esa.int/missions/about-us/directorates/science/plato",
  },
  {
    id: "neo-surveyor",
    order: "2027-09",
    topics: ["probes"],
    until: "2028-12-31",
    sourceUrl: "https://science.nasa.gov/mission/neo-surveyor/",
  },
  {
    id: "dragonfly",
    order: "2028-07",
    topics: ["probes", "launches"],
    until: "2029-06-30",
    sourceUrl: "https://science.nasa.gov/mission/dragonfly/",
  },
  {
    id: "comet-interceptor",
    order: "2028-12",
    topics: ["probes"],
    until: "2029-06-30",
    sourceUrl: "https://www.cosmos.esa.int/web/comet-interceptor/mission-status-plan-with-table",
  },
  {
    id: "juice",
    order: "2029-01",
    topics: ["probes"],
    until: "2029-01-31",
    sourceUrl: "https://www.esa.int/missions/about-us/directorates/science/juice",
  },
  {
    id: "psyche",
    order: "2029-08",
    topics: ["probes"],
    until: "2029-08-31",
    sourceUrl: "https://science.nasa.gov/mission/psyche/",
  },
  {
    id: "europa-clipper",
    order: "2030-04",
    topics: ["probes"],
    until: "2030-04-30",
    sourceUrl: "https://science.nasa.gov/mission/europa-clipper/",
  },
  {
    id: "haven-1",
    order: "2027-05",
    topics: ["launches"],
    until: "2027-12-31",
    sourceUrl: "https://www.vastspace.com/haven-1",
  },
  {
    id: "lucy",
    order: "2027-08",
    topics: ["probes"],
    until: "2027-09-15",
    sourceUrl: "https://science.nasa.gov/mission/lucy/",
  },
  {
    id: "ramses",
    order: "2028-04",
    topics: ["probes"],
    until: "2028-06-30",
    sourceUrl: "https://www.esa.int/articles/ramses-esa-s-mission-to-asteroid-apophis",
  },
  {
    id: "osiris-apex",
    order: "2029-06",
    topics: ["probes"],
    until: "2029-06-30",
    sourceUrl: "https://science.nasa.gov/mission/osiris-apex/",
  },
  {
    id: "viper",
    order: "2027-11",
    topics: ["moon"],
    until: "2027-12-31",
    sourceUrl:
      "https://www.nasa.gov/news-release/nasa-selects-blue-origin-to-deliver-viper-rover-to-moons-south-pole/",
  },
] as const satisfies {
  id: string;
  topics: MissionTopic[];
  order: string;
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
      // 各頁都依預定時間排列
      .sort((a, b) => a.order.localeCompare(b.order))
      .map(({ id }) => id)
  );
}
