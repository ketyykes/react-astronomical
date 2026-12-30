import { Fragment, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatDate } from "@/lib/format-time";

import type { HistoryAnswerItem } from "../history-page.server";

interface NearbyDay {
  date: string;
  days: number;
  events: HistoryAnswerItem[];
}

/** 開頭的答案：那一天的每一則大事；沒有時列出前後最近有大事的日子，近的在前 */
export function HistoryAnswer({
  date,
  isToday,
  events,
  previous,
  next,
}: {
  date: string;
  isToday: boolean;
  events: HistoryAnswerItem[];
  previous: NearbyDay;
  next: NearbyDay;
}) {
  const { t } = useTranslation("history");
  const { locale } = useLocale();
  const format = (value: string) => formatDate(new Date(value), locale, "UTC");

  if (events.length > 0) {
    return (
      <div
        data-testid="history-answer"
        aria-live="polite"
        className="max-w-prose space-y-6 lg:pt-7"
      >
        {isToday ? (
          events.map((event) => (
            <AnswerItem key={event.id} event={event}>
              <Trans
                t={t}
                i18nKey="answer.event"
                values={{ year: event.year, title: event.title, count: event.years }}
                components={{ event: <EventLink id={event.id} /> }}
              />
            </AnswerItem>
          ))
        ) : (
          <NearbyEvents events={events} />
        )}
      </div>
    );
  }

  const day = isToday ? t("answer.today") : format(date);
  const nearby = [
    { ...next, direction: "after" as const },
    { ...previous, direction: "before" as const },
  ].sort((a, b) => a.days - b.days);
  return (
    <div data-testid="history-answer" aria-live="polite" className="max-w-prose space-y-6 lg:pt-7">
      {nearby.map(({ direction, date: other, days, events: items }, index) => (
        <Fragment key={direction}>
          <p className="text-lg leading-relaxed text-pretty">
            {t(index === 0 ? `answer.nearest.${direction}` : `answer.other.${direction}`, {
              day,
              count: days,
              date: format(other),
            })}
          </p>
          <NearbyEvents events={items} />
        </Fragment>
      ))}
    </div>
  );
}

function NearbyEvents({ events }: { events: HistoryAnswerItem[] }) {
  const { t } = useTranslation("history");

  return events.map((event) => (
    <AnswerItem key={event.id} event={event}>
      <Trans
        t={t}
        i18nKey="answer.next"
        values={{ year: event.year, title: event.title }}
        components={{ event: <EventLink id={event.id} /> }}
      />
    </AnswerItem>
  ));
}

function AnswerItem({ event, children }: { event: HistoryAnswerItem; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-lg leading-relaxed text-pretty">{children}</p>
      <p className="leading-relaxed text-pretty text-muted-foreground">{event.description}</p>
    </div>
  );
}

/** 文字由 Trans 填入 */
function EventLink({ id, children }: { id: string; children?: ReactNode }) {
  return (
    <a
      href={`#${id}`}
      className="font-bold underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
    >
      {children}
    </a>
  );
}
