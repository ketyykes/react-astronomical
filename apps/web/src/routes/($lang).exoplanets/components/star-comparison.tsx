import { useTranslation } from "react-i18next";

// 較大的那一個的直徑，以及至少要看得見的直徑（像素）
const MAX_DIAMETER = 124;
const MIN_DIAMETER = 1.5;
const SUN_TEMPERATURE = 5772;

// 黑體在各溫度（K）下看起來的顏色，近似值取自 http://www.vendian.org/mncharity/dir3/blackbody/
const STAR_COLORS: [number, string][] = [
  [2000, "#ff8912"],
  [3000, "#ffb46b"],
  [4000, "#ffd1a3"],
  [5000, "#ffe4ce"],
  [6000, "#fff3ef"],
  [7000, "#f5f3ff"],
  [10_000, "#ccdbff"],
  [20_000, "#adc6ff"],
];

/** 溫度最接近的顏色；不知道溫度時為 undefined */
function getStarColor(temperature: number | null): string | undefined {
  if (temperature === null) {
    return undefined;
  }
  const getDifference = ([value]: [number, string]) => Math.abs(Math.log(temperature / value));
  return STAR_COLORS.reduce((a, b) => (getDifference(b) < getDifference(a) ? b : a))[1];
}

function getDiameter(size: number, largest: number): number {
  const diameter = Math.max((size / largest) * MAX_DIAMETER, MIN_DIAMETER);
  return Math.round(diameter * 10) / 10;
}

/** 從地球看到的太陽與從行星看到的恆星，依相同的比例並排；天空固定使用深色 */
export function StarComparison({
  size,
  temperature,
}: {
  // 太陽 = 1
  size: number | null;
  temperature: number | null;
}) {
  const { t } = useTranslation("exoplanets");
  const largest = Math.max(size ?? 1, 1);

  return (
    <div data-md-skip className="dark grid grid-cols-2 border bg-sky text-foreground">
      <Disc diameter={getDiameter(1, largest)} color={getStarColor(SUN_TEMPERATURE)}>
        {t("standing.sun")}
      </Disc>
      {size === null ? (
        <figure className="flex flex-col">
          <p className="flex h-40 items-center justify-center text-sm text-muted-foreground">
            {t("noData")}
          </p>
          <Caption>{t("standing.star")}</Caption>
        </figure>
      ) : (
        <Disc diameter={getDiameter(size, largest)} color={getStarColor(temperature)}>
          {t("standing.star")}
        </Disc>
      )}
    </div>
  );
}

function Disc({
  diameter,
  color,
  children,
}: {
  diameter: number;
  color: string | undefined;
  children: string;
}) {
  return (
    <figure className="flex flex-col">
      <div aria-hidden className="flex h-40 items-center justify-center">
        <span
          className="rounded-full bg-moon"
          style={{ width: diameter, height: diameter, backgroundColor: color }}
        />
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

function Caption({ children }: { children: string }) {
  return (
    <figcaption className="border-t px-3 py-2 text-center text-sm text-pretty">
      {children}
    </figcaption>
  );
}
