import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";

import { formatMoment } from "../moon-format";
import type { MoonPage } from "../moon-page.server";

/** 那天晚上月亮旁邊的行星與亮星；整晚看不到月亮時不寫 */
export function MoonNeighbors({ page }: { page: MoonPage }) {
  const { t } = useTranslation(["moon", "sky", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { neighbors, night, current, today, city } = page;
  if (neighbors === null) return null;

  const [closest, ...others] = neighbors;
  if (!closest) {
    return (
      <p data-testid="moon-neighbors" className="text-lg leading-relaxed text-pretty">
        {t("neighbors.none")}
      </p>
    );
  }

  const reference = current ? today : night.date;
  const describe = (neighbor: (typeof neighbors)[number]) => ({
    name:
      neighbor.kind === "planet" ? t(`sky:planets.${neighbor.id}`) : t(`sky:stars.${neighbor.id}`),
    side: neighbor.side && t(`sky:moonSides.${neighbor.side}`),
    separation: formatNumber(neighbor.separation, locale, 1),
    time: formatMoment(neighbor.time, reference, { t, locale, timeZone: city.timeZone }),
  });
  const texts = [
    t(closest.side === null ? "neighbors.hidden" : "neighbors.closest", describe(closest)),
  ];
  if (others.length > 0) {
    texts.push(
      t("neighbors.others", {
        list: new Intl.ListFormat(locale).format(
          others.map((other) =>
            t(other.side === null ? "neighbors.itemHidden" : "neighbors.item", describe(other)),
          ),
        ),
      }),
    );
  }
  texts.push(t("neighbors.scale"));
  const { date, time } = closest.moment;

  return (
    <div data-testid="moon-neighbors">
      <p className="text-lg leading-relaxed text-pretty tabular-nums">
        {texts.join(locale === "en" ? " " : "")}
      </p>
      <Link
        to={getCityPath(`/sky?${new URLSearchParams({ date, time })}`)}
        className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      >
        {t("neighbors.chart")}
      </Link>
    </div>
  );
}
