import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { CITIES } from "@/lib/cities";
import { NAV_ITEMS } from "@/lib/navigation";
import type resources from "@/locales";

type Texts = (typeof resources)["zh-TW"]["developers"];
// 代稱與參數來自資源登錄表，型別只是字串；endpoint-texts.test.ts 確認語系檔每一種都有
type PageKey = keyof (typeof resources)["zh-TW"]["share"];
type EndpointKey = keyof Texts["endpoints"]["descriptions"];
type ParameterKey = keyof Texts["parameters"]["descriptions"];

export interface Endpoint {
  slug: string;
  // 對應網頁的路徑，不含語系前綴
  path: string;
  parameters: string[];
  example?: Record<string, string>;
}

export function EndpointList({ endpoints }: { endpoints: Endpoint[] }) {
  const { t } = useTranslation(["developers", "common", "share"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <ContentSection title={t("endpoints.title")}>
      <p className="leading-relaxed text-pretty">
        <Trans
          t={t}
          i18nKey="endpoints.openapi"
          components={{ openapi: <SourceLink href="/openapi.json" /> }}
        />
      </p>
      <ul className="mt-6 divide-y border-y">
        {endpoints.map(({ slug, path, parameters, example }) => {
          const navItem = NAV_ITEMS.find((item) => item.path === path);
          // 不在主導覽的頁面用分享圖上的頁名，鍵與路徑相同
          const pageName = navItem
            ? t(`common:nav.${navItem.key}`)
            : t(`share:${path.slice(1) as PageKey}.title`);
          return (
            <li key={slug} className="py-4">
              <p>
                <a
                  href={`/api/v1/${slug}?${new URLSearchParams({ ...example, lang: locale })}`}
                  className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  <code className="font-bold">/api/v1/{slug}</code>
                </a>
              </p>
              <p className="mt-2 leading-relaxed text-pretty">
                {t(`endpoints.descriptions.${slug as EndpointKey}`)}
              </p>
              <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                <span>
                  {t("endpoints.parameters")}
                  <code>{parameters.join(", ")}</code>
                </span>{" "}
                <span>
                  {t("endpoints.page")}
                  <Link
                    to={getCityPath(path)}
                    className="text-foreground underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                  >
                    {pageName}
                  </Link>
                </span>
              </p>
            </li>
          );
        })}
      </ul>
    </ContentSection>
  );
}

export function ParameterList({ endpoints }: { endpoints: Endpoint[] }) {
  const { t } = useTranslation("developers");
  const parameters = [...new Set(endpoints.flatMap(({ parameters }) => parameters))];
  const cities = CITIES.map(({ id }) => id).join(", ");

  return (
    <ContentSection title={t("parameters.title")} note={t("parameters.note")}>
      <dl className="divide-y border-y">
        {parameters.map((name) => (
          <div key={name} className="gap-x-6 py-4 sm:grid sm:grid-cols-[5rem_1fr]">
            <dt className="font-bold">
              <code>{name}</code>
            </dt>
            <dd className="mt-1 leading-relaxed text-pretty sm:mt-0">
              {t(`parameters.descriptions.${name as ParameterKey}`, { cities })}
            </dd>
          </div>
        ))}
      </dl>
    </ContentSection>
  );
}
