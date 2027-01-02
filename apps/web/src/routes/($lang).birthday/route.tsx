import { Trans, useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { ExperimentLinks } from "@/components/experiment-links";
import { SkyChartFigure } from "@/components/sky-chart/sky-chart";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getBirthdayError } from "@/lib/astronomy/birthday";
import { type BirthdaySky, getBirthdaySky } from "@/lib/astronomy/birthday.server";
import { type City, resolveCity } from "@/lib/cities";
import { formatFullDate, formatTime, getLocalDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/birthday";
import "@/locales/texts/cities";
import "@/locales/texts/lunar";
import "@/locales/texts/planets";
import "@/locales/texts/sky";

import type { Route } from "./+types/route";
import { getBirthNight } from "./birth-night/birth-night.server";
import { BirthNightSky } from "./components/birth-night-sky";
import { BirthdayFaq } from "./components/birthday-faq";
import { BirthdayForm } from "./components/birthday-form";
import { BirthdayPreview } from "./components/birthday-preview";
import { BirthdaySources } from "./components/birthday-sources";
import { BirthdayStar } from "./components/birthday-star";
import { CopyLink } from "./components/copy-link";
import { LunarBirthday } from "./components/lunar-birthday";
import { PlanetAges } from "./components/planet-ages";
import { SkySummary } from "./components/sky-summary";

export function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const date = url.searchParams.get("date");
  const now = new Date();
  // 沒有 date 是第一次造訪，不算錯誤
  const error = date === null ? null : getBirthdayError(date, city, now);

  const sky = date === null || error ? null : getBirthdaySky(date, city, now);

  return { city, date, now, error, sky, night: sky && getBirthNight(sky, city) };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, birthday, cities } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/birthday";

  let { title, description } = birthday.meta;
  if (loaderData?.sky) {
    const values = {
      date: formatFullDate(new Date(loaderData.sky.date), locale, "UTC"),
      city: cities[loaderData.city.id],
    };
    const fill = (text: string) =>
      text.replace("{{date}}", values.date).replace("{{city}}", values.city);
    title = fill(birthday.meta.resultTitle);
    description = fill(birthday.meta.resultDescription);
  }

  const tags = buildMeta({
    origin,
    path,
    locale,
    title,
    description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.categories.lab, path: "/lab" },
      { name: birthday.name, path },
    ]),
  });
  // 網址裡有個人的生日，不讓搜尋引擎收錄
  if (typeof loaderData?.date === "string") {
    tags.push({ name: "robots", content: "noindex" });
  }
  return tags;
}

export default function Birthday({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["birthday", "cities", "common"]);
  const { locale } = useLocale();
  const { city, date, now, error, sky, night } = loaderData;
  const titleValues = sky && {
    date: formatFullDate(new Date(sky.date), locale, "UTC"),
    city: t(`cities:${city.id}`),
  };

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]">
        <div className="space-y-3 lg:self-end">
          <Breadcrumbs
            parent={{ path: "/lab", name: t("common:nav.categories.lab") }}
            current={t("name")}
          />
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {titleValues ? (
              // 寬度不夠時在日期與城市之間換行
              <Trans
                t={t}
                i18nKey="resultTitle"
                values={titleValues}
                components={{ part: <span className="inline-block" /> }}
              />
            ) : (
              t("title")
            )}
          </h1>
          {sky ? (
            <SkySummary sky={sky} city={city} />
          ) : (
            <p className="max-w-prose text-lg leading-relaxed text-pretty">{t("intro")}</p>
          )}
        </div>
        {/* 有結果時，窄螢幕先看到星圖，表單排到後面 */}
        <div className={sky ? "space-y-8 max-lg:order-last" : undefined}>
          {/* 換了結果就重新開始，不沿用上一次複製的訊息 */}
          {sky && <CopyLink key={`${date}-${city.id}`} />}
          <BirthdayForm
            date={date ?? ""}
            city={city}
            now={now}
            error={error}
            resultTitle={titleValues && t("meta.resultTitle", titleValues)}
          />
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          {sky ? <BirthChart sky={sky} city={city} /> : <BirthdayPreview />}
        </div>
      </div>
      {sky && (
        <>
          {/* 換了結果就從那一晚的日落重新開始 */}
          {night && (
            <BirthNightSky
              key={`${date}-${city.id}`}
              night={night}
              starId={sky.star.id}
              city={city}
            />
          )}
          <LunarBirthday sky={sky} today={getLocalDate(now, city.timeZone)} />
          <PlanetAges sky={sky} city={city} now={now} />
          <BirthdayStar star={sky.star} city={city} date={sky.date} />
        </>
      )}
      <BirthdayFaq />
      <BirthdaySources />
      <ExperimentLinks current="birthday" />
    </div>
  );
}

function BirthChart({ sky, city }: { sky: BirthdaySky; city: City }) {
  const { t } = useTranslation(["birthday", "cities"]);
  const { locale } = useLocale();
  const moment = {
    date: formatFullDate(sky.chart.time, locale, city.timeZone),
    time: formatTime(sky.chart.time, locale, city.timeZone),
  };

  return (
    <SkyChartFigure
      chart={sky.chart}
      moon={sky.moon}
      city={city}
      label={t("chart.label", { city: t(`cities:${city.id}`), ...moment })}
      caption={t("chart.caption", moment)}
    />
  );
}
