import type { UpcomingItem } from "@/lib/astronomy/upcoming-items.server";
import { getEventName } from "@/lib/event-name";
import { formatDate } from "@/lib/format-time";

import { getCountdown, SiteLink, type WidgetContext } from "./widget-document";

/** 接下來幾項天象，每一項連到該天象的頁面 */
export function EventsWidget({
  events,
  context,
}: {
  events: UpcomingItem[];
  context: WidgetContext;
}) {
  const { t, locale, city } = context;

  return (
    <>
      <h1>{t("widgets:names.events")}</h1>{" "}
      <ol>
        {events.map((event) => (
          <li key={event.id}>
            <SiteLink path={event.path} context={context}>
              <p className="when">
                <span className="count">{getCountdown(context, event.when)}</span>{" "}
                <span className="muted">
                  {formatDate(event.time, locale, city.timeZone, "short")}
                </span>
              </p>{" "}
              <p className="name">{getEventName(t, event)}</p>
            </SiteLink>{" "}
          </li>
        ))}
      </ol>
    </>
  );
}
