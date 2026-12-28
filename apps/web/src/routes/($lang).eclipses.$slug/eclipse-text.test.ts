import i18next from "i18next";
import { expect, test } from "vite-plus/test";

import { getEclipses } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getEclipseDetails } from "./eclipse-details.server";
import { getPageMeta } from "./eclipse-text";

const i18n = i18next.createInstance();
void i18n.init({ resources, interpolation: { escapeValue: false }, initAsync: false });

test("english_description_fits_search_results", () => {
  const t = i18n.getFixedT("en", "eclipses");
  const city = resolveCity("taipei");
  for (const eclipse of getEclipses(new Date("2026-01-01"), new Date("2051-01-01"))) {
    const details = getEclipseDetails(eclipse, city);
    const { description } = getPageMeta(t, "en", details.eclipse, details.facts);
    expect(description.length, description).toBeLessThanOrEqual(160);
  }
});
