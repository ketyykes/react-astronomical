import { expect, test } from "vite-plus/test";

import { parseOutlook } from "@/lib/aurora/outlook.server";

import { samples } from "../../../e2e/fixtures/aurora-sources";

// 2026-12-21 發布的真實展望，跨到 2027 年
const SAMPLE = samples.outlook.join("\n");

test("outlook_is_parsed_from_text", () => {
  const { issuedAt, days } = parseOutlook(SAMPLE);
  expect(issuedAt).toEqual(new Date("2026-12-21T01:03:00Z"));
  expect(days).toHaveLength(27);
  expect(days[0]).toEqual({ date: "2026-12-21", maxKp: 5 });
  expect(days.slice(10, 13)).toEqual([
    { date: "2026-12-31", maxKp: 4 },
    { date: "2027-01-01", maxKp: 3 },
    { date: "2027-01-02", maxKp: 3 },
  ]);
  expect(days.at(-1)).toEqual({ date: "2027-01-16", maxKp: 2 });

  // 換行寫成 \r\n 時相同
  expect(parseOutlook(SAMPLE.replaceAll("\n", "\r\n")).days).toEqual(days);

  const invalid: [string, string][] = [
    ["錯誤頁", "<html>Service unavailable</html>"],
    ["沒有發布時間", SAMPLE.replace(":Issued:", ":Created:")],
    ["少一天", SAMPLE.replace(/2026 Dec 25.*\n/, "")],
    ["只剩前半", SAMPLE.slice(0, SAMPLE.indexOf("2027 Jan 05"))],
    ["日期重複", SAMPLE.replace("2026 Dec 25", "2026 Dec 24")],
    ["月份不認得", SAMPLE.replace("2027 Jan 01", "2027 Abc 01")],
    ["Kp 超過 9", SAMPLE.replace(/(2026 Dec 21 .*)5\n/, "$110\n")],
    ["少一欄", SAMPLE.replace(/(2026 Dec 22 .*) 4\n/, "$1\n")],
  ];
  for (const [reason, text] of invalid) {
    expect(text, reason).not.toBe(SAMPLE);
    expect(() => parseOutlook(text), reason).toThrow();
  }
});
