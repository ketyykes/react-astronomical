import { expect, test } from "vite-plus/test";

import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import resources from "@/locales/all.server";

// 英文語系檔的鍵由型別保證與中文相同
const { endpoints, parameters } = resources["zh-TW"].developers;

test("every_endpoint_and_parameter_has_a_description", () => {
  const names = AGENT_RESOURCES.flatMap(({ input }) => Object.keys(input.shape));

  expect(Object.keys(endpoints.descriptions).sort()).toEqual(
    AGENT_RESOURCES.map(({ slug }) => slug).sort(),
  );
  expect(Object.keys(parameters.descriptions).sort()).toEqual([...new Set(names)].sort());
});
