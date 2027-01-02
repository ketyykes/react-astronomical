import { useState } from "react";

import {
  blendCameras,
  getNearCamera,
  getWideCamera,
  HILL_HEIGHT,
  type Site,
  type StandCamera,
  type StandView,
  turnCamera,
} from "./stand-scene";

const ZOOM_DURATION = 3600;

interface CameraState {
  siteId: string;
  // 拉近看地球，或看四周
  isNear: boolean;
  // 鏡頭正在變；from 是出發時的樣子
  zoom: { from: StandCamera; elapsed: number } | null;
  // 訪客自己轉頭的弧度
  turn: [yaw: number, pitch: number];
}

/** 鏡頭：拉近看地球與看四周之間切換，再加上訪客自己轉的角度。換地點時重新由地球退後 */
export function useStandCamera(site: Site & { id: string }, view: StandView) {
  const canSeeEarth = view.earth.altitude > HILL_HEIGHT;
  const getOpening = (): CameraState => ({
    siteId: site.id,
    isNear: false,
    zoom: canSeeEarth ? { from: getNearCamera(view), elapsed: 0 } : null,
    turn: [0, 0],
  });
  const [state, setState] = useState(getOpening);
  const current = state.siteId === site.id ? state : getOpening();
  if (current !== state) setState(current);

  function getCamera({ isNear, zoom, turn }: CameraState): StandCamera {
    const goal = turnCamera(isNear ? getNearCamera(view) : getWideCamera(site), ...turn);
    if (!zoom) return goal;
    const ratio = Math.min(1, zoom.elapsed / ZOOM_DURATION);
    return blendCameras(zoom.from, goal, ratio * ratio * (3 - 2 * ratio));
  }

  // 南極附近的地點，地球會落下；正在看地球時就回到看四周
  if (current.isNear && !canSeeEarth) setState(getLooking(current, false));

  function getLooking(now: CameraState, isNear: boolean): CameraState {
    return { ...now, isNear, zoom: { from: getCamera(now), elapsed: 0 }, turn: [0, 0] };
  }

  return {
    canSeeEarth,
    camera: getCamera(current),
    isNear: current.isNear,
    isZooming: current.zoom !== null,
    advance(passed: number) {
      setState((now) => {
        if (!now.zoom) return now;
        const elapsed = now.zoom.elapsed + passed;
        return { ...now, zoom: elapsed < ZOOM_DURATION ? { ...now.zoom, elapsed } : null };
      });
    },
    lookAt(isNear: boolean) {
      setState((now) => getLooking(now, isNear));
    },
    turnBy(yaw: number, pitch: number) {
      setState((now) => {
        // 轉頭到頂之後再往回拖，要馬上有反應
        const goal = now.isNear ? getNearCamera(view) : getWideCamera(site);
        const turned = turnCamera(goal, now.turn[0] + yaw, now.turn[1] + pitch);
        const before = turnCamera(goal, ...now.turn);
        const isStuck = turned.altitude === before.altitude;
        return {
          ...now,
          turn: [now.turn[0] + yaw, isStuck ? now.turn[1] : now.turn[1] + pitch],
        };
      });
    },
  };
}
