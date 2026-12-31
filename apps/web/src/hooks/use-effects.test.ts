import { expect, test } from "vite-plus/test";

import { EFFECTS_SCRIPT, type EffectsState, resolveEffects } from "./use-effects";

const AUTO = { choice: null, isReduced: false, isSaving: false, isSlow: false };

test("effects_default_on", () => {
  expect(resolveEffects(AUTO)).toBe("on");
  // 不認得的值當作沒有選擇
  expect(resolveEffects({ ...AUTO, choice: "maybe" })).toBe("on");
});

test("effects_turn_off_automatically_with_reason", () => {
  expect(resolveEffects({ ...AUTO, isReduced: true })).toBe("reduced");
  expect(resolveEffects({ ...AUTO, isSaving: true })).toBe("saving");
  expect(resolveEffects({ ...AUTO, isSlow: true })).toBe("slow");
});

test("own_choice_wins", () => {
  const blocked = { isReduced: true, isSaving: true, isSlow: true };
  expect(resolveEffects({ ...blocked, choice: "on" })).toBe("on");
  expect(resolveEffects({ ...AUTO, choice: "off" })).toBe("off");
});

/** 執行 head 的行內腳本，回傳它寫在 <html> 上的值 */
function runScript(input: Parameters<typeof resolveEffects>[0]) {
  const dataset: Record<string, string> = {};
  const run = new Function(
    "localStorage",
    "sessionStorage",
    "matchMedia",
    "navigator",
    "document",
    EFFECTS_SCRIPT,
  );
  run(
    { getItem: () => input.choice },
    { getItem: () => (input.isSlow ? "1" : null) },
    () => ({ matches: input.isReduced }),
    { connection: { saveData: input.isSaving } },
    { documentElement: { dataset } },
  );
  return dataset.effects;
}

test("head_script_matches_hook", () => {
  for (const choice of [null, "on", "off"]) {
    for (let bits = 0; bits < 8; bits += 1) {
      const input = {
        choice,
        isReduced: (bits & 1) > 0,
        isSaving: (bits & 2) > 0,
        isSlow: (bits & 4) > 0,
      };
      const state: EffectsState = resolveEffects(input);
      expect(runScript(input), JSON.stringify(input)).toBe(state === "on" ? "on" : "off");
    }
  }
});

test("head_script_survives_blocked_storage", () => {
  const dataset: Record<string, string> = {};
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
  };
  new Function(
    "localStorage",
    "sessionStorage",
    "matchMedia",
    "navigator",
    "document",
    EFFECTS_SCRIPT,
  )(blocked, blocked, () => ({ matches: false }), {}, { documentElement: { dataset } });
  expect(dataset.effects).toBe("on");
});
