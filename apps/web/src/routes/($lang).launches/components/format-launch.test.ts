import i18next from "i18next";
import { expect, test } from "vite-plus/test";

import resources from "@/locales/all.server";

import { getOrbitName, getSiteName, getStatusName, parseMission } from "./format-launch";

const i18n = i18next.createInstance();
await i18n.init({ lng: "zh-TW", resources, interpolation: { escapeValue: false } });
const t = i18n.getFixedT("zh-TW", "launches");

test("launch_names_are_translated", () => {
  expect(getSiteName(t, "Vandenberg SFB, CA, USA")).toBe("美國范登堡太空軍基地");
  expect(getStatusName(t, "Go")).toBe("確認發射");
  expect(getOrbitName(t, "LEO")).toBe("近地軌道");
});

test("unknown_names_are_shown_verbatim", () => {
  // 來源的文字不可當成 i18next 的樣板
  for (const original of ["Unlisted Site, Somewhere", "Site {{x}}", "Site $t(title)"]) {
    expect(getSiteName(t, original)).toBe(original);
    expect(getStatusName(t, original)).toBe(original);
    expect(getOrbitName(t, original)).toBe(original);
  }
});

test("unnumbered_missions_are_cleaned", () => {
  expect(parseMission("SatNet LEO Group TBD?")).toEqual({
    name: "SatNet LEO Group",
    isUnnumbered: true,
  });
  expect(parseMission("Starlink Group 15-19")).toEqual({
    name: "Starlink Group 15-19",
    isUnnumbered: false,
  });
  for (const mission of ["TBD?", "TBD", null]) {
    expect(parseMission(mission)).toEqual({ name: null, isUnnumbered: false });
  }
});
