// 滑桿的數值：負值在這一側，0 是喉部，正值在另一側
export const SLIDER_LIMIT = 100;
// 滑桿兩端到喉部的距離，單位為喉部半徑
const MAX_DISTANCE = 8;
const MAX_PITCH = (85 * Math.PI) / 180;
const SLIDER_SCALE = Math.asinh(MAX_DISTANCE) / SLIDER_LIMIT;

export interface WormholeView {
  slider: number;
  // 弧度；0 為由這一側走向另一側的方向，往右為正
  yaw: number;
  // 弧度，往上為正
  pitch: number;
}

// 約為 3.6 倍喉部半徑，與 public/wormhole.webp 相同
export const START_VIEW: WormholeView = { slider: -72, yaw: 0, pitch: 0 };

/** 一段自動移動：travel 穿越到另一端並回頭看，turn 只轉身面向蟲洞 */
export interface Motion {
  kind: "travel" | "turn";
  from: WormholeView;
  // 0 到 1
  progress: number;
  // 途中被拖曳過，方向改由使用者決定
  isSteered: boolean;
}

const MOTION_DURATION = { travel: 8000, turn: 900 };

/** 目前的視角，以及進行中或暫停中的自動移動 */
export interface Playback {
  view: WormholeView;
  motion: Motion | null;
}

/** 滑桿數值換算成蟲洞座標（正值為這一側）；雙曲正弦讓洞口大小隨滑桿平均變化，喉部附近也夠細緻 */
export function getPosition(slider: number): number {
  return Math.sinh(-slider * SLIDER_SCALE);
}

/** 某個距離在滑桿上的數值 */
export function getSliderValue(distance: number): number {
  return Math.asinh(distance) / SLIDER_SCALE;
}

export function isOtherSide(slider: number): boolean {
  return slider > 0;
}

function mix(from: number, to: number, ratio: number): number {
  return from + (to - from) * ratio;
}

// 緩入緩出，範圍外固定為 0 或 1
function ease(ratio: number): number {
  const t = Math.min(1, Math.max(0, ratio));
  return t * t * (3 - 2 * t);
}

/** 面向蟲洞的方向，取離目前最近的一圈 */
function getFacingYaw({ slider, yaw }: WormholeView): number {
  const facing = isOtherSide(slider) ? Math.PI : 0;
  return facing + 2 * Math.PI * Math.round((yaw - facing) / (2 * Math.PI));
}

export function getMotionView({ kind, from, progress }: Motion): WormholeView {
  const facing = getFacingYaw(from);
  if (kind === "turn") {
    const ratio = ease(progress);
    return {
      slider: from.slider,
      yaw: mix(from.yaw, facing, ratio),
      pitch: mix(from.pitch, 0, ratio),
    };
  }

  // 先面向蟲洞，穿過之後邊後退邊轉身，看見原本那一側縮在洞口裡
  const aim = ease(progress / 0.15);
  const end = isOtherSide(from.slider) ? START_VIEW.slider : -START_VIEW.slider;
  return {
    slider: mix(from.slider, end, ease(progress / 0.85)),
    yaw: mix(from.yaw, facing, aim) + Math.PI * ease((progress - 0.62) / 0.38),
    pitch: mix(from.pitch, 0, aim),
  };
}

/** 把自動移動往前推進 elapsed 毫秒，到終點後結束 */
export function advance(playback: Playback, elapsed: number): Playback {
  const { view, motion } = playback;
  if (!motion) {
    return playback;
  }
  const progress = Math.min(1, motion.progress + elapsed / MOTION_DURATION[motion.kind]);
  const next = { ...motion, progress };
  const target = getMotionView(next);
  return {
    view: motion.isSteered ? { ...view, slider: target.slider } : target,
    motion: progress === 1 ? null : next,
  };
}

/** 轉動視角（弧度）；拖曳時畫面跟著指標走，像是抓住星空。穿越途中可以自己環顧，轉身途中則改由使用者接手 */
export function turnView({ view, motion }: Playback, yaw: number, pitch: number): Playback {
  return {
    view: {
      ...view,
      yaw: view.yaw + yaw,
      pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, view.pitch + pitch)),
    },
    motion: motion?.kind === "travel" ? { ...motion, isSteered: true } : null,
  };
}
