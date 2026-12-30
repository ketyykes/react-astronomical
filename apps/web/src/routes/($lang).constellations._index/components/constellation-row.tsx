import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import resources from "@/locales";

const STAR_MARKER_ID = "constellation-star";

/** 小圖上的星點，頁面放一次，由每張小圖引用；用 display: none 隱藏會讓引用失效 */
export function StarMarker() {
  return (
    <svg aria-hidden className="absolute size-0">
      <marker
        id={STAR_MARKER_ID}
        viewBox="-1 -1 2 2"
        markerWidth="2.6"
        markerHeight="2.6"
        markerUnits="userSpaceOnUse"
      >
        <circle r="1" className="fill-star" />
      </marker>
    </svg>
  );
}

/** 連線的小圖，頁面上要有 StarMarker */
export function LineGlyph({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className="size-10 shrink-0">
      <path
        d={path}
        className="fill-none stroke-constellation"
        style={{ marker: `url(#${STAR_MARKER_ID})` }}
      />
    </svg>
  );
}

/** 一個星座：連線的小圖、名稱與一行說明 */
export function ConstellationRow({
  id,
  glyph,
  children,
}: {
  id: IauConstellationId;
  glyph: string;
  children: ReactNode;
}) {
  const { t } = useTranslation("constellations");
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <li className="border-b">
      <Link
        to={getCityPath(`/constellations/${id}`)}
        className="group flex items-center gap-x-4 py-2.5 outline-ring focus-visible:outline-2"
      >
        <LineGlyph path={glyph} />
        <span className="min-w-0">
          <span className="font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current">
            {t(`names.${id}`)}
          </span>{" "}
          {/* 英文名稱就是拉丁名 */}
          {locale !== "en" && (
            <span lang="la" className="text-sm text-muted-foreground">
              {resources.en.constellations.names[id]}{" "}
            </span>
          )}
          <span className="block text-sm tabular-nums">{children}</span>
        </span>
      </Link>
    </li>
  );
}
