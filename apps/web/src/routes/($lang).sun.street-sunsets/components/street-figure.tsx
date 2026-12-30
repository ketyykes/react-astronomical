import { useTranslation } from "react-i18next";

import { SkylineTerrain } from "@/components/skyline-terrain";

// 兩排建築物往街道盡頭變矮，盡頭在畫面中央
const BUILDINGS =
  "M0 320V34H58V78H104V66H138V112H166V140H188V156H206V176H220V206H260V182H272V160H292V134H318V146H342V92H376V104H418V48H480V320Z";
const SUN = { cy: 190, r: 14 };

/** 示意圖：街道盡頭的夕陽，前後幾天的夕陽會被兩旁的建築物擋住 */
export function StreetFigure() {
  const { t } = useTranslation("street-sunsets");

  return (
    <figure className="space-y-3">
      <svg viewBox="0 0 480 320" aria-hidden data-md-skip className="block w-full bg-sky">
        <circle cx="240" {...SUN} className="fill-moon" />
        <SkylineTerrain path={BUILDINGS} />
        <g className="fill-none stroke-moon" strokeWidth="1.5" strokeDasharray="4 4">
          <circle cx="188" {...SUN} />
          <circle cx="292" {...SUN} />
        </g>
        <path
          d="M240 214V320"
          strokeDasharray="10 12"
          strokeWidth="2"
          className="fill-none stroke-background/60 dark:stroke-foreground/40"
        />
      </svg>
      <figcaption className="text-sm text-pretty text-muted-foreground">{t("figure")}</figcaption>
    </figure>
  );
}
