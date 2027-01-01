import i18next from "i18next";
import { expect, test } from "vite-plus/test";

import type { IssPass, IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import type { StationId } from "@/lib/astronomy/station";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getHighestAnswer, getPassAnswer } from "./pass-text";

const TAIPEI = resolveCity("taipei");
// 台北 12 月 27 日 12:00
const NOW = new Date("2026-12-27T04:00:00Z");

async function getAnswer(
  pass: IssPass,
  locale: "zh-TW" | "en" = "zh-TW",
  now = NOW,
  isSelected = false,
  station: StationId = "iss",
) {
  const i18n = i18next.createInstance();
  await i18n.init({ lng: locale, resources, interpolation: { escapeValue: false } });
  return getPassAnswer(i18n.getFixedT(locale, ["iss", "common", "cities"]), {
    station,
    pass,
    now,
    city: TAIPEI,
    locale,
    isSelected,
  });
}

/** 台北當地時刻 */
function point(time: string, altitude: number, azimuth: number): IssPassPoint {
  return { time: new Date(`${time}+08:00`), altitude, azimuth };
}

const HORIZON_PASS: IssPass = {
  start: point("2026-12-28T05:41:10", 10, 225),
  startReason: "horizon",
  peak: point("2026-12-28T05:43:20", 62.3, 135),
  end: point("2026-12-28T05:45:30", 10, 45),
  endReason: "horizon",
};

test("pass_answer_describes_full_pass", async () => {
  expect(await getAnswer(HORIZON_PASS)).toBe(
    "下一次在台北看得到國際太空站，是明天清晨（12月28日）05:41，持續約 4 分鐘。它會從西南方升起，05:43 在東南方升到最高，仰角 62 度，05:45 在東北方落下。",
  );
  expect(await getAnswer(HORIZON_PASS, "en")).toBe(
    "The next time you can see the International Space Station from Taipei is early tomorrow morning (December 28) at 05:41, for about 4 minutes. It rises in the southwest. It is highest at 05:43 in the southeast, 62° up, and sets in the northeast at 05:45.",
  );
});

test("pass_answer_names_the_station", async () => {
  expect(await getAnswer(HORIZON_PASS, "zh-TW", NOW, false, "tiangong")).toContain(
    "下一次在台北看得到天宮太空站，是",
  );
  expect(await getAnswer(HORIZON_PASS, "en", NOW, true, "tiangong")).toContain(
    "you can see the Tiangong space station from Taipei",
  );
});

test("pass_answer_starting_at_peak_does_not_rise", async () => {
  // 從影子中出現時已過了整段的最高點
  const start = point("2026-12-27T18:12:00", 48.4, 0);
  const answer = await getAnswer({
    ...HORIZON_PASS,
    start,
    startReason: "shadow",
    peak: { ...start },
    end: point("2026-12-27T18:14:30", 10, 90),
  });

  expect(answer).toBe(
    "下一次在台北看得到國際太空站，是今天傍晚（12月27日）18:12，持續約 3 分鐘。它會在北方仰角 48 度的地方從地球影子中出現，那時就是最高點，接著越飛越低，18:14 在東方落下。",
  );
  expect(answer).not.toContain("升起");
});

test("pass_answer_ending_at_peak_fades_into_shadow", async () => {
  const end = point("2026-12-30T19:32:10", 35.6, 270);
  const answer = await getAnswer({
    ...HORIZON_PASS,
    start: point("2026-12-30T19:31:30", 10, 315),
    peak: { ...end },
    end,
    endReason: "shadow",
  });

  // 兩天後起只寫日期
  expect(answer).toBe(
    "下一次在台北看得到國際太空站，是12月30日晚上 19:31，持續不到 1 分鐘。它會從西北方升起，接著越飛越高，19:32 在西方仰角 36 度的地方進入地球影子後消失，那裡也是最高點。",
  );
});

