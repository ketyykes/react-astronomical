import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { type AsteroidApproach, isClearOfEarth } from "@/lib/asteroids/asteroid";

import { getNextAnswer } from "../asteroid-format";
import { SOURCES } from "../sources";

/** 開頭的答案；approaches 為 null 代表拿不到名單 */
export function AsteroidAnswer({ approaches }: { approaches: AsteroidApproach[] | null }) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();

  if (!approaches) {
    return (
      <p>
        <Trans
          t={t}
          i18nKey="answer.missing"
          components={{ cneos: <SourceLink href={SOURCES.approachList} /> }}
        />
      </p>
    );
  }
  if (approaches.length === 0) {
    return <p>{t("answer.empty")}</p>;
  }

  const unclear = approaches.filter((approach) => !isClearOfEarth(approach));
  // 英文句子之間需要空格，中文不用
  const space = locale === "en" ? " " : "";

  return (
    <p>
      {unclear.length === 0 ? (
        <strong>{t("answer.clear")}</strong>
      ) : (
        <Trans
          t={t}
          i18nKey="answer.unclear"
          values={{ names: new Intl.ListFormat(locale).format(unclear.map(({ name }) => name)) }}
          components={{ sentry: <SourceLink href={SOURCES.sentry} /> }}
        />
      )}
      {unclear.length > 0 && unclear.length < approaches.length && (
        <>
          {space}
          {t("answer.othersClear")}
        </>
      )}
      {space}
      {getNextAnswer(t, approaches[0], locale).join(space)}
    </p>
  );
}
