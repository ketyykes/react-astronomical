import { renderToStaticMarkup } from "react-dom/server";

import { parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { getMoonState, getUpcomingQuarters } from "@/lib/astronomy/moon.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { getUpcomingItems } from "@/lib/astronomy/upcoming-items.server";
import { resolveCity } from "@/lib/cities";
import { resolveWidgetTheme, WIDGET_IDS, type WidgetId } from "@/lib/embed/widgets";

import type { Route } from "./+types/route";
import { EventsWidget } from "./components/events-widget";
import { MoonWidget } from "./components/moon-widget";
import {
  WIDGET_NAMESPACES,
  WidgetDocument,
  type WidgetContext,
} from "./components/widget-document";

const EVENT_COUNT = 3;

function renderContent(widget: WidgetId, now: Date, context: WidgetContext) {
  const { city } = context;

  if (widget === "moon") {
    // 連續四個朔弦望之中，新月與滿月各一次
    return (
      <MoonWidget
        now={now}
        moon={getMoonState(now)}
        quarters={getUpcomingQuarters(now, 4)}
        context={context}
      />
    );
  }
  const { sunrise } = getTonight(now, city);
  return (
    <EventsWidget events={getUpcomingItems(now, city, sunrise, EVENT_COUNT)} context={context} />
  );
}

/** 放進其他網站 iframe 的小工具：獨立的 HTML，沒有指令碼與外部檔案，因此不經過網站的外框 */
export function loader({ params, url, context }: Route.LoaderArgs) {
  // 資源路由不會執行上層的 loader，語系要自己檢查
  const locale = parseLocalePrefix(params.lang);
  const widget = WIDGET_IDS.find((id) => id === params.widget);
  if (!locale || !widget) {
    return new Response("Not found", { status: 404 });
  }

  const t = getI18nInstance(context).getFixedT(locale, WIDGET_NAMESPACES);
  const widgetContext = { t, locale, city: resolveCity(url.searchParams.get("city")) };
  const html = renderToStaticMarkup(
    <WidgetDocument
      title={t(`widgets:names.${widget}`)}
      theme={resolveWidgetTheme(url.searchParams.get("theme"))}
      context={widgetContext}
    >
      {renderContent(widget, new Date(), widgetContext)}
    </WidgetDocument>,
  );

  return new Response(`<!doctype html>${html}`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=600",
      // 內容很少，只收錄說明頁 /widgets
      "X-Robots-Tag": "noindex",
    },
  });
}
