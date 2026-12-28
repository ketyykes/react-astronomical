import { DEFAULT_LOCALE, localizePath, SUPPORTED_LOCALES } from "@/i18n/config";
import { RATE_LIMIT_DESCRIPTION } from "@/lib/agent/rate-limit.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import { AURORA_PLACES } from "@/lib/aurora/places";
import { PUBLIC_PAGES } from "@/lib/site-pages";
import resources from "@/locales/all.server";

/** 不必解析網頁就能取得資料的入口；供代理程式閱讀，與 API 的說明一樣使用英文 */
function getDataAccessSection(origin: string) {
  const slugs = AGENT_RESOURCES.map(({ slug }) => slug).join(", ");
  const required = AGENT_RESOURCES.flatMap(({ slug, example }) =>
    example ? [`${slug} also requires ?${new URLSearchParams(example)}`] : [],
  ).join("; ");

  return [
    "## Data access",
    "",
    `- [JSON API](${origin}/api/v1/tonight): No key required. GET /api/v1/{name}, where name is one of ${slugs}. Optional ?city= (default taipei) and ?lang=en; see the OpenAPI document for accepted values. aurora takes ?place= (default ${AURORA_PLACES[0].id}) instead of ?city=. For example, ${required}`,
    `- [OpenAPI document](${origin}/openapi.json): Parameters and response schemas of the JSON API`,
    `- [MCP server](${origin}/mcp): The same data as read-only tools over Streamable HTTP, no sign-in`,
    `- Rate limit: ${RATE_LIMIT_DESCRIPTION} Beyond that you get HTTP 429 with a Retry-After header in seconds. Web pages are not limited`,
    `- [Markdown pages](${origin}/?format=md): Add \`?format=md\` to any page below, or request it with \`Accept: text/markdown\``,
  ].join("\n");
}

// 格式依 https://llmstxt.org
export function loader({ request }: { request: Request }) {
  const { origin } = new URL(request.url);
  const siteName = SUPPORTED_LOCALES.map((locale) => resources[locale].common.site.name).join(" ");

  const sections = SUPPORTED_LOCALES.map((locale) => {
    const links = PUBLIC_PAGES.map(({ path, namespace }) => {
      const { title, description } = resources[locale][namespace].meta;
      return `- [${title}](${origin}${localizePath(path, locale)}): ${description}`;
    });
    return [`## ${locale}`, "", ...links].join("\n");
  });

  const body = [
    `# ${siteName}`,
    `> ${resources[DEFAULT_LOCALE].common.site.tagline}`,
    getDataAccessSection(origin),
    ...sections,
  ].join("\n\n");

  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
