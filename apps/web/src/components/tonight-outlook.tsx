import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import type { HiddenPlanetNight } from "@/lib/astronomy/planets.server";
import type {
  PlanetState,
  PlanetTonight,
  TonightOutlook as Outlook,
} from "@/lib/astronomy/tonight-outlook.server";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";
import { getNakedEyePlanets } from "@/lib/naked-eye-planets";
import { getNightWindow } from "@/lib/night-window";

type OutlookText = TFunction<["tonight", "sky", "common"]>;

/**
 * 開頭的結論與依據：今晚或現在看不看得到、哪段時間雲最少、有哪些行星。
 * 不是談行星的頁面不傳 planets。來源與授權標示在連結的觀星預報頁
 */
export function TonightOutlook({
  outlook,
  planets,
  city: { timeZone },
}: {
  outlook: Outlook;
  planets?: (PlanetTonight | HiddenPlanetNight)[];
  city: City;
}) {
  const { t } = useTranslation(["tonight", "sky", "common"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { stage, verdict, cloud, sunrise, updatedAt } = outlook;

  const cloudText = getCloudText(t, outlook, locale, timeZone);
  const planetsText = planets && getPlanetsText(t, outlook, planets, locale, timeZone);
  const hasForecast = verdict !== null || cloudText !== null;
  const hasLink = hasForecast || stage === "after";

  let headline = verdict && stage !== "after" ? t(`verdict.${stage}.${verdict}`) : null;
  let paragraphs = [[cloudText, planetsText]];
  if (stage === "during") {
    const current = cloud === null ? null : t("current", { cloud });
    // 有行星時分成現在與接下來兩段
    paragraphs = planetsText ? [[current, planetsText], [cloudText]] : [[current, cloudText]];
  } else if (stage === "after") {
    headline = t("verdict.after");
    paragraphs = [[sunrise && t("sunrise", { time: formatTime(sunrise, locale, timeZone) })]];
  }
  if (stage !== "after" && !hasForecast) {
    paragraphs[0].push(t("noForecast"));
  }

  const texts = paragraphs
    .map((sentences) => sentences.filter(Boolean).join(locale === "en" ? " " : ""))
    .filter(Boolean);
  return (
    <div data-testid="outlook" className="max-w-prose space-y-3">
      {headline && <p className="text-2xl font-bold text-balance">{headline}</p>}
      {texts.map((text, index) => (
        <p key={text} className="text-lg leading-relaxed text-pretty tabular-nums">
          {text}
          {hasLink && index === texts.length - 1 && (
            <>
              {locale === "en" && " "}
              <Link
                to={getCityPath("/stargazing")}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              >
                {t("details")}
              </Link>
            </>
          )}
        </p>
      ))}
      {hasForecast && stage !== "after" && updatedAt && (
        <p className="text-sm text-muted-foreground tabular-nums">
          {t("updated", {
            date: formatDate(updatedAt, locale, timeZone),
            time: formatTime(updatedAt, locale, timeZone),
          })}
        </p>
      )}
    </div>
  );
}

/** 雲最少的時段，或是一直多雲；沒有預報或時段已過時為 null */
function getCloudText(
  t: OutlookText,
  { now, stage, window, minCloud, cloudyFrom, hasBriefBreak }: Outlook,
  locale: Locale,
  timeZone: string,
): string | null {
  if (window) {
    // 夜裡說的是接下來，現在的雲可能更少
    const isNext = stage === "during" && window.start > now;
    return t(isNext ? "nextWindow" : "window", {
      window: getWindowText(t, window, now, locale, timeZone),
      cloud: Math.round(window.cloud),
    });
  }
  if (minCloud === null) {
    return null;
  }

  let when: "before" | "during" | "later" = "before";
  if (stage === "during") {
    when = cloudyFrom ? "later" : "during";
  }
  const values = {
    cloud: Math.floor(minCloud),
    time: cloudyFrom && formatTime(cloudyFrom, locale, timeZone),
  };
  const sentences = [t(`${minCloud === 100 ? "overcast" : "cloudy"}.${when}`, values)];
  if (hasBriefBreak) {
    sentences.push(t("sky:briefBreak"));
  }
  return sentences.join(locale === "en" ? " " : "");
}

function getWindowText(
  t: OutlookText,
  window: { start: Date; end: Date },
  now: Date,
  locale: Locale,
  timeZone: string,
): string {
  // 以造訪當天為準，凌晨造訪時才不會把當天說成隔天
  const today = getLocalDate(now, timeZone);
  const { kind, values } = getNightWindow(window, today, locale, timeZone);
  if (window.start > now) {
    return t(`sky:nightWindows.${kind}`, values);
  }
  const isSameDay = getLocalDate(window.end, timeZone) === today;
  return t(isSameDay ? "until.sameDay" : "until.overnight", values);
}

function getPlanetsText(
  t: OutlookText,
  { stage, verdict, window }: Outlook,
  planets: (PlanetTonight | HiddenPlanetNight)[],
  locale: Locale,
  timeZone: string,
): string {
  const nakedEye = getNakedEyePlanets(planets);
  const getName = ({ id }: PlanetTonight) => t(`sky:planets.${id as NakedEyePlanet}`);
  const formatList = (names: string[]) => new Intl.ListFormat(locale).format(names);

  if (stage !== "during") {
    const names = formatList(
      (window ? nakedEye.filter((p) => p.isUpInWindow) : nakedEye).map(getName),
    );
    if (window) {
      if (!names) return t("planets.inWindow.none");
      return t(`planets.inWindow.${verdict === "clear" ? "clear" : "other"}`, { planets: names });
    }
    if (!names) return t("planets.none");
    return t(verdict === "cloudy" ? "planets.cloudy" : "planets.tonight", { planets: names });
  }

  const getInState = (...states: PlanetState[]) =>
    nakedEye.filter(({ current }) => current && states.includes(current.state));
  const getClause = (state: "low" | "set") => {
    // 時段的結尾取整到分，剛過結尾時高度可能還沒低到門檻
    const planets = state === "low" ? getInState("low", "bright") : getInState(state);
    const names = planets.map(getName);
    return names.length > 0
      ? [t(`planets.now.${state}`, { count: names.length, planets: formatList(names) })]
      : [];
  };

  const up = getInState("up").map((planet) => {
    const { altitude, azimuth } = planet.current!;
    return t(altitude >= OVERHEAD_ALTITUDE ? "planets.now.overhead" : "planets.now.direction", {
      planet: getName(planet),
      direction: t(`common:directions.${getDirectionKey(azimuth)}`),
    });
  });
  const later = getInState("later")
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map((planet) =>
      t("planets.now.laterPlanet", {
        planet: getName(planet),
        time: formatTime(planet.start, locale, timeZone),
      }),
    );
  // 每一項都帶時刻，中文用「和」連接會不好讀
  const laterText = locale === "en" ? formatList(later) : later.join("、");
  const values = { count: up.length, planets: formatList(up) };
  let first = t("planets.now.none");
  if (up.length > 0) {
    first = verdict === "clear" ? t("planets.now.visible", values) : t("planets.now.up", values);
  }
  const rest = [
    ...getClause("low"),
    ...getClause("set"),
    ...(later.length > 0 ? [t("planets.now.later", { planets: laterText })] : []),
  ];

  if (locale === "en") {
    return `${[first, ...rest].join(". ")}.`;
  }
  return `${rest.length > 0 ? `${first}；${rest.join("，")}` : first}。`;
}
