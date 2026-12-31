import { Button } from "@react-astronomical/ui/components/button";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";
import { getJump, WORLDS } from "@/lib/physics/gravity";

import { JumpChart, type Jumper } from "./jump-chart";

// 重力最強的在最左邊，因此由左到右依序落地
const JUMPERS: Jumper[] = WORLDS.map(({ id, ratio }) => ({ id, ratio, ...getJump(ratio) })).sort(
  (a, b) => b.ratio - a.ratio,
);
const LAST_LANDING = JUMPERS[JUMPERS.length - 1].time;
// 起跳前與全部落地後各在地面停一下（秒）
const PAUSE = 0.5;

/** 各星球的人同時起跳，以真實時間播放；沒有播放時停在每個人的最高點 */
export function JumpContest() {
  const { t } = useTranslation("gravity");
  const { locale } = useLocale();
  const titleId = useId();
  // 起跳後的秒數，起跳前為負值；沒有播放時為 null
  const [seconds, setSeconds] = useState<number | null>(null);
  const isPlaying = seconds !== null;

  useAnimationFrame(isPlaying, (elapsed) => {
    // 畫面忙碌時，下一格可能比上一次的更新先到，因此以最新的值累加，才不會漏算時間
    setSeconds((current) => {
      if (current === null) return null;
      const next = current + elapsed / 1000;
      return next < LAST_LANDING + PAUSE ? next : null;
    });
  });

  return (
    <section aria-labelledby={titleId} className="border-t pt-8">
      <div className="flex justify-between gap-x-12 gap-y-4 max-lg:flex-col lg:items-end">
        <div>
          <h2 id={titleId} className="text-2xl font-bold">
            {t("jump.title")}
          </h2>
          <p className="mt-3 max-w-prose leading-relaxed text-pretty">{t("jump.note")}</p>
        </div>
        <div className="flex items-center gap-4 not-effects:motion-reduce:hidden noscript:hidden">
          <Button
            onClick={() => setSeconds(-PAUSE)}
            disabled={isPlaying}
            // 播放時保留鍵盤焦點
            focusableWhenDisabled
            className="h-11 rounded-sm px-6 text-base aria-disabled:opacity-50"
          >
            {t("jump.play")}
          </Button>
          {isPlaying && (
            // 按鈕靠右時放在左側，出現時才不會推動按鈕
            <p aria-hidden className="text-xl tabular-nums lg:order-first">
              {t("jump.time", {
                value: formatNumber(Math.min(Math.max(seconds, 0), LAST_LANDING), locale, 1),
              })}
            </p>
          )}
        </div>
      </div>
      <JumpChart jumpers={JUMPERS} seconds={seconds} />
      {/* 寬螢幕上每一欄對齊圖上的人 */}
      <dl className="mt-4 tabular-nums md:mt-3 md:grid md:grid-cols-10 md:pl-5 md:text-center">
        {JUMPERS.map(({ id, height, time }) => (
          <div
            key={id}
            className="grid grid-cols-[1fr_auto_4.5rem] gap-x-4 border-b py-2 max-[20rem]:grid-cols-2 max-[20rem]:[&>dt]:col-span-full md:block md:border-0 md:py-0"
          >
            <dt className="font-bold">{t(`worlds.${id}`)}</dt>
            <dd className="md:mt-1 md:text-sm">
              {t("jump.height", { value: formatNumber(height, locale, 2) })}
            </dd>{" "}
            <dd className="text-right text-muted-foreground md:text-center md:text-sm">
              {t("jump.time", { value: formatNumber(time, locale, 2) })}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("jump.caption")}
      </p>
    </section>
  );
}
