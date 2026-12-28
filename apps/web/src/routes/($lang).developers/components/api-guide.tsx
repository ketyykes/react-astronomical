import { Trans, useTranslation } from "react-i18next";

import { CodeBlock } from "@/components/code-block";
import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";

import { InlineCode } from "./inline-code";

// 與 /api/v1/tonight?location=tokyo 的實際回應相同，由 e2e 測試確認
const ERROR_EXAMPLE = {
  error: {
    code: "invalid_parameters",
    message: "location: Unknown parameter. Available parameters: city, lang",
    details: [
      {
        parameter: "location",
        message: "Unknown parameter. Available parameters: city, lang",
      },
    ],
  },
};

export function ApiExample({ origin, response }: { origin: string; response: string }) {
  const { t } = useTranslation("developers");
  const { locale } = useLocale();

  return (
    <ContentSection title="JSON API" note={t("api.note")}>
      <div className="space-y-6">
        <CodeBlock
          name={t("api.request")}
          code={`curl "${origin}/api/v1/tonight?city=taipei&lang=${locale}"`}
        />
        <CodeBlock name={t("api.response")} code={response} />
      </div>
    </ContentSection>
  );
}

export function ResponseFormat() {
  const { t } = useTranslation("developers");
  const components = { code: <InlineCode /> };

  return (
    <ContentSection title={t("format.title")}>
      <div className="space-y-6 leading-relaxed text-pretty">
        <p>
          <Trans t={t} i18nKey="format.success" components={components} />
        </p>
        <p>
          <Trans t={t} i18nKey="format.error" components={components} />
        </p>
        <CodeBlock name={t("format.example")} code={JSON.stringify(ERROR_EXAMPLE, null, 2)} />
      </div>
    </ContentSection>
  );
}
