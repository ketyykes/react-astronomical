import { cn } from "@react-astronomical/ui/lib/utils";
import { type MouseEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  FRAME_WIDTH,
  getNearestIndex,
  getPlacements,
  getStation,
  type Placement,
  SCALE_OBJECTS,
} from "@/lib/physics/cosmic-scale";

import { SHAPES } from "./shapes";

// viewBox 是正方形，較寬的版面會裁掉上下，中央固定在 500
export const CENTER_Y = 500;
// 停在地面上的物體時，地面在這個高度
const GROUND_Y = 740;
// 小於這個大小的不標名稱
const MIN_LABEL_SIZE = 14;
// 標示線與圖形的距離
const LEADER_GAP = 8;

const LAST_GROUNDED = SCALE_OBJECTS.filter((object) => "isGrounded" in object).length - 1;
const GROUND_END = getStation(LAST_GROUNDED);
const SKY_START = getStation(LAST_GROUNDED + 1);

/** 站在地面上的物體為 0，之後逐漸變成 1，物體改以中心對齊 */
function getSkyShare(zoom: number): number {
  const share = Math.min(1, Math.max(0, (zoom - GROUND_END) / (SKY_START - GROUND_END)));
  return share * share * (3 - 2 * share);
}

/** 地面或物體中心的高度 */
export const getAxisY = (zoom: number) => GROUND_Y + (CENTER_Y - GROUND_Y) * getSkyShare(zoom);

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function isLabelled(placement: Placement | undefined): boolean {
  return placement !== undefined && placement.size >= MIN_LABEL_SIZE && placement.x < 970;
}

/** 名稱輪流放在圖的上方與下方，相鄰的才不會擠在一起 */
function isLabelOnTop(index: number): boolean {
  return index % 2 === 1;
}

/** 某個縮放值的整張圖；伺服器輸出與縮放時的更新都由此計算 */
function getFrame(zoom: number) {
  const placements = getPlacements(zoom);
  const sky = getSkyShare(zoom);
  const axisY = getAxisY(zoom);
  const getPlacement = (index: number) => placements.find((item) => item.index === index);

  const items = placements.map((placement) => {
    const { index, x, size, width, height, isGrounded } = placement;
    const centerX = x + width / 2;
    const bottom = isGrounded ? axisY : axisY + height / 2;
    const onTop = isLabelOnTop(index);
    const edge = onTop ? bottom - height - LEADER_GAP : bottom + LEADER_GAP;

    return {
      index,
      transform: `translate(${round(centerX)} ${round(axisY)}) scale(${Number(size.toPrecision(7))})`,
      leader:
        centerX < FRAME_WIDTH ? `M${round(centerX)} ${round(edge)}V${onTop ? 0 : FRAME_WIDTH}` : "",
      // 名稱對齊物體的中央，但不超出左右兩側
      labelTransform: `translateX(clamp(0px, ${round(centerX / 10)}cqw - 50%, 100cqw - 100%))`,
      // 同一側放不下兩個名稱時，留較大的
      hasLabel: isLabelled(placement) && !isLabelled(getPlacement(index + 2)),
    };
  });

  const [firstInSky] = placements.filter(({ isGrounded }) => !isGrounded);
  const groundRight = Math.min(FRAME_WIDTH, (firstInSky?.x ?? FRAME_WIDTH) - 2);
  return {
    items,
    ground: { d: `M0 ${round(axisY)}H${round(groundRight)}`, opacity: round(1 - sky) },
    current: getNearestIndex(zoom),
  };
}

