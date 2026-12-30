import { expect, test } from "vite-plus/test";

import { SUPPORTED_LOCALES } from "@/i18n/config";
import resources from "@/locales/all.server";

import { getCurrentPage, NAV_CATEGORIES, RELATED_PAGES } from "./navigation";
import { PUBLIC_PAGES } from "./site-pages";

// 不屬於任何天文主題，只放在頁尾
const FOOTER_ONLY = ["/widgets", "/developers"];

test("every_public_page_is_in_one_category", () => {
  const paths: string[] = NAV_CATEGORIES.flatMap(({ pages }) => pages.map(({ path }) => path));
  const expected = PUBLIC_PAGES.map(({ path }) => path).filter(
    (path) => !FOOTER_ONLY.includes(path),
  );
  expect(
    expected.filter((path) => !paths.includes(path)),
    "沒有分類",
  ).toEqual([]);
  expect(
    paths.filter((path, index) => paths.indexOf(path) !== index),
    "重複",
  ).toEqual([]);
  expect(
    paths.filter((path) => !(expected as string[]).includes(path)),
    "不是公開頁面",
  ).toEqual([]);

  for (const locale of SUPPORTED_LOCALES) {
    const { categories, pages } = resources[locale].common.nav;
    for (const category of NAV_CATEGORIES) {
      expect(categories[category.key], `${locale} ${category.key}`).toBeTruthy();
      for (const { key } of category.pages) {
        expect(pages[key].name, `${locale} ${key}`).toBeTruthy();
        expect(pages[key].note, `${locale} ${key}`).toBeTruthy();
      }
    }
  }
});

test("current_page_includes_its_subpages", () => {
  for (const [pathname, expected] of [
    ["/", "/"],
    ["/eclipses", "/eclipses"],
    ["/eclipses/total-solar-eclipse-2027-08-02", "/eclipses"],
    ["/calendar/2027", "/calendar"],
    // 子頁也在選單裡時，不算上一層
    ["/sun", "/sun"],
    ["/sun/taiwan", "/sun/taiwan"],
    ["/sun/taiwan/alishan", "/sun/taiwan"],
    ["/sun/street-sunsets", "/sun/street-sunsets"],
    ["/iss/tiangong", "/iss/tiangong"],
    // 名稱開頭相同但不是子頁
    ["/moon-landings", "/moon-landings"],
    ["/widgets", undefined],
    ["/not/a/page", undefined],
  ] as const) {
    expect(getCurrentPage(pathname), pathname).toBe(expected);
  }
});

test("pages_suggest_three_other_pages", () => {
  const paths = NAV_CATEGORIES.flatMap<string>(({ key, pages }) =>
    key === "lab" ? [] : pages.map(({ path }) => path),
  ).filter((path) => path !== "/");
  expect(Object.keys(RELATED_PAGES).sort()).toEqual([...paths].sort());
  for (const [path, related] of Object.entries(RELATED_PAGES)) {
    expect(new Set(related).size, path).toBe(3);
    expect(related, path).not.toContain(path);
  }
});
