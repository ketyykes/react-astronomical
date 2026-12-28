import { LunarMaria } from "@/components/lunar-maria";
import type { MoonQuarterEvent, MoonState } from "@/lib/astronomy/moon.server";
import { formatDate, getDaysBetween, getLocalDate } from "@/lib/format-time";
import { getMoonLitShape } from "@/lib/moon-shape";

import { getCountdown, SiteLink, type WidgetContext } from "./widget-document";

/** 目前的月相，以及下一次新月與滿月 */
export function MoonWidget({
  now,
  moon,
  quarters,
  context,
}: {
  now: Date;
  moon: MoonState;
  quarters: MoonQuarterEvent[];
  context: WidgetContext;
}) {
  const { t, locale, city } = context;
  const today = getLocalDate(now, city.timeZone);

  function getWhen(time: Date) {
    const days = getDaysBetween(today, getLocalDate(time, city.timeZone));
    if (days === 0) {
      return "today";
    }
    return days === 1 ? "tomorrow" : days;
  }

  return (
    <SiteLink path="/moon" context={context} className="moon">
      <div className="now">
        <MoonFace phaseAngle={moon.phaseAngle} flipped={city.latitude < 0} />
        <div>
          <p className="name">{t(`sky:moonPhases.${moon.phase}`)}</p>{" "}
          <p>{t("widgets:embed.lit", { percent: Math.round(moon.illumination * 100) })}</p>
        </div>
      </div>{" "}
      <ul className="next">
        {quarters
          .filter(({ name }) => name === "new" || name === "full")
          .map(({ name, time }) => (
            <li key={name}>
              <p className="muted">{t(`sky:moonPhases.${name}`)}</p>{" "}
              <p>{formatDate(time, locale, city.timeZone, "short")}</p>{" "}
              <p>{getCountdown(context, getWhen(time))}</p>{" "}
            </li>
          ))}
      </ul>
    </SiteLink>
  );
}

/** 畫法與 MoonDisc 相同，但不依賴 Tailwind；純裝飾，月相另以文字說明 */
function MoonFace({ phaseAngle, flipped }: { phaseAngle: number; flipped: boolean }) {
  return (
    <svg viewBox="-1.02 -1.02 2.04 2.04" aria-hidden>
      <g transform={flipped ? "rotate(180)" : undefined}>
        <circle r="1" fill="var(--unlit)" />
        <path {...getMoonLitShape(phaseAngle)} fill="var(--lit)" />
        <g fill="var(--maria)" opacity="0.23">
          <LunarMaria className="maria" />
        </g>
      </g>
      <circle r="1" vectorEffect="non-scaling-stroke" fill="none" stroke="var(--rim)" />
    </svg>
  );
}
