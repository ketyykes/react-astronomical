import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import resources from "@/locales/all.server";

import { type Exoplanet, isSimilarToEarth, parseExoplanets } from "./exoplanets";
import { EXOPLANET_HIGHLIGHTS } from "./highlights.server";
import { NOTABLE_IDS } from "./notable";
import { getStandingThere, getStarSize } from "./standing-there";

const all = parseExoplanets(
  JSON.parse(
    readFileSync(new URL("../../../public/data/exoplanets.json", import.meta.url), "utf8"),
  ),
);
const { planets: highlights, ...summary } = EXOPLANET_HIGHLIGHTS;

function find(id: string): Exoplanet {
  return all.find((planet) => planet.id === id)!;
}

test("exoplanet_data_matches_archive_snapshot", () => {
  expect(summary.date).toBe("2026-12-30");
  expect(summary.total).toBe(6488);
  expect(all).toHaveLength(summary.total);
  expect(all.filter(({ radius, starlight }) => radius && starlight)).toHaveLength(summary.charted);
  expect(
    all.filter(
      ({ radius, starlight, isRadiusEstimated }) => radius && starlight && isRadiusEstimated,
    ),
  ).toHaveLength(summary.estimated);

  // 最近的一顆排在第一
  expect(summary.nearest[0]).toBe("proxima-cen-b");
  expect(all[0]).toMatchObject({ id: "proxima-cen-b", name: "Proxima Cen b", distance: 4.24 });

  // 網址的代碼不可重複，兩份檔案的內容相同
  expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
  for (const planet of highlights) {
    expect(find(planet.id), planet.id).toEqual(planet);
  }
  const ids = highlights.map(({ id }) => id);
  for (const id of [...summary.nearest, ...summary.similar, ...NOTABLE_IDS]) {
    expect(ids, id).toContain(id);
  }

  // 缺少的資料是 null，不可變成 0；數字最多三位有效數字
  const keys = [
    "distance",
    "radius",
    "mass",
    "period",
    "starlight",
    "starTemperature",
    "starSize",
  ] as const;
  for (const key of keys) {
    const values = all.map((planet) => planet[key]);
    expect(values, key).toContain(null);
    expect(
      values.every((value) => value === null || value > 0),
      key,
    ).toBe(true);
    expect(
      values.every((value) => value === null || Number(value.toPrecision(3)) === value),
      key,
    ).toBe(true);
  }
  expect(find("psr-b1257-12-c")).toMatchObject({ starlight: null, starSize: null, year: 1992 });

  // 推估與有爭議的要標記
  expect(find("proxima-cen-b")).toMatchObject({ isRadiusEstimated: true, mass: null });
  expect(find("trappist-1-e")).toMatchObject({ isRadiusEstimated: false, mass: 0.692 });
  expect(find("kepler-186-f")).toMatchObject({ isControversial: true, method: "transit" });

  // 不曾從恆星前面經過的行星，大小由質量或模型推估
  expect(find("hd-100546-b")).toMatchObject({ isRadiusEstimated: true, mass: null });
  expect(find("hr-8799-e")).toMatchObject({ isRadiusEstimated: true, mass: null });
  // 質量不合理（岩石行星的密度超過 25 g/cm³）或誤差太大的，不用來計算體重
  expect(find("koi-2513-01").mass).toBeNull();
  expect(find("kepler-415-b").mass).toBeNull();
  expect(find("kepler-197-c").mass).toBeNull();
  for (const { id, mass, radius } of all) {
    if (mass !== null && radius! < 4) {
      expect((5.51 * mass) / radius! ** 3, id).toBeLessThan(26);
    }
  }
  // 星光與恆星亮度、軌道大小明顯矛盾的，視為沒有資料
  expect(find("toi-6478-b").starlight).toBeNull();
  expect(find("toi-4600-c").starlight).toBeNull();

  // 常見問題寫「大約四分之三」與「大約五分之一」
  const getShare = (method: string) =>
    all.filter((planet) => planet.method === method).length / all.length;
  expect(getShare("transit")).toBeCloseTo(0.75, 1);
  expect(getShare("radialVelocity")).toBeCloseTo(0.2, 1);
});

