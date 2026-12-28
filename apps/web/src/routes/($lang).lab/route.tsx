import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { BirthdayGlyph } from "./components/birthday-glyph";
import { DilationGlyph } from "./components/dilation-glyph";

// id 對應語系檔的 experiments
const EXPERIMENTS = [
  {
    id: "black-hole",
    path: "/black-hole",
    image: (
      <img
        src="/black-hole.webp"
        alt=""
        width={1280}
        height={720}
        className="block h-auto w-full"
      />
    ),
  },
  {
    id: "wormhole",
    path: "/wormhole",
    image: (
      <img src="/wormhole.webp" alt="" width={1280} height={720} className="block h-auto w-full" />
    ),
  },
  { id: "time-dilation", path: "/time-dilation", image: <DilationGlyph /> },
  { id: "birthday", path: "/birthday", image: <BirthdayGlyph /> },
] as const;

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, lab } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/lab";

  return buildMeta({
    origin,
    path,
    locale,
    title: lab.meta.title,
    description: lab.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.lab, path },
    ]),
  });
}

export default function Lab() {
  const { t } = useTranslation("lab");
  const getCityPath = useCityPath();

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
          {t("title")}
        </h1>
        <p className="max-w-prose text-xl leading-relaxed text-pretty lg:pt-2">{t("intro")}</p>
      </div>
      <ul className="grid gap-x-12 gap-y-12 border-t pt-8 sm:grid-cols-2">
        {EXPERIMENTS.map(({ id, path, image }) => (
          // 連結的點擊範圍涵蓋整個項目，名稱仍只讀出標題
          // 項目數為單數時，最後一項橫跨兩欄，文字改放在圖的右側
          <li
            key={id}
            className="group relative sm:last:odd:col-span-2 sm:last:odd:grid sm:last:odd:grid-cols-2 sm:last:odd:gap-x-12"
          >
            {image}
            <div className="mt-5 sm:group-last:group-odd:mt-0">
              <h2 className="text-2xl font-bold">
                <Link
                  to={getCityPath(path)}
                  className="underline decoration-border underline-offset-4 outline-ring group-hover:decoration-current after:absolute after:inset-0 focus-visible:outline-2"
                >
                  {t(`experiments.${id}.name`)}
                </Link>
              </h2>
              <p className="mt-2 max-w-prose leading-relaxed text-pretty">
                {t(`experiments.${id}.description`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
