import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import { METEOR_SHOWERS, type MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import type { City } from "@/lib/cities";
import { formatDate } from "@/lib/format-time";

// 輻射點所在的星座與名稱由來的星座，兩者可能不同
const SHOWER_CONSTELLATIONS: Record<MeteorShowerId, IauConstellationId[]> = {
  quadrantids: ["boo"],
  lyrids: ["lyr", "her"],
  "eta-aquariids": ["aqr"],
  "southern-delta-aquariids": ["aqr"],
  "alpha-capricornids": ["cap"],
  perseids: ["per", "cas"],
  draconids: ["dra"],
  "southern-taurids": ["tau"],
  orionids: ["ori"],
  "northern-taurids": ["tau"],
  leonids: ["leo"],
  geminids: ["gem"],
  ursids: ["umi"],
};

// 黃道經過的 13 個星座，太陽與行星都會經過
const ECLIPTIC_IDS = new Set<IauConstellationId>([
  "ari",
  "tau",
  "gem",
  "cnc",
  "leo",
  "vir",
  "lib",
  "sco",
  "oph",
  "sgr",
  "cap",
  "aqr",
  "psc",
]);

/** 與這個星座有關的其他頁面 */
export function RelatedLinks({ id, city }: { id: IauConstellationId; city: City }) {
  const { t } = useTranslation(["constellations", "meteors", "solar-system", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const name = t(`names.${id}`);

  // 活動期間每年相同，年份只用來組成日期
  const formatMonthDay = (monthDay: string) =>
    formatDate(new Date(`2001-${monthDay}T00:00:00Z`), locale, "UTC");

  const items = METEOR_SHOWERS.filter((shower) =>
    SHOWER_CONSTELLATIONS[shower.id].includes(id),
  ).map((shower) => ({
    path: `/meteor-showers/${shower.id}`,
    title: t(`meteors:names.${shower.id}`),
    note: t("detail.related.shower", {
      name,
      from: formatMonthDay(shower.activeFrom),
      to: formatMonthDay(shower.activeTo),
    }),
  }));
  if (ECLIPTIC_IDS.has(id)) {
    items.push(
      {
        path: "/planets",
        title: t("detail.related.planets"),
        note: t("detail.related.planetsNote", { name }),
      },
      {
        path: "/solar-system",
        title: t("solar-system:name"),
        note: t("detail.related.solarSystemNote", { name }),
      },
      {
        path: "/birthday",
        title: t("detail.related.birthday"),
        note: t("detail.related.birthdayNote", { name }),
      },
    );
  }
  items.push({
    path: "/",
    title: t("detail.related.sky", { city: t(`cities:${city.id}`) }),
    note: t("detail.related.skyNote"),
  });

  return (
    <ContentSection title={t("detail.related.title")}>
      <ul className="border-t border-foreground">
        {items.map(({ path, title, note }) => (
          <li key={path} className="border-b py-3">
            <Link
              to={getCityPath(path)}
              className="font-bold underline decoration-border underline-offset-4 outline-ring first-letter:uppercase hover:decoration-current focus-visible:outline-2"
            >
              {title}
            </Link>
            <p className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">{note}</p>
          </li>
        ))}
      </ul>
    </ContentSection>
  );
}
