import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { MemoryRouter } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import {
  getUpcomingPlanetEvents,
  type UpcomingPlanetEvent,
} from "@/lib/astronomy/planet-events.server";
import { type CityId, resolveCity } from "@/lib/cities";
import { formatTime, getLocalDate } from "@/lib/format-time";
import resources from "@/locales/all.server";

import { PlanetEvents } from "./planet-events";

const NOW = new Date("2026-12-27T12:00:00Z");

function render(events: UpcomingPlanetEvent[], cityId: CityId): string {
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ resources, lng: "zh-TW", interpolation: { escapeValue: false }, initAsync: false });

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <PlanetEvents events={events} city={resolveCity(cityId)} />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe("未來一年的行星大事", () => {
  test("hidden_planet_events_are_collapsed", () => {
    const events = getUpcomingPlanetEvents(NOW, resolveCity("london"));
    const hiddenCount = events.filter(({ view }) => !view.isVisible).length;
    expect(hiddenCount).toBeGreaterThan(0);

    const [visibleHtml, hiddenHtml] = render(events, "london").split("<details");
    expect(visibleHtml).not.toContain("看不到，因為");
    expect(hiddenHtml).toContain(`在倫敦看不到的 ${hiddenCount} 項</summary>`);
    expect(hiddenHtml.match(/看不到，因為/g)).toHaveLength(hiddenCount);

    const visibleOnly = events.filter(({ view }) => view.isVisible);
    expect(render(visibleOnly, "london")).not.toContain("<details");
  });

  test("opposition_best_time_marks_next_day", () => {
    const checked = new Set<boolean>();
    for (const cityId of ["taipei", "london", "new-york"] as const) {
      const { timeZone } = resolveCity(cityId);
      for (const event of getUpcomingPlanetEvents(NOW, resolveCity(cityId))) {
        if (event.type !== "opposition" || !event.view.isVisible) {
          continue;
        }
        const { start, bestTime } = event.view;
        const isNextDay = getLocalDate(start, timeZone) !== getLocalDate(bestTime, timeZone);
        const time = formatTime(bestTime, "zh-TW", timeZone);
        expect(render([event], cityId), `${cityId} ${event.planet}`).toContain(
          isNextDay ? `，隔天 ${time} 位置最高` : `，${time} 位置最高`,
        );
        checked.add(isNextDay);
      }
    }
    // 兩種情況都要檢查到
    expect(checked.size).toBe(2);
  });
});
