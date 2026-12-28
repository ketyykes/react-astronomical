import { cn } from "@react-astronomical/ui/lib/utils";
import { type ReactNode, type Ref, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigationType } from "react-router";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate } from "@/lib/format-time";
import type { LandingMission } from "@/lib/landings/landing-page.server";
import type { GlobeBody } from "@/lib/landings/subsolar.server";
import { type GeoPoint, isDaylit } from "@/lib/webgl/globe-view";

import { FlatMap } from "./flat-map";
import { formatCoordinates, formatOutcome } from "./format-landing";
import { Globe } from "./globe";
import { LandingDot } from "./landing-marker";

/** 需要特別標出的任務：月球是載人任務，火星是仍在運作的任務 */
function isAccentOn(body: GlobeBody) {
  return ({ isCrewed, outcome }: LandingMission) =>
    body === "moon" ? isCrewed === true : outcome === "active";
}

/** 球體與所選任務的說明；children 是頁面的標題與開頭的答案，桌面版與說明同在左欄 */
export function LandingExplorer({
  body,
  missions,
  selected,
  sun,
  children,
}: {
  body: GlobeBody;
  missions: LandingMission[];
  selected: LandingMission;
  sun: GeoPoint;
  children: ReactNode;
}) {
  const { t } = useTranslation("landings");
  const hintId = useId();
  const figureRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const { key, state } = useLocation();
  const navigationType = useNavigationType();
  // 球體只在瀏覽器裡繪製，伺服器輸出平面地圖
  const [isMounted, setIsMounted] = useState(false);
  // null 表示還在載入，或還不知道瀏覽器能不能顯示球體
  const [isLive, setIsLive] = useState<boolean | null>(null);
  const isAccent = isAccentOn(body);

  useEffect(() => setIsMounted(true), []);

  // 清單離球體很遠，從清單選取後捲到看得見球體為止，並移動焦點；上一頁、下一頁則維持原本的位置
  useEffect(() => {
    if (navigationType !== "POP" && state?.isFromList) {
      figureRef.current?.scrollIntoView({ block: "nearest" });
      detailsRef.current?.focus({ preventScroll: true });
    }
  }, [key, state, navigationType]);

  return (
    <section
      aria-label={t("explorer")}
      className="grid gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr]"
    >
      <div>{children}</div>
      <figure ref={figureRef} className="scroll-my-4 lg:row-span-2">
        {/* 影像與主題無關，標記固定使用深色主題的顏色 */}
        <div
          className={cn(
            "dark relative mx-auto flex w-full max-w-[min(38rem,80svh)] items-center noscript:max-w-none",
            isLive === false ? "max-w-none" : "aspect-square noscript:aspect-auto",
          )}
        >
          {isLive !== true && (
            <div className="w-full">
              <FlatMap
                body={body}
                missions={missions}
                selectedId={selected.id}
                isAccent={isAccent}
                sun={sun}
              />
            </div>
          )}
          {isMounted && (
            <Globe
              body={body}
              missions={missions}
              selected={selected}
              isAccent={isAccent}
              sun={sun}
              hintId={hintId}
              isLive={isLive}
              onLiveChange={setIsLive}
            />
          )}
        </div>
        <figcaption className="mt-4 space-y-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          <p data-md-skip className="flex flex-wrap gap-x-5 gap-y-1">
            <LegendItem isAccent>{t(body === "moon" ? "crewed" : "outcomes.active")}</LegendItem>
            <LegendItem isAccent={false}>{t(body === "moon" ? "uncrewed" : "ended")}</LegendItem>
          </p>
          <p>{t("globe.caption")}</p>
          <p id={hintId} data-md-skip className="noscript:hidden">
            {t(isLive === false ? "globe.unsupported" : "globe.hint")}
          </p>
        </figcaption>
      </figure>
      <LandingDetails ref={detailsRef} mission={selected} sun={sun} />
    </section>
  );
}

function LegendItem({ isAccent, children }: { isAccent: boolean; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span className="dark flex">
        <LandingDot isAccent={isAccent} />
      </span>
      {children}
    </span>
  );
}

function LandingDetails({
  mission,
  sun,
  ref,
}: {
  mission: LandingMission;
  sun: GeoPoint;
  ref: Ref<HTMLDivElement>;
}) {
  const { t } = useTranslation("landings");
  const { locale } = useLocale();
  const { name, place, date, agency, summary, status } = mission;

  return (
    // 最小高度約等於說明最長的任務，切換時下方的內容才不會移動
    <div
      ref={ref}
      tabIndex={-1}
      className="min-h-120 border-t border-foreground pt-5 outline-none sm:min-h-115 lg:min-h-122"
    >
      <div aria-live="polite">
        <h2 className="text-2xl font-bold text-balance">{name}</h2>
        <p className="mt-3 leading-relaxed text-pretty">{summary}</p>
        <p className="mt-2 leading-relaxed text-pretty">{status}</p>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
        <Fact label={t("details.date")}>
          <time dateTime={date}>{formatFullDate(new Date(date), locale, "UTC")}</time>
        </Fact>
        <Fact label={t("details.agency")}>{t(`agencies.${agency}`)}</Fact>
        <Fact label={t("details.place")} note={formatCoordinates(t, mission, locale)}>
          {place}
        </Fact>
        <Fact label={t("details.outcome")}>{formatOutcome(t, mission)}</Fact>
        <Fact label={t("details.sunlight")}>
          {t(isDaylit(mission, sun) ? "details.day" : "details.night")}
        </Fact>
      </dl>
      <p className="mt-4 flex flex-wrap gap-x-5 text-sm text-muted-foreground">
        <SourceLink href={mission.source}>{t("details.coordinatesSource")}</SourceLink>
        {mission.statusSource && (
          <SourceLink href={mission.statusSource}>{t("details.statusSource")}</SourceLink>
        )}
      </p>
    </div>
  );
}

function Fact({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-pretty tabular-nums">
        {children}
        {note && (
          <span className="mt-1 block text-sm break-keep text-muted-foreground">{note}</span>
        )}
      </dd>
    </div>
  );
}
