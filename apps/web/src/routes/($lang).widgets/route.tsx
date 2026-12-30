import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { CodeBlock } from "@/components/code-block";
import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import {
  getEmbedCode,
  resolveWidget,
  resolveWidgetTheme,
  type WidgetTheme,
} from "@/lib/embed/widgets";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/widgets";

import type { Route } from "./+types/route";
import { WidgetSettings } from "./components/widget-settings";

// 夜視模式下，亮色的預覽會是一整片紅光，調暗一點；預覽是亮色還是暗色看裝置的設定，與本站的主題無關
const NIGHT_STYLES: Record<WidgetTheme, string | undefined> = {
  auto: "[@media(prefers-color-scheme:light)]:in-[.night]:brightness-70",
  light: "in-[.night]:brightness-70",
  dark: undefined,
};

export function loader({ url }: Route.LoaderArgs) {
  return {
    origin: url.origin,
    host: url.host,
    widget: resolveWidget(url.searchParams.get("widget")),
    city: resolveCity(url.searchParams.get("city")),
    theme: resolveWidgetTheme(url.searchParams.get("theme")),
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, widgets } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/widgets";

  return buildMeta({
    origin,
    path,
    locale,
    title: widgets.meta.title,
    description: widgets.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: widgets.title, path },
    ]),
  });
}

export default function Widgets({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("widgets");
  const { locale } = useLocale();
  const { origin, host, widget, city, theme } = loaderData;
  const code = getEmbedCode({
    origin,
    locale,
    widget,
    cityId: city.id,
    theme,
    title: t(`names.${widget}`),
  });

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          <p className="text-lg leading-relaxed text-pretty">{t("intro")}</p>
          <WidgetSettings widget={widget} theme={theme} cityId={city.id} />
        </div>
        {/* 直接用同一段程式碼當預覽，保證貼上後相同；整段重建也不會在瀏覽紀錄留下預覽框的紀錄 */}
        <div
          data-md-skip
          role="group"
          aria-label={t("preview")}
          className={cn("[&_iframe]:block", NIGHT_STYLES[theme])}
          dangerouslySetInnerHTML={{ __html: code }}
        />
      </div>
      <ContentSection title={t("code.title")} note={t("code.note")}>
        <div className="space-y-6 leading-relaxed text-pretty">
          <CodeBlock name={t("code.name")} code={code} />
          <p>{t("code.wordpress")}</p>
          <p>{t("code.size")}</p>
          <p>{t("code.blocked", { host })}</p>
        </div>
      </ContentSection>
      <ContentSection title={t("terms.title")}>
        <ul className="space-y-3 leading-relaxed text-pretty">
          {(["updates", "privacy", "commercial", "credit"] as const).map((key) => (
            <li key={key}>{t(`terms.${key}`)}</li>
          ))}
        </ul>
      </ContentSection>
    </div>
  );
}
