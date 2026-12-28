import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { KpForecast } from "@/lib/aurora/aurora-forecast.server";

import { getKpAnswer } from "../aurora-format";
import { OFFICIAL_PAGES } from "./official-pages";

/** 開頭的答案；kp 為 null 代表取不到 Kp，isAllMissing 代表所有來源都取不到 */
export function AuroraAnswer({
  kp,
  isAllMissing = false,
}: {
  kp: KpForecast | null;
  isAllMissing?: boolean;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();

  return (
    <p className="max-w-prose text-lg leading-relaxed text-pretty">
      {kp ? (
        getKpAnswer(t, kp, locale)
      ) : (
        <Trans
          t={t}
          i18nKey={isAllMissing ? "answer.missing" : "answer.missingKp"}
          components={{
            map: <SourceLink href={OFFICIAL_PAGES.map} />,
            forecast: <SourceLink href={OFFICIAL_PAGES.forecast} />,
          }}
        />
      )}
    </p>
  );
}
