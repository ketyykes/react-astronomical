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
  dataDate,
  children,
}: {
  body: GlobeBody;
  missions: LandingMission[];
  selected: LandingMission;
  sun: GeoPoint;
  // 任務現況查證的日期
  dataDate: string;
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
      className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr]"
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
      <LandingDetails
        ref={detailsRef}
        missions={missions}
        selected={selected}
        sun={sun}
        dataDate={dataDate}
      />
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

interface DetailTexts {
  name: string;
  summary: string;
  status: string;
  date: string;
  agency: string;
  place: string;
  coordinates: string;
  outcome: string;
  sunlight: string;
}

/** 每一項都取所有任務中最長的，組成的說明至少和任何一個任務一樣高 */
function getLongestTexts(details: DetailTexts[]): DetailTexts {
  const longest = { ...details[0] };
  for (const texts of details) {
    for (const key of Object.keys(longest) as (keyof DetailTexts)[]) {
      if (texts[key].length > longest[key].length) {
        longest[key] = texts[key];
      }
    }
  }
  return longest;
}

function LandingDetails({
  missions,
  selected,
  sun,
  dataDate,
  ref,
}: {
  missions: LandingMission[];
  selected: LandingMission;
  sun: GeoPoint;
  dataDate: string;
  ref: Ref<HTMLDivElement>;
}) {
  const { t } = useTranslation("landings");
  const { locale } = useLocale();

  function getTexts(mission: LandingMission): DetailTexts {
    return {
      name: mission.name,
      summary: mission.summary,
      status: mission.status,
      date: formatFullDate(new Date(mission.date), locale, "UTC"),
      agency: t(`agencies.${mission.agency}`),
      place: mission.place,
      coordinates: formatCoordinates(t, mission, locale),
      outcome: formatOutcome(t, mission),
      sunlight: t(isDaylit(mission, sun) ? "details.day" : "details.night"),
    };
  }

  return (
    // 看不見的那一份與說明疊在同一格，撐出最長說明的高度，切換任務時下方的內容才不會移動
    <div
      ref={ref}
      tabIndex={-1}
      className="grid content-start border-t border-foreground pt-5 outline-none *:col-start-1 *:row-start-1"
    >
      <div>
        <DetailContent texts={getTexts(selected)} dataDate={dataDate} />
        <p className="mt-4 flex flex-wrap gap-x-5 text-sm text-muted-foreground">
          <SourceLink href={selected.source}>{t("details.coordinatesSource")}</SourceLink>
          {selected.statusSource && (
            <SourceLink href={selected.statusSource}>{t("details.statusSource")}</SourceLink>
          )}
        </p>
      </div>
      {/* 底部留白是來源連結的高度 */}
      <div aria-hidden data-md-skip className="invisible pb-9">
        <DetailContent texts={getLongestTexts(missions.map(getTexts))} dataDate={dataDate} />
      </div>
    </div>
  );
}

function DetailContent({ texts, dataDate }: { texts: DetailTexts; dataDate: string }) {
  const { t } = useTranslation("landings");
  const { locale } = useLocale();
  const date = formatFullDate(new Date(dataDate), locale, "UTC");

  return (
    <>
      <div aria-live="polite">
        <h2 className="text-2xl font-bold text-balance">{texts.name}</h2>
        <p className="mt-3 leading-relaxed text-pretty">{texts.summary}</p>
        <p className="mt-2 leading-relaxed text-pretty">{texts.status}</p>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
        <Fact label={t("details.date")}>{texts.date}</Fact>
        <Fact label={t("details.agency")}>{texts.agency}</Fact>
        <Fact label={t("details.place")} note={texts.coordinates}>
          {texts.place}
        </Fact>
        <Fact label={t("details.outcome", { date })}>{texts.outcome}</Fact>
        <Fact label={t("details.sunlight")}>{texts.sunlight}</Fact>
      </dl>
    </>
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
