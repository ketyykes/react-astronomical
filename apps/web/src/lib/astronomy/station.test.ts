import { expect, test } from "vite-plus/test";

import { getStationFromPathname } from "./station";

test("station_follows_the_way_routes_are_matched", () => {
  // 路由比對時會解碼、不分大小寫，也接受結尾的斜線
  for (const path of [
    "/iss/tiangong",
    "/en/iss/tiangong/",
    "/iss/Tiangong",
    "/ISS/TIANGONG",
    "/iss/%74iangong",
  ]) {
    expect(getStationFromPathname(path), path).toBe("tiangong");
  }
  for (const path of ["/iss", "/en/iss/", "/iss/%", "/tiangong/iss"]) {
    expect(getStationFromPathname(path), path).toBe("iss");
  }
});
