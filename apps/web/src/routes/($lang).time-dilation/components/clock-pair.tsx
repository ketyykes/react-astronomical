import "./clock-pair.css";
import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { DilationParams } from "@/lib/physics/time-dilation";

const HOUR_MARKS = Array.from({ length: 12 }, (_, index) => index * 30);

/** 兩個時鐘同時起步：地球或遠方的走完一圈時，你的走了多少；特效開啟時載入會走一次，之後停在終點 */
export function ClockPair({
  mode,
  factor,
  referenceTime,
  travelerTime,
}: {
  mode: DilationParams["mode"];
  factor: number;
  referenceTime: string;
  travelerTime: string;
}) {
  const { t } = useTranslation("time-dilation");
  const [run, setRun] = useState(0);

  return (
    <div className="flex flex-col justify-between gap-6">
      <div key={run} className="grid grid-cols-2 gap-4 sm:gap-8">
        <Clock
          name={t(`calculator.reference.${mode}`)}
          time={referenceTime}
          turns={1}
          isReplay={run > 0}
        />
        <Clock
          name={t("calculator.you")}
          time={travelerTime}
          turns={1 / factor}
          isReplay={run > 0}
          isTraveler
        />
      </div>
      <div className="flex items-center justify-between gap-4 max-[20rem]:flex-wrap">
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          {t(`calculator.clocks.${mode}`)}
        </p>
        <Button
          variant="outline"
          onClick={() => setRun(run + 1)}
          className="h-11 gap-2 rounded-sm text-base not-effects:motion-reduce:hidden noscript:hidden"
        >
          <RotateCcw aria-hidden />
          {t("calculator.replay")}
        </Button>
      </div>
    </div>
  );
}

function Clock({
  name,
  time,
  turns,
  isReplay,
  isTraveler = false,
}: {
  name: string;
  time: string;
  turns: number;
  // 按了再走一次；特效關閉時也會走
  isReplay: boolean;
  isTraveler?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 sm:max-lg:flex-row sm:max-lg:items-center sm:max-lg:gap-4">
      <svg
        aria-hidden
        viewBox="-50 -50 100 100"
        className={cn(
          "block w-full max-w-32 shrink-0 sm:max-lg:w-28",
          isTraveler ? "text-primary" : "text-foreground",
        )}
      >
        {/* 半徑的兩倍當線寬，圓弧就會填滿成扇形 */}
        <circle
          r="22"
          pathLength="100"
          strokeWidth="44"
          strokeDasharray="100"
          strokeDashoffset={100 - 100 * turns}
          transform="rotate(-90)"
          className={cn(
            "fill-none stroke-current opacity-20 effects:animate-[clock-sweep_4s_linear]",
            isReplay && "motion-safe:animate-[clock-sweep_4s_linear]",
          )}
        />
        <circle r="48" className="fill-none stroke-current" />
        {HOUR_MARKS.map((angle) => (
          <path
            key={angle}
            d="M0 -44V-48"
            transform={`rotate(${angle})`}
            className="stroke-current"
          />
        ))}
        <path
          d="M0 0V-40"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ transform: `rotate(${360 * turns}deg)` }}
          className={cn(
            "stroke-current effects:animate-[clock-hand_4s_linear]",
            isReplay && "motion-safe:animate-[clock-hand_4s_linear]",
          )}
        />
        <circle r="3.5" className="fill-current" />
      </svg>
      <div>
        <p className="text-sm text-muted-foreground">{name}</p>
        {/* 較窄時單位可能換行，預留兩行，拖曳滑桿時下方才不會跳動 */}
        <p className="mt-1 text-xl leading-tight max-lg:min-h-[2lh] font-bold text-balance break-keep tabular-nums sm:text-2xl sm:leading-tight">
          {time}
        </p>
      </div>
    </div>
  );
}
