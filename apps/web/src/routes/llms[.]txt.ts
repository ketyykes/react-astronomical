import { DEFAULT_LOCALE, localizePath, SUPPORTED_LOCALES } from "@/i18n/config";
import { PUBLIC_PAGES } from "@/lib/site-pages";
import resources from "@/locales";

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
    ...sections,
  ].join("\n\n");

  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
