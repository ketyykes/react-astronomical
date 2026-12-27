import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { IssPass } from "@/lib/astronomy/iss-passes.server";
import type { City } from "@/lib/cities";

import { getPassAnswer } from "../pass-text";
import { NOW_ID } from "./iss-now";

/** 開頭的答案：下一次看得到的過境；passes 為 null 代表沒有可用的軌道資料，無法預報 */
export function IssAnswer({
  passes,
  now,
  city,
}: {
  passes: IssPass[] | null;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["iss", "common", "cities"]);
  const { locale } = useLocale();

  function getAnswer() {
    if (!passes) {
      return (
        <Trans
          t={t}
          i18nKey="answer.missing"
          components={{ nasa: <SourceLink href="https://www.nasa.gov/spot-the-station/" /> }}
        />
      );
    }
    if (passes.length === 0) {
      return t("answer.none", { city: t(`cities:${city.id}`) });
    }
    return getPassAnswer(t, { pass: passes[0], now, city, locale });
  }

  return (
    <div className="space-y-2">
      <p className="max-w-prose text-lg leading-relaxed text-pretty">{getAnswer()}</p>
      {/* 沒有軌道資料時頁面上沒有目前位置 */}
      {passes && (
        <a
          href={`#${NOW_ID}`}
          className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("now.link")}
        </a>
      )}
    </div>
  );
}
