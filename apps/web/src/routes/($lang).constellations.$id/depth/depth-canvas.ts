import type { LiveRenderer } from "@/hooks/use-live-canvas";

import {
  type DepthFigure,
  getDepthView,
  getLabels,
  getStarRadius,
  HALF_WIDTH,
  type Orbit,
  type ScenePoint,
} from "./depth-scene";

type Color = [red: number, green: number, blue: number];

// 色指數與大致的顏色，由藍到橘紅
const STAR_COLORS: [index: number, color: Color][] = [
  [-0.3, [164, 190, 255]],
  [0, [205, 219, 255]],
  [0.4, [255, 250, 242]],
  [0.9, [255, 224, 180]],
  [1.7, [255, 178, 112]],
];
const LINE = "rgb(132 170 222)";
const MUTED = "rgb(160 178 204)";
const EARTH = "rgb(110 180 255)";
const SKY = "rgb(2 4 16)";
// 文字的大小，以網頁的字級為 1
const FONT_SIZE = 0.8125;
// 光暈的貼圖邊長，以及光暈是星的幾倍大
const GLOW_SIZE = 128;
const GLOW_SCALE = 8;

export interface DepthTexts {
  earth: string;
  formatRing: (lightYears: number) => string;
}

export interface DepthRenderer extends LiveRenderer {
  draw: (figure: DepthFigure, orbit: Orbit, texts: DepthTexts) => void;
}

function getStarColor(index: number): Color {
  const next = STAR_COLORS.findIndex(([limit]) => index < limit);
  if (next === -1) return STAR_COLORS.at(-1)![1];
  if (next === 0) return STAR_COLORS[0][1];
  const [low, from] = STAR_COLORS[next - 1];
  const [high, to] = STAR_COLORS[next];
  const ratio = (index - low) / (high - low);
  return from.map((value, channel) => Math.round(value + (to[channel] - value) * ratio)) as Color;
}

/** 中間白亮、往外散開的光暈 */
function createGlow([red, green, blue]: Color): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = GLOW_SIZE;
  canvas.height = GLOW_SIZE;
  const context = canvas.getContext("2d")!;
  const center = GLOW_SIZE / 2;
  const gradient = context.createRadialGradient(center, center, 0, center, center, center);
  const color = `${red} ${green} ${blue}`;
  const core = 1 / GLOW_SCALE;
  gradient.addColorStop(0, "rgb(255 255 255)");
  gradient.addColorStop(core * 0.7, `rgb(${color})`);
  gradient.addColorStop(core * 1.3, `rgb(${color} / 0.34)`);
  gradient.addColorStop(core * 2.8, `rgb(${color} / 0.1)`);
  gradient.addColorStop(1, `rgb(${color} / 0)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  return canvas;
}

/** 用一般的 2D 畫布繪製，不需要顯示卡 */
export function createDepthRenderer(canvas: HTMLCanvasElement): DepthRenderer {
  const context = canvas.getContext("2d")!;
  const { fontFamily } = getComputedStyle(document.body);
  const fontPixels = parseFloat(getComputedStyle(document.documentElement).fontSize) * FONT_SIZE;
  const glows = new Map<number, HTMLCanvasElement>();
  let maxPixelRatio = 2;

  function getGlow(index: number) {
    if (!glows.has(index)) glows.set(index, createGlow(getStarColor(index)));
    return glows.get(index)!;
  }

  function drawPath(points: ScenePoint[]) {
    context.beginPath();
    for (const { x, y } of points) context.lineTo(x, y);
    context.stroke();
  }

  return {
    draw(figure, orbit, texts) {
      const { clientWidth, clientHeight } = canvas;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = width / (HALF_WIDTH * 2);
      const pixel = ratio / scale;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, width, height);
      context.setTransform(scale, 0, 0, scale, width / 2, height / 2);

      const view = getDepthView(figure, orbit);
      const { stars, earth, rings, away } = view;
      context.lineWidth = pixel;

      if (earth) {
        context.strokeStyle = MUTED;
        context.globalAlpha = 0.42 * away;
        for (const { points } of rings) drawPath(points);
        // 從地球看出去的視線
        context.globalAlpha = 0.16 * away;
        for (const star of stars) drawPath([earth, star]);
      }

      context.globalAlpha = 0.85;
      context.strokeStyle = LINE;
      context.lineWidth = 1.5 * pixel;
      context.lineJoin = "round";
      for (const line of figure.lines) drawPath(line.map((index) => stars[index]));

      context.globalAlpha = 1;
      for (const [index, { magnitude, color, isBeyond }] of figure.stars.entries()) {
        const { x, y } = stars[index];
        const radius = getStarRadius(magnitude);
        if (isBeyond) {
          context.fillStyle = SKY;
          context.strokeStyle = `rgb(${getStarColor(color).join(" ")})`;
          context.beginPath();
          context.arc(x, y, radius, 0, 2 * Math.PI);
          context.fill();
          context.stroke();
          continue;
        }
        const reach = radius * GLOW_SCALE;
        context.globalCompositeOperation = "lighter";
        context.drawImage(getGlow(color), x - reach, y - reach, reach * 2, reach * 2);
        context.globalCompositeOperation = "source-over";
      }

      if (earth) {
        context.globalAlpha = away;
        context.fillStyle = EARTH;
        context.beginPath();
        context.arc(earth.x, earth.y, 2.4, 0, 2 * Math.PI);
        context.fill();
      }

      const fontSize = fontPixels * pixel;
      context.font = `${fontSize}px ${fontFamily}`;
      context.textBaseline = "middle";
      context.lineWidth = 3 * pixel;
      context.strokeStyle = SKY;
      for (const { x, y, text, kind } of getLabels(figure, view, { fontSize, ...texts })) {
        context.globalAlpha = 1;
        context.strokeText(text, x, y);
        context.fillStyle = kind === "ring" ? MUTED : "white";
        context.fillText(text, x, y);
      }
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => glows.clear(),
  };
}
