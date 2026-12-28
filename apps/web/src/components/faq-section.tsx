import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import type resources from "@/locales";

type Resources = (typeof resources)["zh-TW"];
type FaqNamespace = {
  [N in keyof Resources]: Resources[N] extends { faq: { title: string } } ? N : never;
}[keyof Resources];
type FaqId<N extends FaqNamespace> = Exclude<keyof Resources[N]["faq"], "title">;

/**
 * 常見問題；題目與答案在語系檔的 faq，依 questions 的順序列出。
 * questions 的值是答案裡各標籤的連結，以 / 開頭的是站內頁面。
 * 標籤不可命名為 link：Trans 會當成 HTML 的空元素而遺失內容
 */
export function FaqSection<N extends FaqNamespace>({
  namespace,
  questions,
}: {
  namespace: N;
  questions: Partial<Record<FaqId<N>, Record<string, string>>>;
}) {
  // 鍵由 props 的型別保證存在，泛型的命名空間無法直接推導
  const { t } = useTranslation(namespace as FaqNamespace) as unknown as { t: TFunction };
  const getCityPath = useCityPath();

  function createLink(href: string) {
    if (!href.startsWith("/")) {
      return <SourceLink href={href} />;
    }
    return (
      <Link
        to={getCityPath(href)}
        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      />
    );
  }

  return (
    <ContentSection title={t("faq.title" as never)}>
      <div className="space-y-8">
        {Object.entries<Record<string, string>>(questions as never).map(([id, links]) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question` as never)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`faq.${id}.answer` as never}
                components={Object.fromEntries(
                  Object.entries(links).map(([tag, href]) => [tag, createLink(href)]),
                )}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
