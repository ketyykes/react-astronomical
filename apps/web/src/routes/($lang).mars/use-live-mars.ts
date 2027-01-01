import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";

import {
  getFarPose,
  mixPose,
  PHOTO_POSE,
  PLACE_POSES,
  type Pose,
  turnPose,
} from "./live-mars/camera";
import type { MarsRenderer } from "./live-mars/mars-renderer";
import type { MarsDisc } from "./mars-disc.server";
import type { MarsPlace } from "./mars-places";

// 剛淡入時先停在照片的角度，看得出是同一顆，再轉到此刻朝向地球的那一面
const INTRO_DELAY = 0.7;
const INTRO_MS = 2800;
const FLIGHT_MS = 2400;
const DETAIL_FADE_MS = 500;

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
    // 下載途中重新開啟特效的話，繪製器已經換掉了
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

      // 離開時細節留到飛遠為止；換地方時飛到一半、離地面最遠才換
      const canSwap = !detailRef.current || flight.progress >= 0.5;
      if (place && detailsRef.current.has(place) && canSwap) {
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

  // 特效關閉後回到靜態的畫面，不留下選取的地方
  const [wasLive, setWasLive] = useState(isLive);
  if (wasLive !== isLive) {
    setWasLive(isLive);
    if (!isLive) {
      setPlace(null);
      setIsTurned(false);
    }
  }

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
      // 起點與終點一起轉，飛行途中轉動也會繼續飛到
      const isNear = place !== null;
      const flight = flightRef.current;
      flight.from = turnPose(flight.from, isNear, yaw, pitch);
      destinationRef.current = turnPose(destinationRef.current, isNear, yaw, pitch);
      isTurningRef.current = true;
      if (!place) setIsTurned(true);
    },
  };
}

export type LiveMars = ReturnType<typeof useLiveMars>;
