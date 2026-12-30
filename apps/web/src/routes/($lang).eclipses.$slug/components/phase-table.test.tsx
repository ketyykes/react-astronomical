import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { MemoryRouter } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import type { SolarCityView, SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getEclipseDetails } from "../eclipse-details.server";
import { PhaseTable } from "./phase-table";

// 目錄裡沒有城市看得到環食，以虛構的資料驗證；slug 對應目錄中的日食，前後一次才查得到
function getEclipse(kind: "total" | "annular"): SolarEclipse {
  const view: SolarCityView = {
    kind,
    obscuration: kind === "total" ? 1 : 0.86,
    begin: "2028-01-26T01:00:00Z",
    totalBegin: "2028-01-26T02:28:00Z",
    peak: "2028-01-26T02:30:00Z",
    totalEnd: "2028-01-26T02:32:00Z",
    end: "2028-01-26T04:00:00Z",
    visibleBegin: "2028-01-26T01:00:00Z",
    visibleEnd: "2028-01-26T04:00:00Z",
  };
  return {
    type: "solar",
    slug: "annular-solar-eclipse-2028-01-26",
    // 全環食在各地看到的類型不同，名稱要依當地類型
    kind: "hybrid",
    peak: view.peak,
    cities: { taipei: view },
  };
}

function render(kind: "total" | "annular", locale: Locale): string {
  const city = resolveCity("taipei");
  const { eclipse, view, phases } = getEclipseDetails(getEclipse(kind), city);
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ resources, lng: locale, interpolation: { escapeValue: false }, initAsync: false });

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[locale === "en" ? "/en" : "/"]}>
        <PhaseTable
          isPast={false}
          isStreamedSoon
          localType={view?.type ?? eclipse}
          phases={phases}
          isVisible
          city={city}
        />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe("各階段時刻表", () => {
  test("phase_table_names_follow_local_kind", () => {
    const annular = render("annular", "zh-TW");
    expect(annular).toContain("環食始</th>");
    expect(annular).toContain("環食終</th>");
    expect(annular).toContain("環食始到環食終之間");
    expect(annular).not.toMatch(/食既|生光|全食/);

    const total = render("total", "zh-TW");
    expect(total).toContain("食既</th>");
    expect(total).toContain("生光</th>");
    expect(total).toContain("食既到生光之間是全食");
    expect(total).not.toContain("環食");

    const english = render("annular", "en");
    expect(english).toContain("Ring starts</th>");
    expect(english).toContain("Ring ends</th>");
    expect(english).not.toContain("full phase");
  });
});