/** 縮放時直接更新畫面上的元素，不經過 React */
export function drawScene(root: HTMLElement, zoom: number) {
  const { items, ground, current } = getFrame(zoom);
  const byIndex = new Map(items.map((item) => [item.index, item]));

  for (const element of root.querySelectorAll<SVGElement | HTMLElement>("[data-index]")) {
    const index = Number(element.dataset.index);
    const item = byIndex.get(index);
    const isLabel = element instanceof HTMLElement;
    const isVisible = item !== undefined && (!isLabel || item.hasLabel);
    element.style.display = isVisible ? "" : "none";
    if (!isVisible) {
      continue;
    }
    if (isLabel) {
      element.style.transform = item.labelTransform;
      element.toggleAttribute("data-current", index === current);
    } else if (element.tagName === "g") {
      element.setAttribute("transform", item.transform);
    } else {
      element.setAttribute("d", item.hasLabel ? item.leader : "");
    }
  }

  const groundLine = root.querySelector<SVGElement>("[data-ground]")!;
  groundLine.setAttribute("d", ground.d);
  groundLine.setAttribute("opacity", String(ground.opacity));
}

/** 伺服器只輸出看得到的物體，之後才補上其他的 */
function useVisibleIndexes(items: { index: number }[]): number[] {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  return isMounted ? SCALE_OBJECTS.map((_, index) => index) : items.map(({ index }) => index);
}

/** 同一比例的比較圖；zoom 是第一次顯示的縮放值，之後由 drawScene 更新 */
export function ScaleScene({
  zoom,
  label,
  onPick,
}: {
  zoom: number;
  label: string;
  onPick: (index: number) => void;
}) {
  const { t } = useTranslation("scale");
  const { items, ground, current } = getFrame(zoom);
  const indexes = useVisibleIndexes(items);
  const getItem = (index: number) => items.find((item) => item.index === index);

  function handleClick(event: MouseEvent<SVGSVGElement>) {
    const target = (event.target as Element).closest<SVGElement>("g[data-index]");
    if (target) {
      onPick(Number(target.dataset.index));
    }
  }

  const renderLabels = (isTop: boolean) => (
    <div className="relative h-8 text-sm" aria-hidden>
      {indexes
        .filter((index) => isLabelOnTop(index) === isTop)
        .map((index) => {
          const item = getItem(index);
          return (
            <span
              key={index}
              data-index={index}
              data-current={index === current ? "" : undefined}
              className="absolute top-0 left-0 flex h-full items-center whitespace-nowrap text-muted-foreground data-current:font-bold data-current:text-foreground"
              style={{
                display: item?.hasLabel ? undefined : "none",
                transform: item?.labelTransform,
              }}
            >
              {t(`objects.${SCALE_OBJECTS[index].id}.name`)}
            </span>
          );
        })}
    </div>
  );

  return (
    <div className="@container">
      {renderLabels(true)}
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${FRAME_WIDTH} ${FRAME_WIDTH}`}
        preserveAspectRatio="xMidYMid slice"
        onClick={handleClick}
        className="block aspect-square w-full bg-sky effects:transition-colors effects:duration-1000 sm:aspect-[4/3] not-print:group-has-[canvas]/space:bg-transparent not-print:group-has-[canvas]/space:mask-r-from-92%"
      >
        <path
          data-ground
          d={ground.d}
          opacity={ground.opacity}
          className="stroke-foreground not-print:group-has-[canvas]/space:hidden [vector-effect:non-scaling-stroke]"
        />
        {indexes.map((index) => (
          <path
            key={index}
            data-index={index}
            d={getItem(index)?.hasLabel ? getItem(index)?.leader : ""}
            style={{ display: getItem(index) ? undefined : "none" }}
            className="fill-none stroke-constellation [vector-effect:non-scaling-stroke]"
          />
        ))}
        {indexes.map((index) => (
          <g
            key={index}
            data-index={index}
            transform={getItem(index)?.transform}
            style={{ display: getItem(index) ? undefined : "none" }}
            // 即時畫面出現後，太空中的天體改由它畫，這裡只負責點選
            className={cn(
              "cursor-pointer effects:transition-opacity effects:duration-1000",
              index >= LAST_GROUNDED && "not-print:group-has-[canvas]/space:opacity-0",
            )}
          >
            {SHAPES[SCALE_OBJECTS[index].id]}
          </g>
        ))}
      </svg>
      {renderLabels(false)}
    </div>
  );
}
