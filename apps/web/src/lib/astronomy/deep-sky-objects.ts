import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";

export interface DeepSkyObject {
  id: string;
  constellation: IauConstellationId;
  // J2000 赤道座標（度）
  rightAscension: number;
  declination: number;
  // 建議的工具；eye 表示夠暗的地方肉眼就很容易看到，其他的不用工具時很勉強或看不到
  view: "eye" | "binoculars" | "telescope";
  distanceLightYears: number;
  sourceUrl: string;
}

/**
 * 初學者值得看的星雲、星團與星系，由容易到難。
 * 距離與建議的工具取自 NASA 的梅西耶與科德韋爾天體目錄（各項的 sourceUrl），2026-12-30 查證
 */
export const DEEP_SKY_OBJECTS = [
  {
    id: "pleiades",
    constellation: "tau",
    rightAscension: 56.87,
    declination: 24.11,
    view: "eye",
    distanceLightYears: 445,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-45/",
  },
  {
    id: "andromeda-galaxy",
    constellation: "and",
    rightAscension: 10.68,
    declination: 41.27,
    view: "eye",
    distanceLightYears: 2_500_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/",
  },
  {
    id: "orion-nebula",
    constellation: "ori",
    rightAscension: 83.82,
    declination: -5.39,
    view: "eye",
    distanceLightYears: 1_500,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/",
  },
  {
    id: "beehive",
    constellation: "cnc",
    rightAscension: 130.09,
    declination: 19.67,
    view: "eye",
    distanceLightYears: 600,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-44/",
  },
  {
    id: "double-cluster",
    constellation: "per",
    rightAscension: 35.18,
    declination: 57.13,
    view: "eye",
    distanceLightYears: 7_500,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-14/",
  },
  {
    id: "ptolemy-cluster",
    constellation: "sco",
    rightAscension: 268.46,
    declination: -34.79,
    view: "eye",
    distanceLightYears: 980,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-7/",
  },
  {
    id: "omega-centauri",
    constellation: "cen",
    rightAscension: 201.69,
    declination: -47.48,
    view: "eye",
    distanceLightYears: 17_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-80/",
  },
  {
    id: "carina-nebula",
    constellation: "car",
    rightAscension: 161.29,
    declination: -59.87,
    view: "eye",
    distanceLightYears: 7_500,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-92/",
  },
  {
    id: "47-tucanae",
    constellation: "tuc",
    rightAscension: 6.02,
    declination: -72.08,
    view: "eye",
    distanceLightYears: 16_700,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-106/",
  },
  {
    id: "tarantula-nebula",
    constellation: "dor",
    rightAscension: 84.68,
    declination: -69.1,
    view: "eye",
    distanceLightYears: 170_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-103/",
  },
  {
    id: "jewel-box",
    constellation: "cru",
    rightAscension: 193.4,
    declination: -60.36,
    view: "binoculars",
    distanceLightYears: 6_500,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-94/",
  },
  {
    id: "hercules-cluster",
    constellation: "her",
    rightAscension: 250.42,
    declination: 36.46,
    view: "binoculars",
    distanceLightYears: 25_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-13/",
  },
  {
    id: "lagoon-nebula",
    constellation: "sgr",
    rightAscension: 270.92,
    declination: -24.38,
    view: "binoculars",
    distanceLightYears: 5_200,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-8/",
  },
  {
    id: "m22",
    constellation: "sgr",
    rightAscension: 279.1,
    declination: -23.9,
    view: "binoculars",
    distanceLightYears: 10_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-22/",
  },
  {
    id: "wild-duck",
    constellation: "sct",
    rightAscension: 282.77,
    declination: -6.27,
    view: "binoculars",
    distanceLightYears: 6_200,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-11/",
  },
  {
    id: "m35",
    constellation: "gem",
    rightAscension: 92.27,
    declination: 24.34,
    view: "binoculars",
    distanceLightYears: 2_800,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-35/",
  },
  {
    id: "bodes-galaxy",
    constellation: "uma",
    rightAscension: 148.89,
    declination: 69.07,
    view: "binoculars",
    distanceLightYears: 11_600_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-81/",
  },
  {
    id: "m4",
    constellation: "sco",
    rightAscension: 245.9,
    declination: -26.53,
    view: "telescope",
    distanceLightYears: 5_500,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-4/",
  },
  {
    id: "dumbbell-nebula",
    constellation: "vul",
    rightAscension: 299.9,
    declination: 22.72,
    view: "telescope",
    distanceLightYears: 1_200,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-27/",
  },
  {
    id: "ring-nebula",
    constellation: "lyr",
    rightAscension: 283.4,
    declination: 33.03,
    view: "telescope",
    distanceLightYears: 2_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-57/",
  },
  {
    id: "whirlpool-galaxy",
    constellation: "cvn",
    rightAscension: 202.47,
    declination: 47.2,
    view: "telescope",
    distanceLightYears: 31_000_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-51/",
  },
  {
    id: "sombrero-galaxy",
    constellation: "vir",
    rightAscension: 190.0,
    declination: -11.62,
    view: "telescope",
    distanceLightYears: 28_000_000,
    sourceUrl:
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-104/",
  },
] as const satisfies DeepSkyObject[];

export type DeepSkyObjectId = (typeof DEEP_SKY_OBJECTS)[number]["id"];
