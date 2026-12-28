import { expect, test } from "vite-plus/test";

import { formatLargeNumber, formatNumber } from "@/lib/format-number";

test("format_number_uses_fixed_fraction_digits", () => {
  expect(formatNumber(1234.56, "zh-TW")).toBe("1,235");
  expect(formatNumber(2, "en", 2)).toBe("2.00");
});

test("format_number_never_shows_negative_zero", () => {
  expect(formatNumber(-0.04, "zh-TW", 1)).toBe("0.0");
  expect(formatNumber(-0, "en")).toBe("0");
});

test("format_number_uses_minus_sign", () => {
  expect(formatNumber(-1.26, "zh-TW", 1)).toBe("\u22121.3");
  expect(formatNumber(-1.26, "en", 1)).toBe("\u22121.3");
});

test("large_numbers_use_unit_words", () => {
  expect(formatLargeNumber(2_783_000, "zh-TW", 3)).toBe("278 萬");
  expect(formatLargeNumber(2_783_000, "en", 3)).toBe("2.78 million");
  expect(formatLargeNumber(24_000_000_000, "zh-TW", 2)).toBe("240 億");
  expect(formatLargeNumber(24_000_000_000, "en", 2)).toBe("24 billion");
});
