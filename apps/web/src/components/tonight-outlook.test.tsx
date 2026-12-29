import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { MemoryRouter } from "react-router";
import { expect, test } from "vite-plus/test";

import { TonightOutlook } from "@/components/tonight-outlook";
import type { Locale } from "@/i18n/config";
import { getPlanetNight, type PlanetNight } from "@/lib/astronomy/planets.server";
import { getPlanetsTonight, getTonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { type CityId, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

const HOUR = 3_600_000;
const I18N = { "zh-TW": createI18n("zh-TW"), en: createI18n("en") };

function createI18n(locale: Locale) {
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return i18n;
}

// 同一城市與時刻的行星時段只算一次
const nights = new Map<string, PlanetNight>();

function getNight(now: Date, cityId: CityId): PlanetNight {
  const key = `${cityId} ${now.toISOString()}`;
  const night = nights.get(key) ?? getPlanetNight(now, resolveCity(cityId));
  nights.set(key, night);
  return night;
}

interface Visit {
  now: string;
  city?: CityId;
  // 從造訪的那個整點起的逐時雲量；null 代表取不到預報
  clouds: number[] | null;
  locale?: Locale;
  hasPlanets?: boolean;
}

/** 某個時刻造訪時的結論與各段文字 */
function render({
  now,
  city: cityId = "taipei",
  clouds,
  locale = "zh-TW",
  hasPlanets = true,
}: Visit) {
  const time = new Date(now);
  const from = Math.floor(time.getTime() / HOUR) * HOUR;
  const city = resolveCity(cityId);
  const forecast = clouds && {
    updatedAt: time,
    clouds: new Map(clouds.map((cloud, index) => [from + index * HOUR, cloud])),
  };
  const night = getNight(time, cityId);
  const outlook = getTonightOutlook(time, city, forecast, night);
  const planets = getPlanetsTonight(time, city, night.planets, outlook, forecast);

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={I18N[locale]}>
      <MemoryRouter initialEntries={[locale === "en" ? "/en" : "/"]}>
        <TonightOutlook outlook={outlook} planets={hasPlanets ? planets : undefined} city={city} />
      </MemoryRouter>
    </I18nextProvider>,
  );
  return [...html.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, text]) =>
    text.replaceAll(/<[^>]+>/g, "").replaceAll("&#x27;", "'"),
  );
}

// 2026-12-29 的實際預報，從台北 11 點與倫敦凌晨 2 點起
const TAIPEI = {
  now: "2026-12-29T11:00:00+08:00",
  clouds: [...Array(7).fill(90), 77, 100, 100, 100, 100, 98, 100, 100, 100, 98, 68, 55, 42],
};
const LONDON = {
  now: "2026-12-29T02:48:00Z",
  city: "london" as const,
  clouds: [76, 97, 100, 84, 6, 6],
};

test("outlook_text_before_dark", () => {
  expect(render(TAIPEI)).toEqual([
    "今晚要看運氣",
    "隔天凌晨 04:00 到 05:44 雲最少，平均雲量 62%。這段時間在天上的行星有木星、火星和金星。看逐時雲量",
  ]);
  expect(render({ ...TAIPEI, locale: "en" })).toEqual([
    "Tonight is hit or miss",
    "The clearest time is 04:00 to 05:44 the next morning, with 62% cloud cover on average. Jupiter, Mars, and Venus will be up then. See clouds hour by hour",
  ]);
  // 星座頁不提行星
  expect(render({ ...TAIPEI, hasPlanets: false })).toEqual([
    "今晚要看運氣",
    "隔天凌晨 04:00 到 05:44 雲最少，平均雲量 62%。看逐時雲量",
  ]);

  expect(render({ ...TAIPEI, clouds: Array(20).fill(12) })).toEqual([
    "今晚適合觀星",
    "19:00 到隔天 05:44 雲最少，平均雲量 12%。這段時間看得到土星、木星、火星和金星。看逐時雲量",
  ]);
  expect(render({ ...TAIPEI, clouds: Array(20).fill(85.4) })).toEqual([
    "今晚多半看不到",
    "天黑後的雲量都在 85% 以上。今晚在天上的行星有土星、木星、火星和金星，但多半被雲遮住。看逐時雲量",
  ]);
  expect(render({ ...TAIPEI, clouds: Array(20).fill(100), locale: "en" })).toEqual([
    "You probably won't see much tonight",
    "The sky is forecast to stay fully overcast after dark. Saturn, Jupiter, Mars, and Venus will be up, but mostly hidden by clouds. See clouds hour by hour",
  ]);
  // 沒有預報時不下結論
  expect(render({ ...TAIPEI, clouds: null })).toEqual([
    "今晚在天上的行星有土星、木星、火星和金星。暫時沒有雲量預報。",
  ]);
  expect(render({ ...TAIPEI, clouds: null, hasPlanets: false })).toEqual(["暫時沒有雲量預報。"]);
});

