import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import { useCityPath } from "@/hooks/use-city-path";

function CityPath({ path }: { path: string }) {
  return useCityPath()(path);
}

function getPath(path: string, url: string): string {
  return renderToStaticMarkup(
    <RouterProvider
      router={createMemoryRouter([{ path: "*", element: <CityPath path={path} /> }], {
        initialEntries: [url],
      })}
    />,
  ).replaceAll("&amp;", "&");
}

describe("保留語系與城市的站內路徑", () => {
  test("city_is_appended_to_path", () => {
    expect(getPath("/moon", "/?city=tokyo")).toBe("/moon?city=tokyo");
    expect(getPath("/moon?month=2027-02", "/?city=tokyo")).toBe("/moon?month=2027-02&city=tokyo");
    expect(getPath("/moon?month=2027-02", "/")).toBe("/moon?month=2027-02");
    // 錨點留在最後
    expect(getPath("/moon#times", "/en?city=tokyo")).toBe("/en/moon?city=tokyo#times");
    expect(getPath("/moon#times", "/")).toBe("/moon#times");
  });
});
