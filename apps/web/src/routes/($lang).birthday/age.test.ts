import { expect, test } from "vite-plus/test";

import { getAge } from "./age";

test("age_changes_on_birthday", () => {
  expect(getAge("1995-08-17", "2026-08-16")).toBe(30);
  expect(getAge("1995-08-17", "2026-08-17")).toBe(31);
  expect(getAge("1995-08-17", "2026-12-28")).toBe(31);
  expect(getAge("2026-12-28", "2026-12-28")).toBe(0);
  expect(getAge("2000-02-29", "2026-02-28")).toBe(25);
  expect(getAge("2000-02-29", "2026-03-01")).toBe(26);
});
