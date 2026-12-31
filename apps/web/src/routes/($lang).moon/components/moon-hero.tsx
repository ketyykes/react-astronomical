import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";

import type { MoonPage } from "../moon-page.server";
import { CANVAS_EXTENT, useMoonMonth } from "../use-moon-month";
import { MoonDiscPhoto, MoonFacts } from "./moon-figure";
import { MoonPlayer } from "./moon-player";

// 畫布比月面大，往四周各超出這麼多
const STAGE_INSET = `${-50 * (CANVAS_EXTENT - 1)}%`;

/** 頁首：文字答案、那天晚上的月面，以及月出月落。links 在手機上排在月面之後，月面才不會太低；onSelect 改看播放到的那一天 */
export function MoonHero({
  page,
  isPending,
  onSelect,
  links,
  children,
}: {
  page: MoonPage;
  isPending: boolean;
  onSelect: (date: string) => void;
  links: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation("moon");
  const { night, city, views } = page;
  const isSouthern = city.latitude < 0;
  const stageRef = useRef<HTMLDivElement>(null);
  const month = useMoonMonth(stageRef, { date: night.date, views, isFlipped: isSouthern });

  return (
    <DeepSpace isLive={month.isLive} className="space-y-8">
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr] lg:gap-y-6">
        {/* 光暈會照到文字這一側，文字要在上面 */}
        <div className="relative z-10 space-y-6">{children}</div>
        <div className="lg:row-span-2">
          <figure>
            <div className="relative mx-auto max-w-80 sm:max-w-130">
              <MoonDiscPhoto night={night} city={city} />
              <div
                ref={stageRef}
                style={{ inset: STAGE_INSET }}
                className="pointer-events-none absolute print:hidden"
              />
            </div>
            {isSouthern && (
              <figcaption className="relative mt-6 text-center text-sm leading-relaxed text-balance text-muted-foreground">
                {t("disc.southern")}
              </figcaption>
            )}
          </figure>
          <MoonPlayer
            month={month}
            date={night.date}
            views={views}
            isPending={isPending}
            onSelect={onSelect}
          />
        </div>
        <div className="relative z-10">{links}</div>
      </div>
      <MoonFacts night={night} city={city} />
    </DeepSpace>
  );
}
