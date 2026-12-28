import i18next from "i18next";
import { describe, expect, test } from "vite-plus/test";

import { SUPPORTED_LOCALES } from "@/i18n/config";
import { getRegionCode, getRegionName } from "@/lib/world/region";
import resources from "@/locales/all.server";

const PLACES = [
  ["台北", 25.03, 121.56, "TW"],
  ["高雄", 22.63, 120.3, "TW"],
  ["巴西內陸", -10, -52, "BR"],
  ["撒哈拉", 24, 5, "DZ"],
  ["澳洲內陸", -25, 134, "AU"],
  ["美國中部", 40, -100, "US"],
  ["俄羅斯東端，跨過換日線", 67, -175, "RU"],
  ["北太平洋中央", 20, -160, "north-pacific"],
  ["南太平洋中央", -30, -130, "south-pacific"],
  ["北大西洋中央", 35, -45, "north-atlantic"],
  ["南大西洋中央", -25, -15, "south-atlantic"],
  ["印度洋中央", -25, 80, "indian-ocean"],
  ["南冰洋", -62, 90, "southern-ocean"],
  ["地中海", 34, 19, "mediterranean-sea"],
  ["加勒比海", 15, -75, "caribbean-sea"],
  ["南海", 13, 114, "south-china-sea"],
  ["菲律賓海", 18, 132, "philippine-sea"],
  ["日本海", 40, 135, "sea-of-japan"],
  ["阿拉伯海", 15, 64, "arabian-sea"],
  ["孟加拉灣", 14, 88, "bay-of-bengal"],
  ["裏海", 42, 51, "caspian-sea"],
  ["北極", 90, 0, "arctic-ocean"],
  ["南極", -90, 0, "AQ"],
  // 有主權爭議的地方只用地理名稱
  ["克里米亞", 45.3, 34.3, "black-sea"],
  ["西撒哈拉", 24.5, -13, "EH"],
  ["拉姆安拉", 31.9, 35.2, "levant"],
  ["加薩", 31.5, 34.45, "levant"],
  ["貝魯特", 33.9, 35.5, "levant"],
  // 台灣海峽較窄，兩格都固定為海峽，不讓沿岸陸地或南海蓋過
  ["台灣海峽", 24.5, 119.7, "taiwan-strait"],
  ["金門", 24.45, 118.37, "taiwan-strait"],
  ["澎湖", 23.57, 119.57, "taiwan-strait"],
] as const;

async function createTranslator(locale: (typeof SUPPORTED_LOCALES)[number]) {
  const instance = i18next.createInstance();
  await instance.init({ resources, lng: locale, fallbackLng: false });
  return instance.getFixedT(locale, "regions");
}

describe("地區查詢", () => {
  test("region_lookup_names_known_places", async () => {
    for (const [name, latitude, longitude, code] of PLACES) {
      expect(getRegionCode(latitude, longitude), name).toBe(code);
    }

    // 東經與西經 180 度是同一條線
    for (let latitude = -90; latitude <= 90; latitude += 1) {
      expect(getRegionCode(latitude, 180)).toBe(getRegionCode(latitude, -180));
    }

    const codes = new Set<string>();
    for (let latitude = -89; latitude < 90; latitude += 2) {
      for (let longitude = -179; longitude < 180; longitude += 2) {
        codes.add(getRegionCode(latitude, longitude));
      }
    }
    for (const locale of SUPPORTED_LOCALES) {
      const t = await createTranslator(locale);
      for (const code of codes) {
        const name = getRegionName(t, code, locale);
        expect(name, `${locale} ${code}`).toBeTruthy();
        expect(name, `${locale} ${code}`).not.toBe(code);
      }
    }

    const zh = await createTranslator("zh-TW");
    const en = await createTranslator("en");
    expect(getRegionName(zh, "TW", "zh-TW")).toBe("台灣");
    expect(getRegionName(en, "TW", "en")).toBe("Taiwan");
    expect(getRegionName(zh, "BR", "zh-TW")).toBe("巴西");
    expect(getRegionName(en, "BR", "en")).toBe("Brazil");
    expect(getRegionName(zh, "north-pacific", "zh-TW")).toBe("北太平洋");
    expect(getRegionName(en, "north-pacific", "en")).toBe("North Pacific Ocean");
  });
});
