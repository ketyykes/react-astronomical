import type { Eclipse, LunarEclipse, SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import eclipseData from "@/lib/astronomy/eclipse-data.json";
import type { CityId } from "@/lib/cities";

// 資料檔已依食甚時間排序
const eclipses = eclipseData as Eclipse[];

// 食甚在 from 至 to（皆含）之間的日月食
export function getEclipses(from: Date, to: Date): Eclipse[] {
  return eclipses.filter((eclipse) => {
    const peak = Date.parse(eclipse.peak);
    return peak >= from.getTime() && peak <= to.getTime();
  });
}

export function getAllEclipses(): Eclipse[] {
  return eclipses;
}

export function findEclipse(slug: string): Eclipse | null {
  return eclipses.find((eclipse) => eclipse.slug === slug) ?? null;
}

export function getAdjacentEclipses(slug: string): {
  previous: Eclipse | null;
  next: Eclipse | null;
} {
  const index = eclipses.findIndex((eclipse) => eclipse.slug === slug);
  if (index === -1) {
    return { previous: null, next: null };
  }
  return { previous: eclipses[index - 1] ?? null, next: eclipses[index + 1] ?? null };
}

// 該城市的過程尚未結束者（含進行中）都算下一次
export function getNextVisibleSolarEclipse(from: Date, cityId: CityId): SolarEclipse | null {
  const next = eclipses.find((eclipse): eclipse is SolarEclipse => {
    if (eclipse.type !== "solar") {
      return false;
    }
    const view = eclipse.cities[cityId];
    return view !== undefined && Date.parse(view.end) > from.getTime();
  });
  return next ?? null;
}

// 只計本影食；半影月食沒有 partialEnd
export function getNextVisibleLunarEclipse(from: Date, cityId: CityId): LunarEclipse | null {
  const next = eclipses.find((eclipse): eclipse is LunarEclipse => {
    if (eclipse.type !== "lunar" || !eclipse.cities[cityId]) {
      return false;
    }
    const { partialEnd } = eclipse.contacts;
    return partialEnd !== undefined && Date.parse(partialEnd) > from.getTime();
  });
  return next ?? null;
}
