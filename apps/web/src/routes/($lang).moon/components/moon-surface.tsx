import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";

import { type SeaId, SEAS } from "../moon-features";
import type { MoonPage } from "../moon-page.server";
import { MoonMap } from "./moon-map";

export const MOON_SURFACE_ID = "moon-surface";

/** 月面上的黑影叫什麼、是什麼，以及那一晚太陽照得到哪些 */
export function MoonSurface({ page: { surface, city } }: { page: MoonPage }) {
  const { t } = useTranslation("moon");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const list = new Intl.ListFormat(locale);

  function getTonightText({ litSeas, shadowedCraters }: NonNullable<typeof surface>): string {
    const formatSeas = (ids: SeaId[]) => list.format(ids.map((id) => t(`surface.seas.${id}.name`)));
    const darkSeas = (Object.keys(SEAS) as SeaId[]).filter((id) => !litSeas.includes(id));
    const isFull = darkSeas.length === 0;
    // 列出比較少的那一邊，句子才不會太長
    let lit = t("surface.lit.some", { seas: formatSeas(litSeas) });
    if (darkSeas.length < litSeas.length)
      lit = t("surface.lit.most", { seas: formatSeas(darkSeas) });
    if (litSeas.length === 0) lit = t("surface.lit.none");
    if (isFull) lit = t("surface.lit.all");

    let relief = t(isFull ? "surface.relief.flat" : "surface.relief.terminator");
    if (shadowedCraters.length > 0) {
      const craters = list.format(shadowedCraters.map((id) => t(`surface.craters.${id}`)));
      relief = t("surface.relief.craters", { craters });
    }
    return [lit, relief].join(locale === "en" ? " " : "");
  }

  return (
    <div id={MOON_SURFACE_ID} className="scroll-mt-4">
      <ContentSection
        title={t("surface.title")}
        note={[t("surface.orientation"), ...(surface ? [t("surface.dimmed")] : [])].join(
          locale === "en" ? " " : "",
        )}
      >
        <div className="space-y-6">
          <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
            <p>{t("surface.what")}</p>
            {surface && <p data-testid="moon-lit-seas">{getTonightText(surface)}</p>}
          </div>
          <MoonMap sunLongitude={surface?.sunLongitude} flipped={city.latitude < 0} />
          <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
            <p>{t("surface.rabbit")}</p>
            <p>{t("surface.craterNote")}</p>
            <p>
              <Trans
                t={t}
                i18nKey="surface.landing"
                components={{
                  landings: (
                    <Link
                      to={getCityPath("/moon-landings")}
                      className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                    />
                  ),
                }}
              />
            </p>
            <p className="text-sm text-muted-foreground">
              <Trans
                t={t}
                i18nKey="surface.source"
                components={{
                  svs: <SourceLink href="https://svs.gsfc.nasa.gov/4720" />,
                  names: <SourceLink href="https://planetarynames.wr.usgs.gov/Page/MOON/target" />,
                  nasa: <SourceLink href="https://science.nasa.gov/moon/viewing-guide/" />,
                  rabbit: (
                    <SourceLink href="https://astronomynow.com/2024/04/02/chasing-lunar-shadows/" />
                  ),
                }}
              />
            </p>
          </div>
        </div>
      </ContentSection>
    </div>
  );
}