test("standing_there_is_computed_from_data", () => {
  // TRAPPIST-1 在 TRAPPIST-1 e 的天空中約是太陽的 4 倍大；很近的恆星不能用小角度近似
  expect(getStarSize(0.1192, 0.02925)).toBeCloseTo(4.08, 1);
  expect(getStarSize(1, 1)).toBeCloseTo(1, 5);
  expect(getStarSize(1.69, 0.0234)).toBeGreaterThan(1.69 / 0.0234);

  const proxima = getStandingThere(find("proxima-cen-b"));
  expect(proxima.yearDays).toBe(11.2);
  expect(proxima.starSize).toBeCloseTo(2.9, 1);
  expect(proxima.starlight).toBe(0.641);
  expect(proxima.lightYears).toBe(4.24);
  // 航海家一號每秒約 16.9 公里
  expect(proxima.voyagerYears! / 75_000).toBeCloseTo(1, 1);
  // 大小與質量都是推估的，不計算體重
  expect(proxima.weight).toBeNull();

  expect(getStandingThere(find("trappist-1-e")).weight).toBeCloseTo(0.82, 2);

  const pulsar = getStandingThere(find("psr-b1257-12-c"));
  expect(pulsar).toMatchObject({ starSize: null, starlight: null, weight: null, yearDays: 66.5 });
  const unknown: Exoplanet = { ...find("proxima-cen-b"), period: null, distance: null };
  expect(getStandingThere(unknown)).toMatchObject({
    yearDays: null,
    lightYears: null,
    voyagerYears: null,
  });
});

test("similar_planets_state_limits", () => {
  // 規則：大小經過測量，是地球的 0.8 到 1.25 倍；星光介於火星與金星之間；沒有爭議
  const earth: Exoplanet = {
    ...find("trappist-1-e"),
    radius: 1,
    starlight: 1,
    isRadiusEstimated: false,
    isControversial: false,
  };
  expect(isSimilarToEarth(earth)).toBe(true);
  for (const change of [
    { radius: 0.79 },
    { radius: 1.26 },
    { radius: null },
    { starlight: 0.42 },
    { starlight: 1.92 },
    { starlight: null },
    { isRadiusEstimated: true },
    { isControversial: true },
  ]) {
    expect(isSimilarToEarth({ ...earth, ...change }), JSON.stringify(change)).toBe(false);
  }

  expect(summary.similar).toEqual(all.filter(isSimilarToEarth).map(({ id }) => id));
  expect(summary.similar).toContain("trappist-1-e");
  expect(summary.similar.length).toBeGreaterThanOrEqual(5);
  const distances = summary.similar.map((id) => find(id).distance!);
  expect(distances).toEqual([...distances].sort((a, b) => a - b));

  expect(resources["zh-TW"].exoplanets.similar.note).toContain("不知道它們有沒有大氣或水");
  expect(resources.en.exoplanets.similar.note).toMatch(/not known whether .* atmosphere or water/);
  // 還沒有定論的研究都寫明截至何時；選取一顆行星時會單獨顯示它的說明
  for (const { exoplanets } of Object.values(resources)) {
    const { planets } = exoplanets.notable;
    const texts = [
      exoplanets.similar.note,
      exoplanets.notable.note,
      exoplanets.faq.second.answer,
      planets["proxima-cen-b"],
      planets["trappist-1-e"],
      planets["k2-18-b"],
      planets["55-cnc-e"],
      planets["lhs-1140-b"],
    ];
    for (const text of texts) expect(text).toContain("{{date}}");
  }
  // 不可寫成已經知道適合居住
  expect(JSON.stringify(resources["zh-TW"].exoplanets)).not.toMatch(/適居|宜居|適合居住/);
  expect(JSON.stringify(resources.en.exoplanets)).not.toMatch(/habitable|Earth 2\.0|livable/i);
});

test("nearest_planets_use_the_parallax_when_the_archive_disagrees", () => {
  // 資料庫的距離欄寫 18.5 光年，視差換算是 8.3 光年
  const { nearest } = summary;
  expect(nearest.slice(6, 9)).toEqual(["luhman-16-b", "gj-411-b", "hd-95735-c"]);
  expect(highlights.find(({ id }) => id === "gj-411-b")?.distance).toBe(8.31);
});
