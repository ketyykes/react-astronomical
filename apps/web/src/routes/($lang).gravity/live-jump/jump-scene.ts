import type { Ground } from "@/lib/live-surface/terrain";
import { type Look, SUN_RADIUS, type Vector } from "@/lib/live-surface/view";
import { getJump, getJumpHeight, type WorldId } from "@/lib/physics/gravity";

const DEGREE = Math.PI / 180;

/** 鏡頭離人多遠、離地多高（公尺）；離得遠、視角窄，天上的天體才顯得大 */
export const EYE: Vector = [0, -16, 1.25];
const LOOK_ALTITUDE = 6;
export const LOOK: Look = { azimuth: 0, altitude: LOOK_ALTITUDE };
const FIELD = 31;
/** 兩個人站的位置（公尺）：選取的星球在右，地球的重力在左 */
export const WORLD_X = 0.85;
export const EARTH_X = -0.85;
/** 尺最高標到幾公尺 */
export const HIGHEST_MARK = 5;
/** 石頭與陰影到這個距離為止（公尺） */
export const REACH = 24;

/** 焦距（CSS 像素） */
export const getFocal = (height: number): number => height / 2 / Math.tan((FIELD / 2) * DEGREE);

/** 景色裡的一點在畫面上的位置（CSS 像素，由左上角起算） */
export function projectSpot([x, y, z]: Vector, width: number, height: number) {
  const [cos, sin] = [Math.cos(LOOK_ALTITUDE * DEGREE), Math.sin(LOOK_ALTITUDE * DEGREE)];
  const [ahead, up] = [y - EYE[1], z - EYE[2]];
  const depth = ahead * cos + up * sin;
  const focal = getFocal(height);
  return {
    x: width / 2 + ((x - EYE[0]) / depth) * focal,
    y: height / 2 - ((up * cos - ahead * sin) / depth) * focal,
  };
}

export interface JumpMotion {
  // 腳離地的高度（公尺）
  height: number;
  // 蹲下的程度與手舉高的程度，0 到 1
  crouch: number;
  reach: number;
}

/** 起跳前花多久蹲下再蹬地（秒） */
export const WIND_UP = 0.6;
/** 落地後花多久站直（秒） */
export const RECOVERY = 0.6;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
  const ratio = clamp(value);
  return ratio * ratio * (3 - 2 * ratio);
};

/** 起跳後第 seconds 秒的動作，起跳前為負值；離地的高度依重力計算，姿勢是示意 */
export function getMotion(ratio: number, seconds: number): JumpMotion {
  const { time } = getJump(ratio);
  const height = seconds > 0 && seconds < time ? getJumpHeight(ratio, seconds) : 0;
  if (seconds <= 0) {
    const start = seconds + WIND_UP;
    // 慢慢蹲下，再很快蹬直
    const crouch = Math.min(ease(start / 0.35), ease(-seconds / 0.16));
    return { height, crouch, reach: 0 };
  }
  if (seconds < time) {
    // 在空中很短時，手來不及舉高
    const reach = Math.min(ease(seconds / 0.3), ease((time - seconds) / 0.3));
    return { height, crouch: 0.1 * ease(seconds / 0.2), reach };
  }
  const after = seconds - time;
  const landing = Math.min(1, 0.1 + after / 0.1) * (1 - ease((after - 0.1) / 0.45));
  return { height, crouch: after >= RECOVERY ? 0 : 0.7 * landing, reach: 0 };
}

/** 有天空的顏色時，恆星被蓋住；濃度是 0 到 1 */
interface Sky {
  zenith: Vector;
  horizon: Vector;
  // 太陽四周的光
  glow: Vector;
  density: number;
}

export interface Scene {
  // 雲海只有顏色；其他是地面的形狀、著色方式與最暗、最亮的顏色
  cloud?: Vector;
  ground?: Ground & { kind: "rock" | "ice"; dark: Vector; light: Vector };
  // radius 是從那裡看到的半徑（度）；有厚厚的雲時看不到太陽
  sun: Look & { radius: number; isHidden?: boolean };
  sunlight: Vector;
  ambient: Vector;
  exposure: number;
  sky?: Sky;
  // 每公尺的霧
  haze: number;
  body?: Look & { id: "earth" | "charon"; radius: number };
  hasRings?: boolean;
}

// 離太陽的平均距離（天文單位）；太陽看起來的大小由此推算
const getSun = (distance: number, azimuth: number, altitude: number) => ({
  azimuth,
  altitude,
  radius: SUN_RADIUS / distance,
});
/** 天體與腳下星球的半徑，以及兩者中心的距離（公里）；越接近地平線離得越遠，看起來越小 */
const getBody = (
  radius: number,
  ground: number,
  distance: number,
  azimuth: number,
  altitude: number,
) => {
  const [side, rise] = [Math.cos(altitude * DEGREE), Math.sin(altitude * DEGREE)];
  const seen = Math.sqrt(distance ** 2 - (ground * side) ** 2) - ground * rise;
  return { azimuth, altitude, radius: Math.asin(radius / seen) / DEGREE };
};

const STANDING = { reach: REACH, flat: 2.4, eye: [EYE[0], EYE[1]] as [number, number] };
const WHITE: Vector = [1, 0.97, 0.92];
const NONE: Vector = [0, 0, 0];

