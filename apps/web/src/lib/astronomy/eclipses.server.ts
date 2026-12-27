import type { Eclipse, LunarEclipse, SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import eclipseData from "@/lib/astronomy/eclipse-data.json";
import type { CityId } from "@/lib/cities";

const DAY = 86_400_000;
const UPCOMING_YEARS = 10;

// 資料檔已依食甚時間排序
const eclipses = eclipseData as Eclipse[];

// 食甚在 from 至 to（皆含）之間的日月食
export function getEclipses(from: Date, to: Date): Eclipse[] {
  return eclipses.filter((eclipse) => {
    const peak = Date.parse(eclipse.peak);
    return peak >= from.getTime() && peak <= to.getTime();
  });
}

// 未來 10 年的日食與月食，包含在該城市尚未結束的那一次；看不到的以食甚時刻為準
export function getUpcomingEclipses(now: Date, cityId: CityId): Eclipse[] {
  const until = new Date(now);
  until.setUTCFullYear(until.getUTCFullYear() + UPCOMING_YEARS);

  // 往前多取一天，才會包含食甚已過但尚未結束的那一次
  return getEclipses(new Date(now.getTime() - DAY), until).filter(
    (eclipse) => Date.parse(eclipse.cities[cityId]?.visibleEnd ?? eclipse.peak) > now.getTime(),
  );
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

// 該城市的可見期間尚未結束者（含進行中）都算下一次
export function getNextVisibleSolarEclipse(from: Date, cityId: CityId): SolarEclipse | null {
  const next = eclipses.find((eclipse): eclipse is SolarEclipse => {
    if (eclipse.type !== "solar") {
      return false;
    }
    const view = eclipse.cities[cityId];
    return view !== undefined && Date.parse(view.visibleEnd) > from.getTime();
  });
  return next ?? null;
}

// 只計本影食，不含半影月食
export function getNextVisibleLunarEclipse(from: Date, cityId: CityId): LunarEclipse | null {
  const next = eclipses.find((eclipse): eclipse is LunarEclipse => {
    if (eclipse.type !== "lunar" || eclipse.kind === "penumbral") {
      return false;
    }
    const view = eclipse.cities[cityId];
    return view !== undefined && Date.parse(view.visibleEnd) > from.getTime();
  });
  return next ?? null;
}
