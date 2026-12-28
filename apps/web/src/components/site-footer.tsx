import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";

const SOURCES = [
  { key: "catalog", url: "https://github.com/ofrohn/d3-celestial" },
  { key: "computation", url: "https://github.com/cosinekitty/astronomy" },
] as const;

export function SiteFooter() {
  const { t } = useTranslation();
  const getCityPath = useCityPath();

  return (
    <footer className="border-t print:hidden">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-6 px-4 py-8 text-sm sm:px-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          <p>{t("site.tagline")}</p>
          <p className="text-muted-foreground">{t("footer.note")}</p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            {(["widgets", "developers"] as const).map((page) => (
              <Link
                key={page}
                to={getCityPath(`/${page}`)}
                className="underline decoration-border underline-offset-4 hover:decoration-current"
              >
                {t(`footer.${page}`)}
              </Link>
            ))}
          </p>
        </div>
        <dl className="grid content-start gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          {SOURCES.map(({ key, url }) => (
            <div key={key} className="sm:contents">
              <dt className="text-muted-foreground">{t(`footer.${key}`)}</dt>
              <dd>
                <a
                  href={url}
                  rel="noreferrer"
                  className="underline decoration-border underline-offset-4 hover:decoration-current"
                >
                  {t(`footer.${key}Source`)}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </footer>
  );
}
