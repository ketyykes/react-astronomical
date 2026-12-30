import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { NAV_CATEGORIES } from "@/lib/navigation";

import { NavLinks } from "./nav-links";

/** 頁面索引的 id，沒有 JavaScript 時由頁首連過來 */
export const ALL_PAGES_ID = "all-pages";

const SOURCES = [
  { key: "catalog", url: "https://github.com/ofrohn/d3-celestial" },
  { key: "computation", url: "https://github.com/cosinekitty/astronomy" },
] as const;

export function SiteFooter() {
  const { t } = useTranslation();
  const getCityPath = useCityPath();

  return (
    <footer className="border-t print:hidden">
      <nav
        id={ALL_PAGES_ID}
        aria-labelledby={`${ALL_PAGES_ID}-title`}
        className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-4 pt-8 text-sm sm:grid-cols-3 sm:px-6 lg:grid-cols-5"
      >
        <h2 id={`${ALL_PAGES_ID}-title`} className="sr-only">
          {t("nav.allPages")}
        </h2>
        <a
          href="#top"
          className="col-span-full justify-self-start py-1.5 underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("footer.backToTop")}
        </a>
        {NAV_CATEGORIES.map((category) => (
          <section key={category.key}>
            <h3 className="text-muted-foreground">{t(`nav.categories.${category.key}`)}</h3>
            <NavLinks
              category={category}
              className="mt-2"
              linkClassName="inline-block py-1.5 decoration-input underline-offset-4 outline-ring hover:underline focus-visible:outline-2 aria-[current=page]:underline aria-[current=page]:decoration-primary"
            />
          </section>
        ))}
      </nav>
      <div className="mx-auto max-w-6xl px-4 pt-8 text-sm sm:px-6">
        <div className="grid gap-x-12 gap-y-6 border-t py-8 md:grid-cols-[1fr_auto]">
          <div className="space-y-2">
            <p>{t("site.tagline")}</p>
            <p className="text-muted-foreground">{t("footer.note")}</p>
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              {(["widgets", "developers"] as const).map((page) => (
                <Link
                  key={page}
                  to={getCityPath(`/${page}`)}
                  className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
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
                    className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                  >
                    {t(`footer.${key}Source`)}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </footer>
  );
}
