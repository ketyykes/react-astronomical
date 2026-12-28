import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { formatDate } from "@/lib/format-time";

const LINK_STYLE =
  "underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 太空史上的今天，只佔一行；今天沒有大事時是下一則 */
export function HistoryLine({
  event,
}: {
  event: { isToday: boolean; id: string; date: string; title: string };
}) {
  const { t } = useTranslation("home");
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <p data-testid="history-line" className="border-t pt-6 leading-relaxed text-pretty">
      <Trans
        t={t}
        i18nKey={event.isToday ? "history.today" : "history.next"}
        values={{
          date: formatDate(new Date(event.date), locale, "UTC"),
          year: event.date.slice(0, 4),
          title: event.title,
        }}
        components={{ event: <EventLink id={event.id} /> }}
      />
      {/* 英文句子之間需要空格，中文不用 */}
      {locale === "en" && " "}
      <Link to={getCityPath("/history")} className={LINK_STYLE}>
        {t("history.all")}
      </Link>
    </p>
  );
}

/** 文字由 Trans 填入 */
function EventLink({ id, children }: { id: string; children?: ReactNode }) {
  const getCityPath = useCityPath();

  return (
    <Link to={`${getCityPath("/history")}#${id}`} className={LINK_STYLE}>
      {children}
    </Link>
  );
}
