import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { MoonDisc } from "@/components/moon-disc";
import { PlanetGlyph } from "@/components/planet-glyph";

const GLYPH_CLASS = "size-10 shrink-0 sm:size-12";

// id 對應語系檔的 preview
const ITEMS: { id: "chart" | "lunar" | "ages" | "star"; glyph: ReactNode }[] = [
  {
    id: "chart",
    glyph: (
      <svg viewBox="-12 -12 24 24" aria-hidden className={GLYPH_CLASS}>
        <circle r="11" vectorEffect="non-scaling-stroke" className="fill-sky stroke-foreground" />
        <path
          d="M-6 3L-2 -3L3 -1L6 -6"
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-constellation"
        />
        <path
          d="M-6 3h0M-2 -3h0M3 -1h0M6 -6h0M2 6h0"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="stroke-star"
        />
      </svg>
    ),
  },
  { id: "lunar", glyph: <MoonDisc phaseAngle={60} className={GLYPH_CLASS} /> },
  { id: "ages", glyph: <PlanetGlyph id="saturn" className={GLYPH_CLASS} /> },
  {
    id: "star",
    glyph: (
      // 星光由恆星走向右下方的地球
      <svg viewBox="-12 -12 24 24" aria-hidden className={GLYPH_CLASS}>
        <path
          d="M-5 -12Q-4.3 -5.7 2 -5Q-4.3 -4.3 -5 2Q-5.7 -4.3 -12 -5Q-5.7 -5.7 -5 -12Z"
          className="fill-planet"
        />
        <path
          d="M-1.5 -1.5L6 6"
          strokeDasharray="1.6 1.6"
          vectorEffect="non-scaling-stroke"
          className="stroke-foreground"
        />
        <circle cx="8.5" cy="8.5" r="2.5" className="fill-foreground" />
      </svg>
    ),
  },
];

/** 還沒輸入生日時，說明可以得到什麼 */
export function BirthdayPreview() {
  const { t } = useTranslation("birthday");

  return (
    <ul className="border-t border-foreground">
      {ITEMS.map(({ id, glyph }) => (
        <li key={id} className="flex items-center gap-x-5 border-b py-6 sm:gap-x-8 sm:py-8">
          {glyph}
          <div>
            <h2 className="text-xl font-bold">{t(`preview.${id}.title`)}</h2>
            <p className="mt-1 leading-relaxed text-pretty">{t(`preview.${id}.text`)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
