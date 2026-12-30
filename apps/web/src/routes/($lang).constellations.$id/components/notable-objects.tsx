import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import { DEEP_SKY_OBJECTS } from "@/lib/astronomy/deep-sky-objects";
import { formatLargeNumber, formatNumber } from "@/lib/format-number";

// 超過這個數字改用「萬」或 million
const LARGE_NUMBER = 1e6;

/** 這個星座裡值得看的星雲、星團與星系；沒有時不顯示 */
export function NotableObjects({ id: constellation }: { id: IauConstellationId }) {
  const { t } = useTranslation(["star-guide", "constellations"]);
  const { locale } = useLocale();
  const objects = DEEP_SKY_OBJECTS.filter((object) => object.constellation === constellation);
  if (objects.length === 0) return null;

  return (
    <div id="notable-objects">
      <ContentSection
        title={t("objects.title", { name: t(`constellations:names.${constellation}`) })}
        note={t("objects.note")}
      >
        <ul className="border-t border-foreground">
          {objects.map(({ id, view, distanceLightYears, sourceUrl }) => {
            const distance =
              distanceLightYears >= LARGE_NUMBER
                ? formatLargeNumber(distanceLightYears, locale, 3)
                : formatNumber(distanceLightYears, locale);
            return (
              <li key={id} className="border-b py-3 leading-relaxed text-pretty">
                <h3 className="font-bold">{t(`objects.items.${id}.name`)}</h3>
                <p>
                  {t(`objects.items.${id}.text`)}
                  {locale === "en" && " "}
                  {t(`objects.view.${view}`)}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {t("objects.distance", { distance })}{" "}
                  <SourceLink href={sourceUrl}>
                    {t("objects.source")}
                    <span className="sr-only">{t(`objects.items.${id}.name`)}</span>
                  </SourceLink>
                </p>
              </li>
            );
          })}
        </ul>
      </ContentSection>
    </div>
  );
}
