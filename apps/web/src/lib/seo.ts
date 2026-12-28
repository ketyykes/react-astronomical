import type { MetaDescriptor } from "react-router";

import { DEFAULT_LOCALE, localizePath, SUPPORTED_LOCALES, type Locale } from "@/i18n/config";
import { getShareImage, SHARE_IMAGE } from "@/lib/share-image";
import resources from "@/locales";
import "@/locales/texts/common";

const OG_LOCALES: Record<Locale, string> = { "zh-TW": "zh_TW", en: "en_US" };

/** 從 meta 的 matches 取得 root loader 提供的網站來源，沒有資料時回傳空字串 */
export function getOrigin(matches: readonly ({ id: string; loaderData?: unknown } | undefined)[]) {
  const data = matches.find((match) => match?.id === "root")?.loaderData;

  if (typeof data === "object" && data !== null && "origin" in data) {
    return String(data.origin);
  }
  return "";
}

/** 頁面各語系版本的 hreflang 與絕對網址，含 x-default；path 不含語系前綴 */
export function getAlternates(origin: string, path: string) {
  const getHref = (locale: Locale) => `${origin}${localizePath(path, locale)}`;

  return [
    ...SUPPORTED_LOCALES.map((locale) => ({ hrefLang: locale, href: getHref(locale) })),
    { hrefLang: "x-default", href: getHref(DEFAULT_LOCALE) },
  ];
}

/** 產生 BreadcrumbList 的 JSON-LD；items 由首頁依序到目前頁面，path 不含語系前綴 */
export function buildBreadcrumbs(
  origin: string,
  locale: Locale,
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${origin}${localizePath(path, locale)}`,
    })),
  };
}

/** 產生公開頁面的中繼資料；path 不含語系前綴，正式網址一律為不含查詢參數的絕對網址 */
export function buildMeta({
  origin,
  path,
  locale,
  title,
  description,
  jsonLd,
}: {
  origin: string;
  path: string;
  locale: Locale;
  title: string;
  description: string;
  jsonLd?: object;
}): MetaDescriptor[] {
  const url = `${origin}${localizePath(path, locale)}`;
  const image = getShareImage(path, locale);

  const meta: MetaDescriptor[] = [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    ...getAlternates(origin, path).map(
      (alternate) => ({ tagName: "link", rel: "alternate", ...alternate }) as const,
    ),
    // 同一頁的 Markdown 版本
    { tagName: "link", rel: "alternate", type: "text/markdown", href: `${url}?format=md` },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: resources[locale].common.site.name },
    { property: "og:locale", content: OG_LOCALES[locale] },
    { property: "og:image", content: `${origin}${image.path}` },
    { property: "og:image:type", content: SHARE_IMAGE.type },
    { property: "og:image:width", content: String(SHARE_IMAGE.width) },
    { property: "og:image:height", content: String(SHARE_IMAGE.height) },
    { property: "og:image:alt", content: image.alt },
    { name: "twitter:card", content: "summary_large_image" },
  ];
  if (jsonLd) meta.push({ "script:ld+json": jsonLd });

  return meta;
}
