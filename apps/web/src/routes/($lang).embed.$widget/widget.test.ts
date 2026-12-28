import { readFileSync } from "node:fs";

import { RouterContextProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { localizePath, type Locale } from "@/i18n/config";
import { i18nextMiddleware } from "@/i18n/middleware";
import { formatDate } from "@/lib/format-time";
import resources from "@/locales/all.server";

import { loader as homeLoader } from "../($lang)._index/route";
import { loader as moonLoader } from "../($lang).moon/route";
import { loader } from "./route";

const ORIGIN = "https://example.com";

/** 和 React Router 一樣先執行 middleware 再執行 loader */
async function load<Result>(
  routeLoader: (args: never) => Result | Promise<Result>,
  path: string,
  params: Record<string, string> = {},
): Promise<Awaited<Result>> {
  const request = new Request(`${ORIGIN}${path}`);
  const url = new URL(request.url);
  const args = {
    request,
    url,
    params,
    pattern: url.pathname,
    context: new RouterContextProvider(),
  };
  let result: Awaited<Result>;
  await i18nextMiddleware(args as never, async () => {
    result = await routeLoader(args as never);
    return new Response();
  });
  return result!;
}

function getWidget(widget: string, search = "", locale: Locale = "zh-TW") {
  const params: Record<string, string> = locale === "zh-TW" ? { widget } : { widget, lang: locale };
  return load(loader, `${localizePath(`/embed/${widget}`, locale)}${search}`, params);
}

function getText(html: string): string {
  return html
    .replace(/<(style|title)>.*?<\/\1>/gs, "")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&#x27;", "'")
    .replace(/\s+/g, " ");
}

function getHrefs(html: string): string[] {
  return [...html.matchAll(/<a href="([^"]+)"/g)].map(([, href]) => href.replaceAll("&amp;", "&"));
}

describe("嵌入小工具", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-28T08:00:00Z") });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("moon_widget_matches_moon_page", async () => {
    const text = getText(await (await getWidget("moon", "?city=taipei")).text());
    for (const part of ["虧凸月", "照亮 76%", "新月 1月8日 11 天後", "滿月 1月22日 25 天後"]) {
      expect(text).toContain(part);
    }

    // 滿月當天、跨日與南半球都和月相頁相同
    for (const [now, city, locale] of [
      ["2026-12-28T08:00:00Z", "sydney", "en"],
      ["2027-01-21T17:00:00Z", "taipei", "zh-TW"],
      ["2027-01-22T03:00:00Z", "los-angeles", "en"],
      ["2027-01-22T18:00:00Z", "new-york", "zh-TW"],
    ] as const) {
      vi.setSystemTime(now);
      const search = `?city=${city}`;
      const params: Record<string, string> = locale === "zh-TW" ? {} : { lang: locale };
      const page = await load(moonLoader, `${localizePath("/moon", locale)}${search}`, params);
      const html = await (await getWidget("moon", search, locale)).text();
      const { moonPhases } = resources[locale].sky;

      expect(getText(html), now).toContain(moonPhases[page.moon.phase]);
      expect(getText(html), now).toContain(`${Math.round(page.moon.illumination * 100)}%`);
      for (const name of ["new", "full"] as const) {
        const { time } = page.quarters.find((quarter) => quarter.name === name)!;
        const date = formatDate(time, locale, page.city.timeZone, "short");
        expect(getText(html), now).toContain(`${moonPhases[name]} ${date} `);
      }
      expect(html.includes("rotate(180)"), city).toBe(city === "sydney");
      expect(getHrefs(html)).toEqual([
        localizePath(`/moon${search}`, locale),
        localizePath("/", locale) + search,
      ]);
    }

    // 台北 1 月 22 日 20:17 滿月
    vi.setSystemTime("2027-01-22T03:00:00Z");
    expect(getText(await (await getWidget("moon")).text())).toContain("滿月 1月22日 今天");
    vi.setSystemTime("2027-01-21T03:00:00Z");
    expect(getText(await (await getWidget("moon", "", "en")).text())).toContain(
      "full moon Jan 22 Tomorrow",
    );

    // 無效的城市與主題使用預設
    expect(await (await getWidget("moon", "?city=atlantis&theme=pink")).text()).toBe(
      await (await getWidget("moon", "?city=taipei&theme=auto")).text(),
    );
  });

  test("events_widget_matches_home_page", async () => {
    const html = await (await getWidget("events")).text();
    expect(getText(html)).toContain(
      "接下來的天象 7 天後 1月4日 象限儀座流星雨 25 天後 1月22日 滿月",
    );

    for (const [now, city, locale] of [
      ["2026-12-28T08:00:00Z", "taipei", "zh-TW"],
      ["2027-01-03T12:00:00Z", "taipei", "en"],
      ["2027-05-06T12:00:00Z", "tokyo", "zh-TW"],
      ["2030-05-31T12:00:00Z", "sydney", "en"],
    ] as const) {
      vi.setSystemTime(now);
      const search = `?city=${city}`;
      const params: Record<string, string> = locale === "zh-TW" ? {} : { lang: locale };
      const home = await load(homeLoader, `${localizePath("/", locale)}${search}`, params);
      const html = await (await getWidget("events", search, locale)).text();
      const { upcoming } = resources[locale].events;

      const items = [...html.matchAll(/<li>.*?<\/li>/gs)].map(([item]) => getText(item).trim());
      expect(items, now).toHaveLength(3);
      home.events.slice(0, 3).forEach((event, index) => {
        const countdown =
          typeof event.when === "string" ? upcoming[event.when] : `${event.when} ${upcoming.days}`;
        const date = formatDate(event.time, locale, home.city.timeZone, "short");
        expect(items[index], now).toContain(`${countdown} ${date} `);
        if (event.type === "meteorShower") {
          expect(items[index]).toContain(resources[locale].meteors.names[event.id]);
        }
        if (event.type === "fullMoon") {
          expect(items[index]).toContain(resources[locale].events.fullMoon);
        }
      });
      // 每一項連到該天象的頁面，頁尾連回首頁
      expect(getHrefs(html), now).toEqual([
        ...home.events
          .slice(0, 3)
          .map(
            ({ path }) =>
              `${localizePath(path, locale)}${path.includes("?") ? "&" : "?"}city=${city}`,
          ),
        localizePath("/", locale) + search,
      ]);
    }
  });

  test("widget_is_small_and_private", async () => {
    for (const widget of ["moon", "events"]) {
      for (const theme of ["auto", "light", "dark"]) {
        const response = await getWidget(widget, `?city=los-angeles&theme=${theme}`, "en");
        const html = await response.text();

        expect(response.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
        expect(response.headers.get("Cache-Control")).toBe("public, max-age=600");
        expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
        for (const name of ["Set-Cookie", "X-Frame-Options", "Content-Security-Policy"]) {
          expect(response.headers.has(name), name).toBe(false);
        }
        expect(html).toMatch(/^<!doctype html><html lang="en">/);
        expect(new TextEncoder().encode(html).length).toBeLessThan(15 * 1024);
        // 沒有指令碼、外部資源與事件處理
        expect(html).not.toMatch(
          /<(script|link|img|iframe|object|form)\b|\ssrc=|@import|@font-face/i,
        );
        expect(html).not.toMatch(/url\((?!#)|https?:|\son\w+=/i);
        // 不影響嵌入的網站
        for (const [link] of html.matchAll(/<a [^>]*>/g)) {
          expect(link).toContain('target="_blank" rel="noopener"');
        }
        expect(html.includes("prefers-color-scheme")).toBe(theme === "auto");
      }
    }
  });

  test("unknown_widget_or_language_is_not_found", async () => {
    for (const [path, params] of [
      ["/embed/sun", { widget: "sun" }],
      ["/embed/toString", { widget: "toString" }],
      ["/fr/embed/moon", { widget: "moon", lang: "fr" }],
    ] as const) {
      const response = await load(loader, path, params).catch((error: unknown) => error);
      expect(response, path).toBeInstanceOf(Response);
      expect((response as Response).status, path).toBe(404);
    }
  });

  test("widget_colors_match_site", async () => {
    const styles = readFileSync(
      new URL("../../../../../packages/ui/src/styles/globals.css", import.meta.url),
      "utf8",
    );
    const [light, dark] = styles.split("@variant dark-theme {");

    for (const [theme, block] of [
      ["light", light],
      ["dark", dark.split("}")[0]],
    ]) {
      const html = await (await getWidget("moon", `?theme=${theme}`)).text();
      const names = [
        "background",
        "foreground",
        "muted-foreground",
        "border",
        "ring",
        "sky",
        "moon",
      ];
      for (const name of names) {
        const [, value] = block.match(new RegExp(`--${name}: ([^;]+);`))!;
        expect(html, `${theme} ${name}`).toContain(`--${name}:${value}`);
      }
    }
  });
});
