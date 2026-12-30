import { useTranslation } from "react-i18next";

import { PLANET_DISCS } from "@/components/planet-glyph";
import { PlacedTexts } from "@/components/sky-chart/chart-labels";
import { ChartStars, getVisibleStars } from "@/components/sky-chart/chart-stars";
import { type ChartLabel, placeLabels } from "@/components/sky-chart/place-labels";
import type { TelescopePlanet } from "@/lib/astronomy/telescope-view.server";

import type { Finder } from "../planet-details.server";

/** 行星周圍的星圖，行星在正中央 */
export function FinderDrawing({ id, finder }: { id: TelescopePlanet; finder: Finder }) {
  const { t } = useTranslation("planets");
  const labels: ChartLabel[] = [
    { id: "planet", x: 0, y: 0, text: t(`names.${id}`), kind: "body", extraRadius: 2 },
    ...finder.labels.map(({ name, ...label }) => ({ ...label, text: name })),
  ];
  const visibleStars = getVisibleStars(finder.stars);

  return (
    <>
      <path
        d={finder.lines}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-constellation"
      />
      <ChartStars stars={finder.stars} />
      <circle r="1.6" className={PLANET_DISCS[id].className} />
      <circle r="3.4" vectorEffect="non-scaling-stroke" className="fill-none stroke-foreground" />
      <g fontSize="7.4" className="@min-[28rem]:hidden">
        <PlacedTexts labels={placeLabels(labels, visibleStars, 7.4)} fontSize={7.4} />
      </g>
      <g fontSize="5" className="hidden @min-[28rem]:block">
        <PlacedTexts labels={placeLabels(labels, visibleStars, 5)} fontSize={5} />
      </g>
    </>
  );
}
