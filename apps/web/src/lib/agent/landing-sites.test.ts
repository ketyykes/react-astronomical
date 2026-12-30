import { expect, test } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";

const ORIGIN = "https://example.com";

async function get(path: string) {
  const [slug] = path.split("?");
  const response = await loader({
    request: new Request(`${ORIGIN}/api/v1/${path}`),
    params: { "*": slug },
  });
  return { status: response.status, body: await response.json() };
}

test("landing_sites_list_missions_for_each_body", async () => {
  const moon = await get("landing-sites?lang=en");
  expect(moon.status).toBe(200);
  expect(moon.body.data.body).toBe("moon");
  const apollo = moon.body.data.missions.find(({ id }: { id: string }) => id === "apollo-11");
  // 靜海基地：北緯 0.67 度、東經 23.47 度
  expect(apollo).toMatchObject({ landedOn: "1969-07-20", agency: "NASA", isCrewed: true });
  expect(apollo.latitude).toBeCloseTo(0.67, 1);
  expect(apollo.longitude).toBeCloseTo(23.47, 1);
  expect(moon.body.meta.url).toBe(`${ORIGIN}/en/moon-landings`);

  const mars = await get("landing-sites?body=mars");
  expect(mars.body.data.missions.length).toBeGreaterThan(8);
  expect(mars.body.meta.url).toBe(`${ORIGIN}/mars-landings`);
  // 只有大略位置的要標示，來源不可只有月球的資料
  const approximate = [...moon.body.data.missions, ...mars.body.data.missions]
    .filter(
      ({ isPositionApproximate }: { isPositionApproximate: boolean }) => isPositionApproximate,
    )
    .map(({ id }: { id: string }) => id);
  expect(approximate).toEqual(["luna-9", "luna-13", "mars-3"]);
  expect(mars.body.meta.sources[0].url).not.toContain("lunar");
  expect((await get("landing-sites?body=venus")).status).toBe(400);
});

test("exoplanets_give_total_and_nearest", async () => {
  const { status, body } = await get("exoplanets");
  expect(status).toBe(200);
  expect(body.data.confirmedTotal).toBeGreaterThan(6000);
  expect(body.data.nearest[0]).toMatchObject({ name: "Proxima Cen b", distanceLightYears: 4.24 });
  const distances = body.data.nearest.map(
    ({ distanceLightYears }: { distanceLightYears: number }) => distanceLightYears,
  );
  expect(distances).toEqual([...distances].sort((a, b) => a - b));
  for (const planet of body.data.similarToEarth) {
    expect(planet.isRadiusEstimated).toBe(false);
    expect(planet.isControversial).toBe(false);
  }
});
