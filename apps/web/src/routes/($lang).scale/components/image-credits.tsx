import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";

const ESO = "https://www.eso.org/public/images";
const SOURCES = {
  taiwan: "https://visibleearth.nasa.gov/collection/1484/blue-marble",
  moon: "https://svs.gsfc.nasa.gov/4720",
  planets: "https://www.solarsystemscope.com/textures/",
  orion: `${ESO}/eso1723a/`,
  tarantula: `${ESO}/eso0650a/`,
  magellanic: `${ESO}/eso1914a/`,
  barnard: `${ESO}/eso0102a/`,
  milkyWay: `${ESO}/eso1339g/`,
  hercules: "https://esahubble.org/images/opo1247a/",
  license: "https://creativecommons.org/licenses/by/4.0/",
};

/** 即時畫面裡哪些是照片、哪些是示意，以及照片的作者；沒有即時畫面時是簡單的圖形，不需要說明，但保留位置讓下方不移動 */
export function ImageCredits() {
  const { t } = useTranslation("scale");

  return (
    <div className="max-w-prose invisible space-y-2 text-sm leading-relaxed text-pretty text-muted-foreground group-has-[canvas]/space:visible not-effects:hidden lg:col-span-2 print:hidden">
      <p>{t("images.note")}</p>
      <p>
        <Trans
          t={t}
          i18nKey="images.credits"
          components={Object.fromEntries(
            Object.entries(SOURCES).map(([name, href]) => [name, <SourceLink href={href} />]),
          )}
        />
      </p>
    </div>
  );
}
