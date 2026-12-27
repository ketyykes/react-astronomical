import { describe, expect, test } from "vite-plus/test";

import { buildBreadcrumbs, buildMeta } from "@/lib/seo";

const ORIGIN = "https://example.com";

describe("buildMeta", () => {
  test("build_meta_creates_absolute_canonical_and_alternates", () => {
    const meta = buildMeta({
      origin: ORIGIN,
      path: "/",
      locale: "zh-TW",
      title: "標題",
      description: "說明",
    });

    expect(meta).toContainEqual({ tagName: "link", rel: "canonical", href: `${ORIGIN}/` });
    expect(meta.filter((item) => "hrefLang" in item)).toEqual(
      [
        ["zh-TW", "/"],
        ["en", "/en"],
        ["x-default", "/"],
      ].map(([hrefLang, path]) => ({
        tagName: "link",
        rel: "alternate",
        hrefLang,
        href: `${ORIGIN}${path}`,
      })),
    );
    expect(meta).toContainEqual({
      tagName: "link",
      rel: "alternate",
      type: "text/markdown",
      href: `${ORIGIN}/?format=md`,
    });
    expect(meta).toContainEqual({ property: "og:url", content: `${ORIGIN}/` });
  });
});

describe("buildBreadcrumbs", () => {
  test("build_breadcrumbs_creates_localized_absolute_items", () => {
    const items = [
      { name: "Home", path: "/" },
      { name: "Eclipses", path: "/eclipses" },
    ];

    expect(buildBreadcrumbs(ORIGIN, "en", items)).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${ORIGIN}/en` },
        { "@type": "ListItem", position: 2, name: "Eclipses", item: `${ORIGIN}/en/eclipses` },
      ],
    });
  });
});
