import { getAxes, getDirection, type Look } from "./view";

const DEGREE = Math.PI / 180;
// 抬頭與低頭的極限（度）
const MAX_LOOK = 88;
const MIN_LOOK = -12;

/** 看的方向與垂直方向的視角（度） */
export interface StandCamera extends Look {
  field: number;
}

/** 由一個角度（度）往較近的一側變到另一個 */
export const mixAngle = (a: number, b: number, ratio: number) =>
  a + ((((b - a) % 360) + 540) % 360) * ratio - 180 * ratio;

/** 轉頭（弧度）；拉近時轉得慢 */
export function turnCamera(camera: StandCamera, yaw: number, pitch: number): StandCamera {
  const scale = camera.field / 60 / DEGREE;
  // 天體幾乎在頭頂時，鏡頭本來就可能比極限高
  const highest = Math.max(MAX_LOOK, camera.altitude);
  return {
    ...camera,
    azimuth: (camera.azimuth + yaw * scale + 360) % 360,
    altitude: Math.min(highest, Math.max(MIN_LOOK, camera.altitude + pitch * scale)),
  };
}

/** 在目前的轉頭上再加一點；已經轉到頂時不再累加，往回拖才會馬上有反應 */
export function addTurn(
  camera: StandCamera,
  [yaw, pitch]: [yaw: number, pitch: number],
  by: [yaw: number, pitch: number],
): [yaw: number, pitch: number] {
  const before = turnCamera(camera, yaw, pitch);
  const after = turnCamera(camera, yaw, pitch + by[1]);
  return [yaw + by[0], after.altitude === before.altitude ? pitch : pitch + by[1]];
}

/** 焦距（CSS 像素） */
export const getFocal = (field: number, height: number) =>
  height / 2 / Math.tan((field / 2) * DEGREE);

/** 方向在畫面上的位置（CSS 像素，由左上角起算）；在背後時為 null */
export function projectLook(target: Look, camera: StandCamera, width: number, height: number) {
  const direction = getDirection(target);
  const axes = getAxes(camera);
  const [x, y, z] = [0, 3, 6].map((start) =>
    direction.reduce((sum, value, axis) => sum + value * axes[start + axis], 0),
  );
  if (z > -0.05) return null;
  const focal = getFocal(camera.field, height);
  return { x: width / 2 + (x / -z) * focal, y: height / 2 - (y / -z) * focal };
}