test("outlook_text_after_dark", () => {
  expect(render(LONDON)).toEqual([
    "現在雲多，多半看不到",
    "現在雲量 76%。在天上的行星有木星（南方）和火星（東南方）；土星已經落下，金星 05:19 起。",
    "06:00 到 06:43 雲最少，平均雲量 6%。看逐時雲量",
  ]);
  expect(render({ ...LONDON, locale: "en" })).toEqual([
    "Too cloudy to see much right now",
    "Cloud cover is 76% now. Jupiter (south) and Mars (southeast) are up. Saturn has set. Still to come: Venus from 05:19.",
    "The clearest time is 06:00 to 06:43, with 6% cloud cover on average. See clouds hour by hour",
  ]);
  expect(render({ ...LONDON, hasPlanets: false })).toEqual([
    "現在雲多，多半看不到",
    "現在雲量 76%。06:00 到 06:43 雲最少，平均雲量 6%。看逐時雲量",
  ]);
  // 進行中的時段
  expect(render({ ...LONDON, clouds: Array(6).fill(12) })).toEqual([
    "現在雲少，適合觀星",
    "現在雲量 12%。看得到木星（南方）和火星（東南方）；土星已經落下，金星 05:19 起。",
    "現在到 06:43 雲最少，平均雲量 12%。看逐時雲量",
  ]);
  expect(
    render({ now: "2026-12-31T20:30:00+08:00", clouds: [14, 12, 21, 56, 99, 100, 99, 99, 99, 99] }),
  ).toContain("現在到 23:00 雲最少，平均雲量 16%。看逐時雲量");
  expect(
    render({ now: "2026-12-31T20:30:00+08:00", clouds: Array(12).fill(5), locale: "en" }).at(-1),
  ).toMatch(/^The clearest time is now until 05:4\d tomorrow, with 5% cloud cover on average\./);
  // 晚上看凌晨的時段
  expect(
    render({ now: "2026-12-31T20:30:00+08:00", clouds: [...Array(6).fill(60), 9, 9, 9, 9] }).at(-1),
  ).toMatch(/^隔天凌晨 02:00 到 05:4\d 雲最少，平均雲量 9%。/);
  // 接下來一直多雲
  expect(render({ ...LONDON, clouds: [40, 97, 100, 84, 88, 90] })).toEqual([
    "現在要看運氣",
    "現在雲量 40%。在天上的行星有木星（南方）和火星（東南方）；土星已經落下，金星 05:19 起。",
    "接下來到天亮，雲量都在 84% 以上。不到 30 分鐘的放晴沒有算進去。看逐時雲量",
  ]);
  // 剛天黑時現在的雲還少，和之後的分開說
  expect(render({ now: "2026-12-29T18:20:00+08:00", clouds: [40, ...Array(12).fill(90)] })).toEqual(
    [
      "現在要看運氣",
      expect.stringMatching(/^現在雲量 40%。/),
      "接下來到天亮，雲量都在 90% 以上。看逐時雲量",
    ],
  );
  expect(render({ ...LONDON, clouds: null })).toEqual([
    "在天上的行星有木星（南方）和火星（東南方）；土星已經落下，金星 05:19 起。暫時沒有雲量預報。",
  ]);
  // 還沒升起的依時刻排列，水星比金星晚升起
  expect(render({ now: "2027-03-05T22:00:00+08:00", clouds: null })[0]).toMatch(
    /金星 04:5\d 起、水星 05:4\d 起。暫時沒有雲量預報。$/,
  );
  // 土星低於 10 度，但還沒落下
  expect(render({ ...LONDON, now: "2026-12-28T23:30:00Z", clouds: null })[0]).toContain(
    "土星已經太低",
  );
});

test("outlook_text_after_dawn", () => {
  expect(render({ now: "2026-12-30T06:20:00+08:00", clouds: Array(4).fill(5) })).toEqual([
    "天快亮了，這一晚的觀星時段已經結束",
    "06:38 日出，之後這裡會改說下一晚。",
  ]);
  expect(
    render({ now: "2026-12-30T06:20:00+08:00", clouds: Array(4).fill(5), locale: "en" }),
  ).toEqual([
    "It's almost dawn, so stargazing is over for this night",
    "Sunrise is at 06:38. After that, this page moves on to the next night.",
  ]);
});

test("outlook_text_reads_well", () => {
  for (const locale of ["zh-TW", "en"] as const) {
    for (const city of ["taipei", "london", "singapore", "sydney"] as const) {
      for (const night of ["2026-12-28", "2027-06-21", "2027-09-15"]) {
        for (let hour = 0; hour < 24; hour += 1) {
          for (const clouds of [Array(24).fill(10), Array(24).fill(50), Array(24).fill(95), null]) {
            const now = new Date(Date.parse(`${night}T00:20:00Z`) + hour * HOUR).toISOString();
            const paragraphs = render({ now, city, clouds, locale });
            const label = `${locale} ${city} ${now} ${clouds?.[0]}\n${paragraphs.join("\n")}`;

            expect(paragraphs.length, label).toBeGreaterThan(0);
            for (const text of paragraphs) {
              expect(text, label).not.toMatch(
                /\{\{|undefined|NaN|\(\)|（）|\s{2}|[。，；、]{2}|\.\./,
              );
              // 漏掉的文字會顯示鍵名，例如 planets.none
              expect(text, label).not.toMatch(/[a-z][.:][a-z]/i);
            }
            // 雲量不允許或沒有預報時，不說看得到
            if (!clouds || clouds[0] >= 30) {
              expect(paragraphs.join(""), label).not.toMatch(/(?<!肉眼)看得到|You can see/);
            }
          }
        }
      }
    }
  }
});
