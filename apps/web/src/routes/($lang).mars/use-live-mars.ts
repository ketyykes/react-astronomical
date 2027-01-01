import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";

import {
  clampPitch,
  getFarPose,
  mixPose,
  PHOTO_POSE,
  PLACE_POSES,
  type Pose,
} from "./live-mars/camera";
import type { MarsRenderer } from "./live-mars/mars-renderer";
import type { MarsDisc } from "./mars-disc.server";
import type { MarsPlace } from "./mars-places";

const RADIANS = Math.PI / 180;
// 剛淡入時先停在照片的角度，看得出是同一顆，再轉到此刻朝向地球的那一面
const INTRO_DELAY = 0.7;
const INTRO_MS = 2800;
const FLIGHT_MS = 2400;
const DETAIL_FADE_MS = 500;
// 整顆火星時往南北最多轉到這裡
const MAX_LATITUDE = 75;

const ease = (value: number) => value * value * (3 - 2 * value);

interface Flight {
  from: Pose;
  progress: number;
  duration: number;
}

const INTRO: Flight = { from: PHOTO_POSE, progress: 0, duration: INTRO_MS };

/** 特效開啟時，在 stageRef 畫立體的火星，中心與大小對齊 discRef 的靜態圖 */
export function useLiveMars(
  stageRef: RefObject<HTMLElement | null>,
  discRef: RefObject<HTMLElement | null>,
  { earth, sun }: MarsDisc,
) {
  const [place, setPlace] = useState<MarsPlace | null>(null);
  // 拖曳過，不是此刻朝向地球的那一面
  const [isTurned, setIsTurned] = useState(false);
  const home = getFarPose(earth);
  const poseRef = useRef<Pose>(PHOTO_POSE);
  const destinationRef = useRef<Pose>(home);
  const flightRef = useRef<Flight>({ ...INTRO });
  const isTurningRef = useRef(false);
  const rendererRef = useRef<MarsRenderer>(null);
  // 下載完的細節與出現的程度
  const detailsRef = useRef(new Set<MarsPlace>());
  const detailRef = useRef<{ place: MarsPlace; amount: number } | null>(null);

  function flyTo(destination: Pose) {
    destinationRef.current = destination;
    flightRef.current = { from: poseRef.current, progress: 0, duration: FLIGHT_MS };
  }

  async function addDetail(id: MarsPlace) {
    const renderer = rendererRef.current;
    if (!renderer || detailsRef.current.has(id)) return;
    const { loadDetail } = await import("./live-mars/mars-renderer");
    const images = await loadDetail(id);
    // 下載途中關掉特效的話，繪製器已經換掉了
    if (rendererRef.current !== renderer || detailsRef.current.has(id)) return;
    renderer.setDetail(id, images);
    detailsRef.current.add(id);
  }

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "size-full animate-in fade-in duration-700",
    async create(canvas, isForced) {
      const { createMarsRenderer } = await import("./live-mars/mars-renderer");
      const renderer = await createMarsRenderer(canvas, isForced);
      rendererRef.current = renderer;
      detailsRef.current.clear();
      detailRef.current = null;
      poseRef.current = PHOTO_POSE;
      destinationRef.current = home;
      flightRef.current = { ...INTRO };
      setPlace(null);
      setIsTurned(false);
      return renderer;
    },
    isBusy: () =>
      flightRef.current.progress < 1 ||
      isTurningRef.current ||
      (detailRef.current !== null && detailRef.current.amount < 1),
    draw(renderer: MarsRenderer, clock, elapsed) {
      const flight = flightRef.current;
      if (clock > INTRO_DELAY) {
        flight.progress = Math.min(1, flight.progress + elapsed / flight.duration);
      }
      isTurningRef.current = false;
      poseRef.current = mixPose(flight.from, destinationRef.current, ease(flight.progress));

      // 離開時細節留到飛遠為止；換地方時先換成新的
      if (place && detailsRef.current.has(place)) {
        if (detailRef.current?.place !== place) detailRef.current = { place, amount: 0 };
        detailRef.current.amount = Math.min(1, detailRef.current.amount + elapsed / DETAIL_FADE_MS);
      }

      const stage = stageRef.current!.getBoundingClientRect();
      const disc = discRef.current!.getBoundingClientRect();
      renderer.draw({
        pose: poseRef.current,
        sun,
        center: {
          x: disc.left + disc.width / 2 - stage.left,
          y: disc.top + disc.height / 2 - stage.top,
        },
        radius: disc.width / 2,
        place: detailRef.current?.place ?? null,
        detail: detailRef.current?.amount ?? 0,
      });
    },
  });

  return {
    isLive,
    isUnavailable,
    place,
    isTurned,
    /** 靠近某個地方；null 是回到整顆火星 */
    visit(id: MarsPlace | null) {
      setPlace(id);
      setIsTurned(false);
      flyTo(id ? PLACE_POSES[id] : home);
      // 下載失敗時用整顆的影像，一樣看得到，只是比較模糊
      if (id) addDetail(id).catch(() => {});
    },
    /** 拖曳或按方向鍵：整顆時轉動火星，靠近時繞著那個地方看 */
    turn(yaw: number, pitch: number) {
      const pose = poseRef.current;
      const next = place
        ? {
            ...pose,
            heading: pose.heading + yaw / RADIANS,
            pitch: clampPitch(pose.pitch + pitch / RADIANS),
          }
        : {
            ...pose,
            longitude: pose.longitude + yaw / RADIANS,
            latitude: Math.min(
              MAX_LATITUDE,
              Math.max(-MAX_LATITUDE, pose.latitude + pitch / RADIANS),
            ),
          };
      destinationRef.current = next;
      flightRef.current = { from: next, progress: 1, duration: FLIGHT_MS };
      isTurningRef.current = true;
      if (!place) setIsTurned(true);
    },
  };
}

export type LiveMars = ReturnType<typeof useLiveMars>;
