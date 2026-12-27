import { describe, expect, test } from "vite-plus/test";

import { buildMeta } from "@/lib/seo";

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
    expect(meta.filter((item) => "rel" in item && item.rel === "alternate")).toEqual(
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
    expect(meta).toContainEqual({ property: "og:url", content: `${ORIGIN}/` });
  });
});
