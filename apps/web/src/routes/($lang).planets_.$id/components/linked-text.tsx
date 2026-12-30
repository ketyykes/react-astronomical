import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";

/** planet-pages 的一段文字，links 是各標籤的來源網址 */
export function LinkedText({ textKey, links }: { textKey: string; links: Record<string, string> }) {
  const { t } = useTranslation("planet-pages");

  return (
    <Trans
      t={t as never}
      i18nKey={textKey as never}
      components={Object.fromEntries(
        Object.entries(links).map(([tag, href]) => [tag, <SourceLink key={tag} href={href} />]),
      )}
    />
  );
}
