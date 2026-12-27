import { expect, test } from "vite-plus/test";

import { getDirectionKey } from "@/lib/direction";

test("get_direction_key_uses_nearest_of_eight_directions", () => {
  expect([0, 45, 90, 135, 180, 225, 270, 315].map(getDirectionKey)).toEqual([
    "n",
    "ne",
    "e",
    "se",
    "s",
    "sw",
    "w",
    "nw",
  ]);
  expect(getDirectionKey(22)).toBe("n");
  expect(getDirectionKey(23)).toBe("ne");
  // 接近 360 度時回到正北
  expect(getDirectionKey(337)).toBe("nw");
  expect(getDirectionKey(338)).toBe("n");
});
