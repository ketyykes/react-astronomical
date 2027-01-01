import milkyWayUrl from "@/assets/sky/milky-way.webp";
import starsUrl from "@/assets/sky/stars.bin?url";
import { decodeStars } from "@/lib/live-sky/stars";

export interface SkyAssets {
  stars: Float32Array;
  // 等距圓柱投影、J2000 赤道座標，赤經 0 度在中央、往左遞增
  milkyWay: ImageBitmap;
}

/** 著色器的函式：由色指數 B−V 得到恆星的顏色 */
export const STAR_COLOR = `// 色指數換成色溫（Ballesteros 2012），再近似成顏色
vec3 getColor(float colorIndex) {
  float t = 46.0 * (1.0 / (0.92 * colorIndex + 1.7) + 1.0 / (0.92 * colorIndex + 0.62));
  vec3 color = t <= 66.0
    ? vec3(1.0, 0.39008 * log(t) - 0.63184, 0.5432 * log(t - 10.0) - 1.19625)
    : vec3(1.292936 * pow(t - 60.0, -0.1332), 1.12989 * pow(t - 60.0, -0.0755), 1.0);
  return pow(clamp(color, 0.0, 1.0), vec3(1.5));
}`;

let pendingAssets: Promise<SkyAssets> | null = null;

/** 下載恆星與銀河；失敗時下次再試 */
export function loadSkyAssets(): Promise<SkyAssets> {
  pendingAssets ??= Promise.all([loadStars(), loadMilkyWay(milkyWayUrl)]).then(
    ([stars, milkyWay]) => ({ stars, milkyWay }),
    (error: unknown) => {
      pendingAssets = null;
      throw error;
    },
  );
  return pendingAssets;
}

export async function loadStars() {
  const response = await fetch(starsUrl);
  if (!response.ok) throw new Error(`恆星資料回傳 ${response.status}`);
  return decodeStars(await response.arrayBuffer());
}

export async function loadMilkyWay(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`銀河的圖回傳 ${response.status}`);
  // 解碼不佔用主執行緒
  return createImageBitmap(await response.blob());
}
