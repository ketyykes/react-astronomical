import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CodeBlock } from "@/components/code-block";
import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";

export function MarkdownGuide({ origin }: { origin: string }) {
  const { t } = useTranslation("developers");
  const { toLocalizedPath } = useLocale();

  return (
    <ContentSection title="Markdown" note={t("markdown.note")}>
      <div className="space-y-6 leading-relaxed text-pretty">
        <p>{t("markdown.description")}</p>
        <CodeBlock
          name={t("markdown.query")}
          code={`curl "${origin}${toLocalizedPath("/moon")}?format=md"`}
        />
        <CodeBlock
          name={t("markdown.header")}
          code={`curl -H "Accept: text/markdown" "${origin}${toLocalizedPath("/eclipses")}"`}
        />
      </div>
    </ContentSection>
  );
}

// 設定方式依各用戶端的官方文件：
// https://code.claude.com/docs/en/mcp
// https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
// https://github.com/microsoft/vscode-docs/blob/main/docs/agents/reference/mcp-configuration.md
export function McpGuide({ origin }: { origin: string }) {
  const { t } = useTranslation("developers");
  const url = `${origin}/mcp`;
  const vsCodeConfig = { mcpServers: { skywell: { type: "http", url, tools: ["*"] } } };

  return (
    <ContentSection title="MCP" note={t("mcp.note")}>
      <div className="space-y-6 leading-relaxed text-pretty">
        <p>{t("mcp.description")}</p>
        <CodeBlock name={t("mcp.url")} code={url} />
        <CodeBlock
          name={t("mcp.claudeCode")}
          code={`claude mcp add --transport http skywell ${url}`}
        />
        <CodeBlock name={t("mcp.vsCode")} code={JSON.stringify(vsCodeConfig, null, 2)} />
        <p>
          <Trans
            t={t}
            i18nKey="mcp.claude"
            components={{
              connectors: <SourceLink href="https://claude.ai/customize/connectors" />,
            }}
          />
        </p>
        <p>{t("mcp.others")}</p>
        <p>{t("mcp.webMcp")}</p>
      </div>
    </ContentSection>
  );
}

export function CalendarGuide({ origin }: { origin: string }) {
  const { t } = useTranslation("developers");
  const { locale } = useLocale();

  return (
    <ContentSection title={t("calendar.title")} note={t("calendar.note")}>
      <div className="space-y-6 leading-relaxed text-pretty">
        <p>{t("calendar.description")}</p>
        <CodeBlock
          name={t("calendar.url")}
          code={`${origin}/calendar.ics?city=taipei&lang=${locale}`}
        />
      </div>
    </ContentSection>
  );
}

export function WidgetGuide() {
  const { t } = useTranslation("developers");
  const getCityPath = useCityPath();

  return (
    <ContentSection title={t("widgets.title")} note={t("widgets.note")}>
      <p className="leading-relaxed text-pretty">
        <Trans
          t={t}
          i18nKey="widgets.description"
          components={{
            widgets: (
              <Link
                to={getCityPath("/widgets")}
                className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
    </ContentSection>
  );
}
