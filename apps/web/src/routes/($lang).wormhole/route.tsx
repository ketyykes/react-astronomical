import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { ExperimentLinks } from "@/components/experiment-links";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/wormhole";

import type { Route } from "./+types/route";
import { ViewGuide } from "./components/view-guide";
import { WormholeFaq } from "./components/wormhole-faq";
import { WormholeStatus } from "./components/wormhole-status";
import { WormholeView } from "./components/wormhole-view";

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, wormhole } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/wormhole";

  return buildMeta({
    origin,
    path,
    locale,
    title: wormhole.meta.title,
    description: wormhole.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.categories.lab, path: "/lab" },
      { name: wormhole.name, path },
    ]),
  });
}

export default function Wormhole() {
  const { t } = useTranslation(["wormhole", "common"]);

  return (
    <div className="space-y-12 lg:space-y-16">
      {/* 窄螢幕先看到畫面與按鈕，補充說明排到後面 */}
      <div className="flex flex-col gap-y-4 lg:gap-y-10 lg:pt-8">
        <div className="max-lg:contents lg:space-y-3">
          <Breadcrumbs
            parent={{ path: "/lab", name: t("common:nav.categories.lab") }}
            current={t("name")}
          />
          <div className="gap-x-12 max-lg:contents lg:grid lg:grid-cols-[5fr_7fr]">
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title")}
            </h1>
            <div className="max-w-prose max-lg:contents lg:space-y-4 lg:pt-2">
              <p className="text-xl leading-relaxed text-pretty">{t("definition")}</p>
              <p className="leading-relaxed text-pretty text-muted-foreground max-lg:order-last">
                {t("intro")}
              </p>
            </div>
          </div>
        </div>
        <WormholeView />
      </div>
      <ViewGuide />
      <WormholeStatus />
      <WormholeFaq />
      <ExperimentLinks current="wormhole" />
    </div>
  );
}
