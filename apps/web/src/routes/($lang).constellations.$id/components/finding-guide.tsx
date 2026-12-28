import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { getDirectionKey } from "@/lib/direction";
import { formatNumber } from "@/lib/format-number";

import type { ConstellationDetails, Neighbor } from "../constellation-details.server";

const GUIDE_STARS = 3;
// 市區通常只看得到比這更亮的星；最亮的星暗於 FAINT 時，整個星座在市區都很難看到
const BRIGHT_MAGNITUDE = 1.5;
const FAINT_MAGNITUDE = 3.5;

/** 由資料得出的辨認方法：最亮的幾顆星，以及附近的星座在哪個方向 */
export function FindingGuide({ details }: { details: ConstellationDetails }) {
  const { t } = useTranslation("constellations");
  const { locale } = useLocale();
  const { id, stars, neighbors, visibility } = details;
  const name = t(`names.${id}`);
  const [brightest] = stars;

  const guideStars = stars.slice(0, GUIDE_STARS).map((star) =>
    t("detail.find.star", {
      star: star.name,
      magnitude: formatNumber(star.magnitude, locale, 1),
    }),
  );
  const sentences = [
    t("detail.find.stars", { stars: new Intl.ListFormat(locale).format(guideStars) }),
  ];
  if (id === "ser") {
    sentences.unshift(t("detail.find.split"));
  }
  if (brightest.magnitude > FAINT_MAGNITUDE) {
    sentences.push(t("detail.find.faint", { name }));
  } else if (brightest.magnitude <= BRIGHT_MAGNITUDE && visibility.status === "visible") {
    sentences.push(t("detail.find.bright", { star: brightest.name }));
  }

  return (
    <ContentSection title={t("detail.find.title", { name })}>
      <p className="max-w-prose leading-relaxed text-pretty">
        {/* 英文句子之間需要空格，中文不用 */}
        {sentences.join(locale === "en" ? " " : "")}
      </p>
      {neighbors.length > 0 && <NeighborList neighbors={neighbors} />}
    </ContentSection>
  );
}

function NeighborList({ neighbors }: { neighbors: Neighbor[] }) {
  const { t } = useTranslation(["constellations", "common"]);
  const getCityPath = useCityPath();

  // 由北開始順時針排列，在圖中間的放最前面；同一方向的列在一起
  const groups = new Map<string, Neighbor[]>();
  for (const neighbor of [...neighbors].sort((a, b) => getOrder(a) - getOrder(b))) {
    const label =
      neighbor.azimuth === null
        ? t("detail.find.center")
        : t(`common:directions.${getDirectionKey(neighbor.azimuth)}`);
    groups.set(label, [...(groups.get(label) ?? []), neighbor]);
  }

  return (
    <>
      <h3 className="mt-8 font-bold">{t("detail.find.neighbors")}</h3>
      <p className="mt-1 text-sm text-pretty text-muted-foreground">
        {t("detail.find.neighborsNote")}
      </p>
      <dl className="mt-3 grid gap-x-8 border-t border-foreground sm:grid-cols-2">
        {[...groups].map(([label, items]) => (
          <div
            key={label}
            className="grid grid-cols-[4rem_1fr] items-baseline gap-x-3 border-b py-1 [&:lang(en)]:grid-cols-[6rem_1fr]"
          >
            <dt className="text-sm text-muted-foreground first-letter:uppercase">{label}</dt>
            <dd className="flex flex-wrap gap-x-4">
              {items.map(({ id }) => (
                <Link
                  key={id}
                  to={getCityPath(`/constellations/${id}`)}
                  className="py-2 underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  {t(`names.${id}`)}
                </Link>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function getOrder({ azimuth }: Neighbor): number {
  if (azimuth === null) {
    return -1;
  }
  // 337.5 度之後也算北方
  return Math.round(azimuth / 45) % 8;
}
