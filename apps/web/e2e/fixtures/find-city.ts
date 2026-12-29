import type { APIRequestContext } from "@playwright/test";

import { CITIES, type CityId } from "../../src/lib/cities";

/** 目前天色夠暗，或還不夠暗的城市，依首頁的標題判斷；城市分散在各時區，一年裡任何時刻都找得到 */
export async function findCity(
  request: APIRequestContext,
  sky: "dark" | "bright",
): Promise<CityId> {
  for (const { id } of CITIES) {
    const html = await (await request.get(`/?city=${id}`)).text();
    if (html.includes("此刻的星空</h1>") === (sky === "dark")) {
      return id;
    }
  }
  throw new Error(`No city has a ${sky} sky right now`);
}
