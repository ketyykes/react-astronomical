import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";

const ORIGIN = "https://example.com";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-29T16:00:00+08:00"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function load(search: string) {
  const request = new Request(`${ORIGIN}/api/v1/sun-spots${search}`);
  return loader({ request, params: { "*": "sun-spots" } });
}

async function loadData(search = "") {
  const response = await load(search);
  expect(response.status, search).toBe(200);
  return response.json();
}

test("sun_spots_api_matches_the_page", async () => {
  const { data, meta } = await loadData("?date=2027-01-01");
  expect(data.spots).toHaveLength(23);
  expect(data.spots[0]).toEqual({
    id: "alishan",
    name: "阿里山",
    viewpoint: "祝山觀日平台",
    kind: "sunrise",
    latitude: 23.51036,
    longitude: 120.82366,
    elevationMeters: 2451,
    date: "2027-01-01",
    time: "2027-01-01T07:05:00+08:00",
    azimuthDegrees: 118,
    skylineAltitudeDegrees: 4.9,
    flatHorizonTime: "2027-01-01T06:39:00+08:00",
    landmark: "玉山南峰",
    notices: [expect.objectContaining({ access: "open" })],
  });
  const gaomei = data.spots.find(({ id }: { id: string }) => id === "gaomei");
  expect(gaomei).toMatchObject({
    kind: "sunset",
    time: "2027-01-01T17:19:00+08:00",
    landmark: null,
  });
  expect(meta.url).toBe(`${ORIGIN}/sun/taiwan?date=2027-01-01`);

  // 沒有指定日期時是下一次：日出是明天、日落是今天
  const { data: next } = await loadData("?lang=en");
  const getDate = (id: string) => next.spots.find((spot: { id: string }) => spot.id === id).date;
  expect(getDate("alishan")).toBe("2026-12-30");
  expect(getDate("gaomei")).toBe("2026-12-29");
  expect(next.spots[0]).toMatchObject({ name: "Alishan", viewpoint: "Zhushan viewing platform" });

  // 只要一個地點時，連到它的專頁
  const single = await loadData("?spot=sun-moon-lake&lang=en");
  expect(single.data.spots).toHaveLength(1);
  expect(single.meta.url).toBe(`${ORIGIN}/en/sun/taiwan/sun-moon-lake`);
});

test("sun_spots_api_rejects_invalid_input", async () => {
  for (const search of ["?date=2027-02-30", "?date=2101-01-01", "?spot=atlantis", "?city=taipei"]) {
    expect((await load(search)).status, search).toBe(400);
  }
});

test("sun_spots_api_marks_closed_places", async () => {
  const getNotices = async (date: string) =>
    (await loadData(`?spot=sandiaojiao&date=${date}`)).data.spots[0].notices;
  expect(await getNotices("2027-01-01")).toEqual([
    expect.objectContaining({ access: "closed", text: expect.stringContaining("封閉") }),
  ]);
  expect(await getNotices("2027-08-02")).toEqual([]);
});
