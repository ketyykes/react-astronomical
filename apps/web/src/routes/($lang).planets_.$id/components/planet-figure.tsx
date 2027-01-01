import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { TelescopePlanet } from "@/lib/astronomy/telescope-view.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatTime } from "@/lib/format-time";
import type resources from "@/locales";

import { JUPITER_FIELD_RADII } from "../jupiter-field";
import type { Figure } from "../planet-details.server";
import type { LivePlanetId } from "../use-live-planet";
import { FinderDrawing } from "./finder-drawing";
import { JUPITER_RADIUS, JupiterDrawing } from "./jupiter-drawing";
import { LiveEyepiece } from "./live-eyepiece";
import { getFieldArcsec, getPhaseRadius, PhaseDrawing } from "./phase-drawing";
import { SATURN_RADIUS, SaturnDrawing } from "./saturn-drawing";

type FigureText = TFunction<["planet-pages", "planets", "sky"]>;
type ConstellationKey = keyof (typeof resources)["zh-TW"]["planets"]["constellations"];

const MOON_STATES = ["transit", "hidden", "eclipsed"] as const;
// 環張開不到這個角度時像一條線，超過時張得很開
const EDGE_ON_TILT = 4;
const WIDE_TILT = 15;

/** 圓形的目鏡視野與文字說明；圖的方向以從城市看出去的為準 */
export function PlanetFigure({
  id,
  figure,
  city,
}: {
  id: TelescopePlanet;
  figure: Figure;
  city: City;
}) {
  const { t } = useTranslation(["planet-pages", "planets", "sky", "cities"]);
  const { locale } = useLocale();
  const { time, isNext } = figure;
  const values = {
    city: t(`cities:${city.id}`),
    date: formatDate(time, locale, city.timeZone),
    time: formatTime(time, locale, city.timeZone),
  };
  const title = t(`figure.titles.${id}`);
  const isFinder = figure.finder !== null;
  const caption = [
    isNext && t("figure.next"),
    t("figure.time", values),
    getScaleText(),
    // 尋星圖是用肉眼與雙筒望遠鏡看的方向
    !isFinder && t("figure.flipped"),
  ].filter((sentence) => typeof sentence === "string");

  function getScaleText(): string {
    if (figure.finder) {
      return t("figure.scale.finder", { degrees: figure.finder.radiusDegrees * 2 });
    }
    if (figure.moons) return t("figure.scale.moons", { times: JUPITER_FIELD_RADII });
    if (id === "saturn") return t("figure.scale.saturn");
    return t("figure.scale.disc", { arcsec: getFieldArcsec(id as "mercury" | "venus") });
  }

  const chart = (
    <svg
      viewBox="-102 -102 204 204"
      role="img"
      aria-label={t("figure.label", { ...values, title })}
      className="block w-full"
    >
      {isFinder && <circle r="100" className="fill-sky" />}
      {renderDrawing()}
      {isFinder && (
        <circle r="100" vectorEffect="non-scaling-stroke" className="fill-none stroke-foreground" />
      )}
    </svg>
  );

  const description = (
    <figcaption className="mt-4 space-y-2 text-pretty tabular-nums">
      <p className="leading-relaxed">
        <strong>{title}</strong>
        {locale === "en" ? ". " : "："}
        {getFigureText(t, id, figure, locale)}
      </p>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {caption.join(locale === "en" ? " " : "")}
      </p>
    </figcaption>
  );

  return (
    <figure className="@container mx-auto w-full max-w-140">
      {isFinder ? (
        <>
          {chart}
          {description}
        </>
      ) : (
        <LiveEyepiece
          id={id as LivePlanetId}
          figure={figure}
          radius={getBodyRadius(id as LivePlanetId, figure)}
          caption={description}
        >
          {chart}
        </LiveEyepiece>
      )}
    </figure>
  );

  function renderDrawing() {
    if (figure.finder) return <FinderDrawing id={id} finder={figure.finder} />;
    if (figure.moons) return <JupiterDrawing figure={figure} moons={figure.moons} />;
    if (id === "saturn") return <SaturnDrawing figure={figure} />;
    return <PhaseDrawing id={id as "mercury" | "venus"} figure={figure} />;
  }
}

/** 圖上的赤道半徑 */
function getBodyRadius(id: LivePlanetId, { diameter }: Figure): number {
  if (id === "jupiter") return JUPITER_RADIUS;
  if (id === "saturn") return SATURN_RADIUS;
  return getPhaseRadius(id, diameter);
}

/** 圖的內容，看不到圖的人也讀得到 */
function getFigureText(
  t: FigureText,
  id: TelescopePlanet,
  figure: Figure,
  locale: "zh-TW" | "en",
): string {
  const separator = locale === "en" ? " " : "";
  if (figure.finder) {
    const { guide } = figure.finder;
    const values = {
      planet: t(`planets:names.${id}`),
      constellation: t(`planets:constellations.${figure.constellation as ConstellationKey}`),
    };
    if (!guide) return t("figure.finder.none", values);
    return t("figure.finder.near", {
      ...values,
      star: guide.name,
      magnitude: formatNumber(guide.magnitude, locale, 1),
      side: t(`sky:moonSides.${guide.side}`),
      degrees: Math.round(guide.degrees),
    });
  }
  if (figure.moons) return getMoonsText(t, figure, figure.moons, locale).join(separator);
  if (id === "saturn") {
    const tilt = Math.abs(figure.axisTilt);
    let shape: "edge" | "narrow" | "wide" = "narrow";
    if (tilt < EDGE_ON_TILT) shape = "edge";
    else if (tilt >= WIDE_TILT) shape = "wide";
    return t(`figure.rings.${shape}`, { tilt: formatNumber(tilt, locale, 0) });
  }
  const percent = Math.round(figure.illumination * 100);
  return t(`figure.phase.${getPhaseShape(percent)}`, {
    percent,
    side: t(`figure.sides.${figure.sunSide}`),
  });
}

function getPhaseShape(percent: number) {
  if (percent < 25) return "crescent";
  if (percent < 45) return "thin";
  if (percent <= 55) return "half";
  if (percent <= 75) return "gibbous";
  return percent < 95 ? "nearlyFull" : "full";
}

/** 照圖上的順序列出看得到的衛星，再說明其他幾顆在哪裡 */
function getMoonsText(
  t: FigureText,
  { axisAngle }: Figure,
  moons: NonNullable<Figure["moons"]>,
  locale: "zh-TW" | "en",
): string[] {
  const list = new Intl.ListFormat(locale);
  // 衛星沿著木星的赤道排列；赤道比較接近水平時由左到右說
  const isHorizontal = Math.abs(Math.cos((axisAngle * Math.PI) / 180)) >= Math.SQRT1_2;
  const axis = isHorizontal ? "x" : "y";
  const row = [
    ...moons
      .filter(({ state }) => state === "clear")
      .map((moon) => ({ position: moon[axis], name: t(`figure.moonNames.${moon.id}`) })),
    { position: 0, name: t("planets:names.jupiter") },
  ].sort((a, b) => a.position - b.position);

  return [
    t(isHorizontal ? "figure.moons.horizontal" : "figure.moons.vertical", {
      names: list.format(row.map(({ name }) => name)),
    }),
    ...MOON_STATES.flatMap((state) => {
      const names = moons
        .filter((moon) => moon.state === state)
        .map(({ id }) => t(`figure.moonNames.${id}`));
      return names.length > 0
        ? [t(`figure.moons.${state}`, { names: list.format(names), count: names.length })]
        : [];
    }),
  ];
}