test("pass_answer_covers_pass_in_progress", async () => {
  const answer = await getAnswer(
    HORIZON_PASS,
    "zh-TW",
    new Date(HORIZON_PASS.start.time.getTime() + 30_000),
  );

  expect(answer).toBe(
    "國際太空站正在飛過台北的天空，現在抬頭就看得到。這次 05:41 從西南方仰角 10 度開始，05:43 在東南方升到最高，仰角 62 度，05:45 在東北方落下。",
  );
});

test("pass_answer_in_progress_after_peak_uses_past_tense", async () => {
  // 出現時就是最高點，正在下降
  const start = point("2026-12-27T18:12:00", 48.4, 0);
  const pass: IssPass = {
    start,
    startReason: "shadow",
    peak: { ...start },
    end: point("2026-12-27T18:14:30", 10, 90),
    endReason: "horizon",
  };
  const now = new Date(start.time.getTime() + 30_000);

  expect(await getAnswer(pass, "en", now)).toBe(
    "The International Space Station is crossing the sky over Taipei right now, so look up. This pass began at 18:12 in the north, 48° up. That was its highest point, and it is now sinking lower until it sets in the east at 18:14.",
  );
  expect(await getAnswer(pass, "zh-TW", now)).toBe(
    "國際太空站正在飛過台北的天空，現在抬頭就看得到。這次 18:12 從北方仰角 48 度開始，那時就是最高點，現在越飛越低，18:14 在東方落下。",
  );
});

test("selected_pass_answer_is_not_the_next_pass", async () => {
  expect(await getAnswer(HORIZON_PASS, "zh-TW", NOW, true)).toBe(
    "這是你選的過境，不是下一次：明天清晨（12月28日）05:41 在台北看得到國際太空站，持續約 4 分鐘。它會從西南方升起，05:43 在東南方升到最高，仰角 62 度，05:45 在東北方落下。",
  );
  expect(await getAnswer(HORIZON_PASS, "en", NOW, true)).toBe(
    "This is the pass you picked, not the next one: you can see the International Space Station from Taipei early tomorrow morning (December 28) at 05:41, for about 4 minutes. It rises in the southwest. It is highest at 05:43 in the southeast, 62° up, and sets in the northeast at 05:45.",
  );
});

/** 改成另一個日期與仰角的過境 */
function createPass(date: string, altitude: number): IssPass {
  return {
    ...HORIZON_PASS,
    start: point(`${date}T05:41:10`, 10, 225),
    peak: point(`${date}T05:43:20`, altitude, 135),
    end: point(`${date}T05:45:30`, 10, 45),
  };
}

async function getHighest(passes: IssPass[], locale: "zh-TW" | "en" = "zh-TW") {
  const i18n = i18next.createInstance();
  await i18n.init({ lng: locale, resources, interpolation: { escapeValue: false } });
  return getHighestAnswer(i18n.getFixedT(locale, ["iss", "common", "cities"]), {
    passes,
    now: NOW,
    city: TAIPEI,
    locale,
  });
}

test("highest_answer_names_a_later_better_pass", async () => {
  const passes = [
    createPass("2026-12-28", 18),
    createPass("2026-12-30", 68.3),
    createPass("2027-01-01", 41),
  ];
  expect(await getHighest(passes)).toBe("這 7 天升得最高的一次是12月30日清晨 05:41，仰角 68 度。");
  expect(await getHighest(passes, "en")).toBe(
    "The highest pass in the next 7 days is on December 30 at 05:41, reaching 68° above the horizon.",
  );
});

test("highest_answer_is_left_out_when_next_pass_is_as_high", async () => {
  expect(await getHighest([createPass("2026-12-28", 18)])).toBeNull();
  expect(await getHighest([createPass("2026-12-28", 68), createPass("2026-12-30", 18)])).toBeNull();
  // 取整數後看起來一樣高
  expect(
    await getHighest([createPass("2026-12-28", 67.8), createPass("2026-12-30", 68.3)]),
  ).toBeNull();
});
