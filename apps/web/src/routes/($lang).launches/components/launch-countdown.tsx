import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

const UNITS = ["days", "hours", "minutes", "seconds"] as const;

function splitDuration(totalSeconds: number) {
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor(totalSeconds / 3600) % 24,
    minutes: Math.floor(totalSeconds / 60) % 60,
    seconds: totalSeconds % 60,
  };
}

/**
 * 距離下一次發射的倒數，以載入時刻加上經過時間推算。
 * 每秒變動的數字不給螢幕報讀器，改讀載入時的固定句子。
 */
export function LaunchCountdown({ target, now }: { target: Date; now: Date }) {
  const { t } = useTranslation("launches");
  const titleId = useId();
  // 首次渲染與伺服器一致
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    // 只取裝置時鐘的差值，時鐘不準也不影響；分頁隱藏或裝置睡眠的時間也會算進去
    const start = Date.now();
    const update = () => setElapsedMs(Date.now() - start);
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [now]);

  const loadedMs = target.getTime() - now.getTime();
  const remainingSeconds = Math.ceil((loadedMs - elapsedMs) / 1000);

  const spokenValues = splitDuration(Math.floor(loadedMs / 1000));
  const duration = (["days", "hours", "minutes"] as const)
    .filter((unit) => spokenValues[unit] > 0)
    .map((unit) => t(`countdown.spoken.${unit}`, { count: spokenValues[unit] }))
    .join(" ");

  return (
    <section aria-labelledby={titleId} className="border-t pt-8">
      <h2 id={titleId} className="text-2xl font-bold">
        {t("countdown.title")}
      </h2>
      {remainingSeconds > 0 ? (
        <>
          <p className="sr-only">
            {duration
              ? t("countdown.spoken.sentence", { duration })
              : t("countdown.spoken.underMinute")}
          </p>
          <div aria-hidden="true" className="mt-4 grid max-w-3xl grid-cols-4 gap-x-2">
            {UNITS.map((unit) => {
              const value = splitDuration(remainingSeconds)[unit];
              return (
                <p key={unit}>
                  <span
                    data-testid={`countdown-${unit}`}
                    className="block text-[clamp(2.5rem,11vw,6rem)] leading-none tabular-nums"
                  >
                    {unit === "days" ? value : String(value).padStart(2, "0")}
                  </span>
                  <span className="mt-2 block text-muted-foreground">
                    {t(`countdown.units.${unit}`)}
                  </span>
                </p>
              );
            })}
          </div>
        </>
      ) : (
        <p className="mt-4 max-w-prose text-lg leading-relaxed text-pretty">
          {t("countdown.arrived")}
        </p>
      )}
    </section>
  );
}
