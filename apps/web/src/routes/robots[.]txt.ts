import { localizePath, SUPPORTED_LOCALES } from "@/i18n/config";

// 不開放爬取的頁面（不含語系前綴）
const PRIVATE_PATHS = ["/login", "/dashboard"];

export function loader({ request }: { request: Request }) {
  const { origin } = new URL(request.url);

  const body = [
    "User-agent: *",
    "Allow: /",
    ...SUPPORTED_LOCALES.flatMap((locale) =>
      PRIVATE_PATHS.map((path) => `Disallow: ${localizePath(path, locale)}`),
    ),
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
