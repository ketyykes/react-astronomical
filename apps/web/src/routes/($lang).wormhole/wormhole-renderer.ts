import { buildDeflectionTable } from "@/lib/physics/wormhole";
import { createLensRenderer, getCamera, type LensScene } from "@/lib/webgl/lens-renderer";

import { getPosition, type WormholeView } from "./view-motion";

const TABLE_SIZE = 1024;

// z 為「由這一側走向另一側」的方向，x 向右、y 向上
function getScene({ slider, yaw, pitch }: WormholeView): LensScene {
  const position = getPosition(slider);
  const isNearSide = position >= 0;
  return {
    camera: getCamera(yaw, pitch),
    center: [0, 0, isNearSide ? 1 : -1],
    isNearSide,
    distance: position,
  };
}

export function createWormholeRenderer(canvas: HTMLCanvasElement) {
  return createLensRenderer(canvas, {
    getScene,
    buildTable: (distance) => buildDeflectionTable(distance, TABLE_SIZE),
    tableSize: TABLE_SIZE,
    hasFarSky: true,
    isCenterFixed: true,
    slowFrame: 150,
  });
}
