import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { MemoryRouter } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { type CityId, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { NightTimeline } from "./night-timeline";

function render(time: string, cityId: CityId): string {
  const now = new Date(time);
  const city = resolveCity(cityId);
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ resources, lng: "zh-TW", interpolation: { escapeValue: false }, initAsync: false });

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <NightTimeline night={getPlanetNight(now, city)} now={now} city={city} />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe("整夜時間軸", () => {
  test("timeline_marks_current_time", () => {
    // 台北 2026-12-27 日落約 17:12，隔天日出約 06:38
    for (const [time, label] of [
      ["2026-12-27T17:30:00+08:00", "現在 17:30"],
      ["2026-12-28T00:20:00+08:00", "現在 00:20"],
      ["2026-12-28T06:20:00+08:00", "現在 06:20"],
    ]) {
      const html = render(time, "taipei");
      expect(html, time).toContain('data-testid="timeline-now"');
      expect(html, time).toContain(label);
    }

    for (const time of ["2026-12-27T12:00:00+08:00", "2026-12-28T07:00:00+08:00"]) {
      const html = render(time, "taipei");
      expect(html, time).toContain("<svg");
      expect(html, time).not.toContain("timeline-now");
      expect(html, time).not.toContain("現在");
    }
  });

  test("timeline_explains_night_without_full_darkness", () => {
    const html = render("2027-06-21T23:30:00+01:00", "london");

    expect(html).toContain("整夜天色都不會全暗");
    expect(html).not.toContain("天色全暗");
  });

  test("timeline_hour_labels_keep_distance", () => {
    const getHourLabels = (html: string) =>
      [...html.matchAll(/text-anchor="middle">(\d{2}:\d{2})</g)].map(([, label]) => label);

    // 紐約 2027-03-14 02:00 直接跳到 03:00，00:00 與 03:00 實際只差 2 小時
    expect(getHourLabels(render("2027-03-13T12:00:00-05:00", "new-york"))).toEqual([
      "18:00",
      "21:00",
      "00:00",
      "06:00",
    ]);
    expect(getHourLabels(render("2027-03-14T12:00:00-04:00", "new-york"))).toEqual([
      "21:00",
      "00:00",
      "03:00",
      "06:00",
    ]);
  });
});
