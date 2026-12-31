import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import {
  type GeoPoint,
  getIssPosition,
  type IssPosition,
  type IssTrack,
  ORBIT_MS,
} from "@/lib/astronomy/iss-track";
import { getTurn } from "@/lib/webgl/globe-view";

import type { EarthRenderer, GlobeFrame } from "./globe/earth-renderer";
import { getFollowView } from "./globe/orbit-view";
import { getRemainingMs } from "./track-range";

// 播放一圈的時間
const PLAY_MS = 30_000;
// 播放時文字與平面地圖的更新間隔；畫布仍是每格更新
const PLAY_INTERVAL = 100;
// 開場由城市轉到太空站，以及之後轉回太空站的時間
const INTRO_MS = 2600;
const RETURN_MS = 900;
const MAX_LATITUDE = 85;
const DEGREES = 180 / Math.PI;

const ease = (value: number) => value * value * (3 - 2 * value);

export interface GlobeScene {
  center: GeoPoint;
  position: IssPosition;
  frame: GlobeFrame;
}

/** 地球在這一塊裡的半徑（像素） */
export function getGlobeRadius({ width, height }: { width: number; height: number }): number {
  return Math.min(height * 0.46, width * 0.6);
}

/** 地球盡量大，但左側的太空站與光暈不能超出這一塊；寬螢幕上右側可以超出 */
function getFrame(area: DOMRect, stage: DOMRect): GlobeFrame {
  const radius = getGlobeRadius(area);
  return {
    x: area.left - stage.left + Math.max(area.width / 2, radius * 1.12),
    y: area.top - stage.top + area.height / 2,
    radius,
  };
}

/**
 * 特效開啟時，在 stageRef 裡畫立體的地球，位置對齊 areaRef，並可播放接下來一圈。
 * time 是現在（毫秒），回傳的 time 播放時會往前走；onDraw 在每一格畫完後擺放標記
 */
export function useStationGlobe(
  stageRef: RefObject<HTMLElement | null>,
  areaRef: RefObject<HTMLElement | null>,
  {
    track,
    time: now,
    city,
    onDraw,
  }: {
    track: IssTrack;
    time: number;
    city: GeoPoint;
    onDraw: (scene: GlobeScene) => void;
  },
) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [offset, setOffset] = useState(0);
  const [isTurned, setIsTurned] = useState(false);
  const offsetRef = useRef(0);
  // 訪客拖曳出來的角度，加在跟著太空站的視角上
  const turnRef = useRef<GeoPoint>({ latitude: 0, longitude: 0 });
  const centerRef = useRef<GeoPoint>(city);
  const flightRef = useRef({ from: city, progress: 0, duration: INTRO_MS });
  const isTurningRef = useRef(false);

  function getDestination(position: GeoPoint): GeoPoint {
    const { latitude, longitude } = getFollowView(position);
    return {
      latitude: Math.max(
        -MAX_LATITUDE,
        Math.min(MAX_LATITUDE, latitude + turnRef.current.latitude),
      ),
      longitude: longitude + turnRef.current.longitude,
    };
  }

  function flyBack() {
    flightRef.current = { from: centerRef.current, progress: 0, duration: RETURN_MS };
  }

  function stop() {
    offsetRef.current = 0;
    setOffset(0);
    setIsPlaying(false);
    flyBack();
  }

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "size-full animate-in fade-in duration-700",
    async create(canvas, isForced) {
      const { createEarthRenderer } = await import("./globe/earth-renderer");
      offsetRef.current = 0;
      turnRef.current = { latitude: 0, longitude: 0 };
      flightRef.current = { from: city, progress: 0, duration: INTRO_MS };
      return createEarthRenderer(canvas, isForced);
    },
    isBusy: () => isPlaying || flightRef.current.progress < 1 || isTurningRef.current,
    draw(renderer: EarthRenderer, _clock, elapsed) {
      if (isPlaying) {
        const next = offsetRef.current + (elapsed * ORBIT_MS) / PLAY_MS;
        if (next >= Math.min(ORBIT_MS, getRemainingMs(track, now))) {
          stop();
        } else {
          offsetRef.current = next;
          if (next - offset > (PLAY_INTERVAL * ORBIT_MS) / PLAY_MS) setOffset(next);
        }
      }
      isTurningRef.current = false;

      // 剛停止、還沒重新渲染時，上面可能又往前加了一格
      const time = now + (isPlaying ? offsetRef.current : 0);
      const position = getIssPosition(track, time);
      const flight = flightRef.current;
      flight.progress = Math.min(1, flight.progress + elapsed / flight.duration);
      const center = getTurn(flight.from, getDestination(position), ease(flight.progress));
      centerRef.current = center;

      const frame = getFrame(
        areaRef.current!.getBoundingClientRect(),
        stageRef.current!.getBoundingClientRect(),
      );
      renderer.draw({ center, time, track, frame });
      onDraw({ center, position, frame });
    },
  });

  // 地球消失時回到現在，再出現時由頭開始
  const [wasLive, setWasLive] = useState(isLive);
  if (wasLive !== isLive) {
    setWasLive(isLive);
    setIsPlaying(false);
    setOffset(0);
    setIsTurned(false);
  }

  return {
    isLive,
    isUnavailable,
    isPlaying,
    isTurned,
    time: now + offset,
    togglePlay() {
      if (isPlaying) {
        stop();
        return;
      }
      offsetRef.current = 0;
      setIsPlaying(true);
    },
    /** 單位是弧度，往東與往北為正 */
    turn(yaw: number, pitch: number) {
      const { latitude, longitude } = turnRef.current;
      // 轉到極區就不再累加，往回轉時才會立刻有反應
      const followed = getFollowView(getIssPosition(track, now + offsetRef.current)).latitude;
      turnRef.current = {
        latitude:
          Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, followed + latitude + pitch * DEGREES)) -
          followed,
        longitude: longitude + yaw * DEGREES,
      };
      isTurningRef.current = true;
      setIsTurned(true);
    },
    returnToStation() {
      flyBack();
      turnRef.current = { latitude: 0, longitude: 0 };
      setIsTurned(false);
    },
  };
}

export type StationGlobe = ReturnType<typeof useStationGlobe>;