/** 十個星球的景色。太陽、地球與冥衛一的大小依真實距離計算；地面、顏色與位置是示意 */
export const SCENES: Record<WorldId, Scene> = {
  mercury: {
    ground: {
      ...STANDING,
      kind: "rock",
      rough: 0.6,
      mountain: 900,
      isRound: true,
      hasCraters: true,
      rocks: 260,
      dark: [0.13, 0.115, 0.1],
      light: [0.3, 0.27, 0.235],
    },
    sun: getSun(0.387, -11, 15),
    sunlight: WHITE,
    ambient: [0.012, 0.012, 0.012],
    exposure: 1.5,
    haze: 0,
  },
  venus: {
    ground: {
      ...STANDING,
      kind: "rock",
      rough: 0.35,
      mountain: 500,
      isRound: true,
      rocks: 420,
      dark: [0.2, 0.11, 0.045],
      light: [0.42, 0.24, 0.1],
    },
    sun: { ...getSun(0.723, -20, 50), isHidden: true },
    sunlight: [0.22, 0.13, 0.05],
    ambient: [1.1, 0.72, 0.34],
    exposure: 0.9,
    sky: {
      zenith: [0.86, 0.55, 0.2],
      horizon: [0.84, 0.5, 0.19],
      glow: [0.1, 0.08, 0.03],
      density: 1,
    },
    haze: 0.0011,
  },
  earth: {
    ground: {
      ...STANDING,
      kind: "rock",
      rough: 0.4,
      mountain: 1700,
      rocks: 60,
      dark: [0.05, 0.095, 0.022],
      light: [0.16, 0.24, 0.07],
    },
    sun: getSun(1, -24, 34),
    sunlight: WHITE,
    ambient: [0.3, 0.42, 0.62],
    exposure: 0.9,
    sky: {
      zenith: [0.16, 0.38, 0.72],
      horizon: [0.66, 0.79, 0.9],
      glow: [0.3, 0.28, 0.22],
      density: 1,
    },
    haze: 0.00006,
  },
  moon: {
    ground: {
      ...STANDING,
      kind: "rock",
      rough: 0.35,
      mountain: 1500,
      isRound: true,
      hasCraters: true,
      rocks: 240,
      dark: [0.15, 0.15, 0.148],
      light: [0.33, 0.325, 0.315],
    },
    // 太陽在身後，地球才是亮的
    sun: getSun(1, -128, 22),
    sunlight: WHITE,
    ambient: [0.014, 0.015, 0.018],
    exposure: 1.3,
    haze: 0,
    body: { id: "earth", ...getBody(6371, 1737, 384_400, 8.5, 15) },
  },
  mars: {
    ground: {
      ...STANDING,
      kind: "rock",
      rough: 0.55,
      mountain: 1100,
      rocks: 620,
      dark: [0.22, 0.09, 0.04],
      light: [0.52, 0.26, 0.13],
    },
    sun: getSun(1.524, -12, 15),
    sunlight: [1, 0.9, 0.76],
    ambient: [0.34, 0.23, 0.15],
    exposure: 1,
    sky: {
      zenith: [0.5, 0.37, 0.26],
      horizon: [0.8, 0.6, 0.43],
      glow: [0.04, 0.09, 0.15],
      density: 1,
    },
    haze: 0.00012,
  },
  jupiter: {
    cloud: [0.95, 0.8, 0.62],
    sun: getSun(5.203, -24, 26),
    sunlight: WHITE,
    ambient: [0.2, 0.2, 0.22],
    exposure: 1.05,
    sky: {
      zenith: [0.16, 0.2, 0.32],
      horizon: [0.8, 0.62, 0.44],
      glow: [0.22, 0.18, 0.12],
      density: 1,
    },
    haze: 0,
  },
  saturn: {
    cloud: [0.96, 0.85, 0.6],
    // 土星環朝北的那一面受光，太陽要在赤道以北
    sun: getSun(9.58, -100, 24),
    sunlight: [1, 0.95, 0.84],
    ambient: [0.18, 0.17, 0.15],
    exposure: 1,
    sky: {
      zenith: [0.1, 0.12, 0.17],
      horizon: [0.62, 0.53, 0.36],
      glow: [0.2, 0.16, 0.08],
      density: 1,
    },
    haze: 0,
    hasRings: true,
  },
  uranus: {
    cloud: [0.68, 0.94, 0.96],
    sun: getSun(19.19, -24, 24),
    sunlight: [0.95, 1, 1],
    ambient: [0.16, 0.22, 0.24],
    exposure: 0.95,
    sky: {
      zenith: [0.1, 0.27, 0.35],
      horizon: [0.55, 0.77, 0.79],
      glow: [0.14, 0.18, 0.18],
      density: 1,
    },
    haze: 0,
  },
  neptune: {
    cloud: [0.42, 0.66, 0.98],
    sun: getSun(30.07, -24, 24),
    sunlight: [0.9, 0.95, 1],
    ambient: [0.1, 0.16, 0.3],
    exposure: 0.95,
    sky: {
      zenith: [0.03, 0.09, 0.25],
      horizon: [0.3, 0.48, 0.77],
      glow: [0.12, 0.16, 0.22],
      density: 1,
    },
    haze: 0,
  },
  pluto: {
    ground: {
      ...STANDING,
      kind: "ice",
      rough: 0.3,
      mountain: 1900,
      rocks: 170,
      dark: NONE,
      light: NONE,
    },
    sun: getSun(39.48, -27, 17),
    sunlight: [1, 0.94, 0.86],
    ambient: [0.03, 0.035, 0.05],
    exposure: 0.62,
    sky: {
      zenith: NONE,
      horizon: [0.16, 0.27, 0.45],
      glow: NONE,
      density: 0,
    },
    haze: 0,
    body: { id: "charon", ...getBody(606, 1188, 19_596, 9, 14.5) },
  },
};
