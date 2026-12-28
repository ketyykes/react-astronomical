/** 半徑為 1 的月面上被照亮的部分，北方朝上，盈月亮在右側；phaseAngle 為 0 至 360 度，0 新月、180 滿月 */
export function getMoonLitShape(phaseAngle: number): { d: string; transform?: string } {
  // 明暗界線是半個橢圓，橫半徑為 |cos(相位角)|；超過半圓時往暗側凸出
  const cosine = Math.cos((phaseAngle * Math.PI) / 180);
  const terminator = `A${Math.abs(cosine).toFixed(3)} 1 0 0 ${cosine > 0 ? 0 : 1} 0 -1`;

  return {
    d: `M0-1A1 1 0 0 1 0 1${terminator}`,
    transform: phaseAngle > 180 ? "scale(-1 1)" : undefined,
  };
}
