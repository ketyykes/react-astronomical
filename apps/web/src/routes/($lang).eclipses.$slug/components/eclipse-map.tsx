import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { RangeSlider } from "@/components/range-slider";
import { SourceLink } from "@/components/source-link";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLocale } from "@/hooks/use-locale";
import type { SolarEclipseKind } from "@/lib/astronomy/eclipse-catalog-builder";
import type { GeoPoint } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatDuration, getPercent } from "@/lib/eclipse-format";
import type { EclipseMapView } from "@/lib/eclipse-map/eclipse-map.server";
import { createGlobeProjection } from "@/lib/eclipse-map/globe-projection";
import { formatTime, toWholeMinute } from "@/lib/format-time";

import type { EclipseView } from "../eclipse-details.server";
import { getPlaceName } from "../eclipse-text";
import { useLiveMap } from "../use-live-map";
import { EclipseGlobe, getMapArea, GlobeLegend } from "./eclipse-globe";
import { MAP_ID } from "./eclipse-highlights";
import { PlaceView } from "./place-view";

const PLAY_DURATION = 12_000;
const MINUTE = 60_000;

/** 哪裡看得到：路徑地圖、月影的移動與任意地點的查詢 */
export function EclipseMap({
  map,
  kind,
  city,
  cityView,
}: {
  map: EclipseMapView;
  kind: SolarEclipseKind;
  city: City;
  cityView: EclipseView | null;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const titleId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // 食甚前後的分鐘數；null 表示還沒操作過，停在所選城市遮得最多的時刻，按播放時從頭開始
  const [position, setPosition] = useState<number | null>(null);
  const [isStarted, setIsStarted] = useState(false);
  // null 表示所選城市
  const [picked, setPicked] = useState<GeoPoint | null>(null);
  const [focus, setFocus] = useState<GeoPoint | null>(null);

  const { begin, end, path, regions } = map;
  // 所選城市看不到時停在全球食甚
  const cityMinute = cityView
    ? (cityView.best.getTime() - Date.parse(map.elements.peak)) / MINUTE
    : 0;
  const startMinute = Math.min(Math.max(cityMinute, begin), end);
  const minute = position ?? startMinute;
  const isPlaying = isStarted && minute < end;
  const place = picked ?? city;
  const cityName = t(`cities:${city.id}`);
  const { isLive, isUnavailable } = useLiveMap(stageRef, {
    map,
    minute,
    area: getMapArea(map.center, focus),
    isPlaying,
  });

  // hydrate 之前滑桿可能已經被移動，讓畫面跟上
  useEffect(() => {
    const value = sliderRef.current?.valueAsNumber;
    // 滑桿每格 1 分鐘，會自己對齊
    if (value !== undefined && Math.abs(value - startMinute) >= 1) {
      setPosition(value);
    }
    // 只在載入時檢查一次
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useAnimationFrame(isPlaying, (elapsed) => {
    setPosition((value) =>
      Math.min(end, (value ?? begin) + ((end - begin) * elapsed) / PLAY_DURATION),
    );
  });

  function moveTo(value: number) {
    setIsStarted(false);
    setPosition(Math.round(value));
  }

  function togglePlay() {
    if (isPlaying) {
      moveTo(minute);
      return;
    }
    if (position === null || position === end) {
      setPosition(begin);
    }
    setIsStarted(true);
  }

  function changePlace(next: GeoPoint | null) {
    setPicked(next);
    // 放大時地圖跟著標記移動
    if (focus) {
      setFocus(next ?? city);
    }
  }

  function getSummary(): string {
    if (!path) {
      return t("detail.map.summary.partial", {
        place: getPlaceName(t, map.center),
        percent: getPercent(map.maxObscuration),
      });
    }
    const sentences = [t(`detail.map.summary.${kind}`, { regions })];
    if (path.longest) {
      sentences.push(
        t("detail.map.summary.longest", {
          name: map.longestPlace,
          place: getPlaceName(t, path.longest),
          duration: formatDuration(t, "solar", path.longest.durationSeconds),
        }),
      );
    }
    // 英文句子之間需要空格，中文不用
    return sentences.join(locale === "en" ? " " : "");
  }

  // 四捨五入到整分，和各階段時刻一致
  const time = toWholeMinute(Date.parse(map.elements.peak) + minute * MINUTE);
  const universalTime = formatTime(time, locale, "UTC");
  const cityTime = formatTime(time, locale, city.timeZone);
  const kindName = t(`solar.${kind}`);

  return (
    <DeepSpace placement="middle" isLive={isLive}>
      <section id={MAP_ID} aria-labelledby={titleId} className="scroll-mt-6 space-y-6">
        <div className="grid grid-cols-1 gap-x-12 gap-y-3 lg:grid-cols-[5fr_7fr]">
          <h2 id={titleId} className="text-2xl font-bold">
            {t("detail.map.title", { kind: kindName })}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{getSummary()}</p>
        </div>
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[7fr_5fr]">
          <div className="min-w-0 space-y-4">
            <EclipseGlobe
              stageRef={stageRef}
              map={map}
              city={city}
              minute={minute}
              place={place}
              focus={focus}
              label={t(path ? "detail.map.label" : "detail.map.labelPartial", { kind: kindName })}
              markerLabel={t("detail.map.marker", { place: getPlaceName(t, place) })}
              onPlaceChange={changePlace}
            />
            <GlobeLegend bandName={kind === "partial" ? null : t(`detail.map.band.${kind}`)} />
            <div data-md-skip className="flex flex-wrap gap-3 print:hidden noscript:hidden">
              <Button
                variant="outline"
                onClick={() => setFocus(focus ? null : place)}
                className="h-11 min-w-20 rounded-sm text-base"
              >
                {t(focus ? "detail.map.zoomOut" : "detail.map.zoomIn")}
              </Button>
              <Button
                variant="outline"
                onClick={() => changePlace(null)}
                disabled={picked === null}
                className="h-11 rounded-sm text-base"
              >
                {t("detail.map.backToCity", { city: cityName })}
              </Button>
            </div>
          </div>
          <div className="min-w-0 space-y-8">
            <PlaceView
              elements={map.elements}
              place={place}
              isCity={picked === null}
              city={city}
              cityView={cityView}
            />
            <div data-md-skip className="border-t pt-6">
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
                <dl className="flex flex-wrap gap-x-8 tabular-nums">
                  <div>
                    <dt className="text-sm text-muted-foreground">
                      {t("detail.map.universalTime")}
                    </dt>
                    <dd className="text-4xl leading-tight font-bold">{universalTime}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">
                      {t("detail.phases.cityTime", { city: cityName })}
                    </dt>
                    <dd className="text-4xl leading-tight">{cityTime}</dd>
                  </div>
                </dl>
                <Button
                  variant="outline"
                  onClick={togglePlay}
                  className="h-11 min-w-36 gap-2 rounded-sm text-base print:hidden noscript:hidden"
                >
                  {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
                  {t(isPlaying ? "detail.map.pause" : "detail.map.play")}
                </Button>
              </div>
              <div className="mt-2 print:hidden noscript:hidden">
                <RangeSlider
                  ref={sliderRef}
                  min={begin}
                  max={end}
                  step={isPlaying ? "any" : 1}
                  value={minute}
                  onChange={(event) => moveTo(event.currentTarget.valueAsNumber)}
                  autoComplete="off"
                  aria-label={t("detail.map.slider")}
                  aria-valuetext={t("detail.map.time", {
                    universalTime,
                    city: cityName,
                    cityTime,
                  })}
                />
              </div>
            </div>
            <p
              data-md-skip
              className="text-sm leading-relaxed text-pretty text-muted-foreground print:hidden noscript:hidden"
            >
              {t("detail.map.hint")}
            </p>
            <p
              data-md-skip
              className={cn(
                "text-sm leading-relaxed text-pretty text-muted-foreground print:hidden",
                !isUnavailable && "not-effects:hidden",
                // 先留好位置，地球出現時版面不動
                !isLive && "invisible",
              )}
            >
              <Trans
                t={t}
                i18nKey={path ? "detail.map.live" : "detail.map.livePartial"}
                components={{
                  textures: <SourceLink href="https://www.solarsystemscope.com/textures/" />,
                  license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
                }}
              />
            </p>
            {!createGlobeProjection(map.center).project(city).isFront && (
              <p className="text-sm text-muted-foreground">
                {t("detail.map.farSide", { city: cityName })}
              </p>
            )}
            <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
              <Trans
                t={t}
                i18nKey={path ? "detail.map.note" : "detail.map.notePartial"}
                components={{ nasa: <SourceLink href={map.nasaUrl} /> }}
              />
            </p>
          </div>
        </div>
      </section>
    </DeepSpace>
  );
}
